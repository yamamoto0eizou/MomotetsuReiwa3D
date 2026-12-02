import { getWebSockets, onShutdown, upgradeWebSocket } from '@netlify/server';

const SERVER_VERSION = '2026.11.30.15';
const ROOM_EXPIRE_MS = 10 * 60 * 1000; // 10 minutes lazy expiration (no setInterval)
const RING_BUFFER_MAX = 128;
const BLOBS_STORE_NAME = 'momo-rooms';
const BLOBS_DIR_KEY = 'directory_v1';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store'
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json; charset=utf-8'
    }
  });
}

function randomHex(len = 24) {
  const bytes = new Uint8Array(Math.ceil(len / 2));
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, len);
}

function isNetlifyRuntime(context) {
  return Boolean(
    (context && (context.deploy || context.site)) ||
    (typeof process !== 'undefined' && process.env && (process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT))
  );
}

async function readBlobsDirectory(context) {
  if (!isNetlifyRuntime(context)) return null;
  try {
    const mod = await import('@netlify/blobs');
    if (!mod || typeof mod.getStore !== 'function') return null;
    const store = mod.getStore(BLOBS_STORE_NAME);
    const data = await store.get(BLOBS_DIR_KEY, { type: 'json' });
    return Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

async function writeBlobsDirectory(context, list) {
  if (!isNetlifyRuntime(context)) return false;
  try {
    const mod = await import('@netlify/blobs');
    if (!mod || typeof mod.getStore !== 'function') return false;
    const store = mod.getStore(BLOBS_STORE_NAME);
    await store.setJSON(BLOBS_DIR_KEY, list);
    return true;
  } catch {
    return false;
  }
}

function sanitizeDirectoryEntry(raw, prev = null, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const passphrase = String(raw.passphrase ?? prev?.passphrase ?? '').trim();
  const roomId = String(raw.roomId ?? prev?.roomId ?? '').trim();
  if (!roomId || !passphrase) return null;

  const isPrivate = Boolean(
    raw.isPrivate !== undefined
      ? raw.isPrivate
      : (raw.private !== undefined ? raw.private : prev?.isPrivate)
  );
  let maxPlayers = parseInt(raw.maxPlayers ?? raw.playerCount ?? prev?.maxPlayers ?? 8, 10);
  if (!Number.isFinite(maxPlayers) || maxPlayers < 2) maxPlayers = 8;
  if (maxPlayers > 8) maxPlayers = 8;

  let memberCount = parseInt(raw.memberCount ?? prev?.memberCount ?? 1, 10);
  if (!Number.isFinite(memberCount) || memberCount < 1) memberCount = 1;
  if (memberCount > maxPlayers) memberCount = maxPlayers;

  const mode = (raw.mode ?? prev?.mode ?? 'battle3') === 'classic' ? 'classic' : 'battle3';
  let years = parseInt(raw.years ?? prev?.years ?? (mode === 'battle3' ? 3 : 10), 10);
  if (!Number.isFinite(years) || years < 1) years = mode === 'battle3' ? 3 : 10;
  if (mode === 'battle3') years = 3;

  const createdAt = (typeof raw.createdAt === 'number' && raw.createdAt > 0)
    ? raw.createdAt
    : ((typeof prev?.createdAt === 'number' && prev.createdAt > 0) ? prev.createdAt : now);

  return {
    roomId,
    passphrase,
    hostName: String(raw.hostName ?? prev?.hostName ?? 'ホスト社長').trim() || 'ホスト社長',
    memberCount,
    maxPlayers,
    mode,
    years,
    started: Boolean(raw.started !== undefined ? raw.started : prev?.started),
    isPrivate,
    appVersion: String(raw.appVersion ?? prev?.appVersion ?? SERVER_VERSION),
    createdAt,
    updatedAt: now
  };
}

function safeSendWs(socket, payload) {
  if (!socket || socket.readyState !== 1) return false;
  try {
    socket.send(JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

function safeCloseWs(socket, code = 1000, reason = '') {
  if (!socket) return;
  try {
    if (socket.readyState === 1 || socket.readyState === 0) {
      socket.close(code, reason);
    }
  } catch {
    // ignore close errors
  }
}

export function createMomoServerHandler(options = {}) {
  const roomExpireMs = (typeof options.roomExpireMs === 'number' && options.roomExpireMs > 0)
    ? options.roomExpireMs
    : ROOM_EXPIRE_MS;

  const rooms = new Map();
  const dirRooms = new Map();
  const socketBindings = new WeakMap();

  function createParticipant(role, peerId, clientId, name, appVersion, resumeTicket = randomHex(32)) {
    return {
      role,
      peerId,
      clientId: String(clientId || ''),
      name: String(name || (role === 'host' ? 'ホスト社長' : 'ゲスト社長')),
      appVersion: String(appVersion || ''),
      resumeTicket,
      socket: null,
      connected: true,
      kicked: false,
      leftExplicitly: false,
      seq: 0,
      inbox: [],
      lastSeenAt: Date.now()
    };
  }

  function deliverToParticipant(participant, payload) {
    if (!participant) return 0;
    const seq = ++participant.seq;
    const envelope = { ...payload, seq };
    participant.inbox.push({ seq, payload: envelope, ts: Date.now() });
    if (participant.inbox.length > RING_BUFFER_MAX) {
      participant.inbox.splice(0, participant.inbox.length - RING_BUFFER_MAX);
    }
    safeSendWs(participant.socket, envelope);
    return seq;
  }

  function replayInbox(participant, socket, lastSeqRaw) {
    const afterSeq = Number.isFinite(Number(lastSeqRaw)) ? Math.max(0, Math.floor(Number(lastSeqRaw))) : 0;
    const missed = [];
    for (let i = 0; i < participant.inbox.length; i++) {
      const item = participant.inbox[i];
      if (item.seq > afterSeq) {
        missed.push(item.payload);
        if (socket) {
          safeSendWs(socket, item.payload);
        }
      }
    }
    return missed;
  }

  function pruneExpired(now = Date.now()) {
    for (const [roomId, room] of rooms.entries()) {
      if ((now - room.updatedAt) > roomExpireMs) {
        safeCloseWs(room.host?.socket, 1000, 'room_expired');
        for (const g of room.guests.values()) {
          safeCloseWs(g.socket, 1000, 'room_expired');
        }
        rooms.delete(roomId);
        dirRooms.delete(roomId);
      }
    }
    for (const [roomId, entry] of dirRooms.entries()) {
      if (!entry || (now - entry.updatedAt) > roomExpireMs) {
        dirRooms.delete(roomId);
      }
    }
  }

  function listPublicDirectory(extraList = null, now = Date.now()) {
    pruneExpired(now);
    const merged = new Map();
    if (Array.isArray(extraList)) {
      for (const item of extraList) {
        if (!item || typeof item !== 'object' || !item.roomId) continue;
        if ((now - (Number(item.updatedAt) || 0)) > roomExpireMs) continue;
        const clean = sanitizeDirectoryEntry(item, null, Number(item.updatedAt) || now);
        if (clean && !clean.isPrivate) {
          merged.set(clean.roomId, clean);
        }
      }
    }
    for (const [roomId, entry] of dirRooms.entries()) {
      if ((now - entry.updatedAt) <= roomExpireMs && !entry.isPrivate) {
        const prev = merged.get(roomId);
        if (!prev || entry.updatedAt >= prev.updatedAt) {
          merged.set(roomId, { ...entry });
        }
      }
    }
    const out = Array.from(merged.values());
    out.sort((a, b) => (b.updatedAt - a.updatedAt) || (b.createdAt - a.createdAt));
    return out;
  }

  function bindSocket(socket, meta) {
    if (!socket) return;
    socketBindings.set(socket, meta);
  }

  function handleCreateRoom(msg, socket = null) {
    const now = Date.now();
    pruneExpired(now);

    const roomId = String(msg.roomId || '').trim();
    const passphrase = String(msg.passphrase || '').trim();
    if (!roomId) {
      return {
        ok: false,
        reply: { type: 'ROOM_ERROR', code: 'invalid-room', message: 'ルームIDが不正です。' }
      };
    }

    const clientId = String(msg.clientId || '').trim();
    const peerId = String(msg.peerId || roomId).trim() || roomId;
    const hostName = String(msg.hostName || msg.playerName || msg.name || 'ホスト社長').trim() || 'ホスト社長';
    const appVersion = String(msg.appVersion || '').trim();
    const allowTakeover = Boolean(msg.allowTakeover);

    const existing = rooms.get(roomId);
    if (existing) {
      const sameHostClient = Boolean(clientId && existing.hostClientId && existing.hostClientId === clientId);
      const sameHostTicket = Boolean(msg.resumeTicket && existing.host.resumeTicket === msg.resumeTicket);
      if (!allowTakeover && !sameHostClient && !sameHostTicket) {
        return {
          ok: false,
          reply: {
            type: 'ROOM_ERROR',
            roomId,
            code: 'id-taken',
            message: 'この合言葉のルームは既に存在します。別の合言葉にするか「参加する」を選んでください。'
          }
        };
      }
      if (existing.host.socket && existing.host.socket !== socket) {
        socketBindings.delete(existing.host.socket);
        safeCloseWs(existing.host.socket, 1000, 'host_takeover');
      }
      existing.epoch += 1;
      existing.passphrase = passphrase || existing.passphrase;
      existing.hostPeerId = peerId;
      existing.hostClientId = clientId || existing.hostClientId;
      existing.host.peerId = peerId;
      existing.host.clientId = clientId || existing.host.clientId;
      existing.host.name = hostName;
      existing.host.appVersion = appVersion || existing.host.appVersion;
      existing.host.socket = socket;
      existing.host.connected = true;
      existing.host.leftExplicitly = false;
      existing.host.lastSeenAt = now;
      existing.updatedAt = now;
      if (socket) {
        bindSocket(socket, { roomId, role: 'host', peerId });
      }
      return {
        ok: true,
        reply: {
          type: 'ROOM_CREATED',
          roomId,
          peerId,
          slotIdx: 0,
          resumeTicket: existing.host.resumeTicket,
          epoch: existing.epoch,
          lastSeq: existing.host.seq
        }
      };
    }

    const host = createParticipant('host', peerId, clientId, hostName, appVersion);
    host.socket = socket;
    const room = {
      roomId,
      passphrase,
      epoch: 1,
      hostPeerId: peerId,
      hostClientId: clientId,
      host,
      guests: new Map(),
      kickedClients: new Set(),
      createdAt: now,
      updatedAt: now
    };
    rooms.set(roomId, room);
    if (socket) {
      bindSocket(socket, { roomId, role: 'host', peerId });
    }
    return {
      ok: true,
      reply: {
        type: 'ROOM_CREATED',
        roomId,
        peerId,
        slotIdx: 0,
        resumeTicket: host.resumeTicket,
        epoch: room.epoch,
        lastSeq: 0
      }
    };
  }

  function handleJoinRoom(msg, socket = null) {
    const now = Date.now();
    pruneExpired(now);

    const roomId = String(msg.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) {
      return {
        ok: false,
        reply: {
          type: 'ROOM_ERROR',
          roomId,
          code: 'room-not-found',
          message: '指定された合言葉のルームが見つかりません。ホストが部屋を開いているか確認してください。'
        }
      };
    }

    const clientId = String(msg.clientId || '').trim();
    if (clientId && room.kickedClients.has(clientId)) {
      return {
        ok: false,
        reply: {
          type: 'ROOM_ERROR',
          roomId,
          code: 'kicked',
          message: 'ホストが参加を取り消しました。'
        }
      };
    }

    const playerName = String(msg.playerName || msg.name || 'ゲスト社長').trim() || 'ゲスト社長';
    const appVersion = String(msg.appVersion || '').trim();
    const incomingTicket = String(msg.resumeTicket || '').trim();
    let desiredPeerId = String(msg.peerId || '').trim() || ('cloud-guest-' + randomHex(12));

    let priorGuest = null;
    if (incomingTicket) {
      for (const g of room.guests.values()) {
        if (g.resumeTicket === incomingTicket) {
          priorGuest = g;
          break;
        }
      }
    }
    if (!priorGuest && clientId) {
      for (const g of room.guests.values()) {
        if (!g.connected && g.clientId === clientId) {
          priorGuest = g;
          break;
        }
      }
    }

    let guest;
    if (priorGuest) {
      if (priorGuest.socket && priorGuest.socket !== socket) {
        socketBindings.delete(priorGuest.socket);
        safeCloseWs(priorGuest.socket, 1000, 'guest_rejoined');
      }
      if (priorGuest.peerId !== desiredPeerId) {
        room.guests.delete(priorGuest.peerId);
        priorGuest.peerId = desiredPeerId;
        room.guests.set(desiredPeerId, priorGuest);
      }
      priorGuest.name = playerName || priorGuest.name;
      priorGuest.clientId = clientId || priorGuest.clientId;
      priorGuest.appVersion = appVersion || priorGuest.appVersion;
      priorGuest.socket = socket;
      priorGuest.connected = true;
      priorGuest.kicked = false;
      priorGuest.leftExplicitly = false;
      priorGuest.lastSeenAt = now;
      guest = priorGuest;
    } else {
      if (room.guests.has(desiredPeerId)) {
        const existingPeer = room.guests.get(desiredPeerId);
        if (existingPeer && existingPeer.socket && existingPeer.socket !== socket) {
          desiredPeerId = 'cloud-guest-' + randomHex(12);
        }
      }
      guest = createParticipant('guest', desiredPeerId, clientId, playerName, appVersion);
      guest.socket = socket;
      room.guests.set(guest.peerId, guest);
    }

    room.updatedAt = now;
    if (socket) {
      bindSocket(socket, { roomId, role: 'guest', peerId: guest.peerId });
    }

    deliverToParticipant(room.host, {
      type: 'GUEST_CONN_OPEN',
      roomId,
      guestPeerId: guest.peerId,
      peerId: guest.peerId,
      clientId: guest.clientId,
      playerName: guest.name,
      name: guest.name,
      resumeTicket: guest.resumeTicket,
      appVersion: guest.appVersion
    });

    return {
      ok: true,
      reply: {
        type: 'JOINED_ROOM',
        roomId,
        peerId: guest.peerId,
        hostPeerId: room.hostPeerId,
        resumeTicket: guest.resumeTicket,
        epoch: room.epoch,
        lastSeq: guest.seq
      }
    };
  }

  function handleReconnectRoom(msg, socket = null) {
    const now = Date.now();
    pruneExpired(now);

    const roomId = String(msg.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) {
      return {
        ok: false,
        reply: { type: 'ROOM_ERROR', roomId, code: 'room-not-found', message: 'ルームが見つかりません。' }
      };
    }

    const role = String(msg.role || '').toLowerCase();
    const peerId = String(msg.peerId || '').trim();
    const clientId = String(msg.clientId || '').trim();
    const ticket = String(msg.resumeTicket || '').trim();
    const lastSeq = Number(msg.lastSeq ?? msg.sinceSeq ?? 0) || 0;

    const isHost = role === 'host' ||
      (peerId && peerId === room.hostPeerId) ||
      (ticket && ticket === room.host.resumeTicket);

    if (isHost) {
      const authOk = (ticket && ticket === room.host.resumeTicket) ||
        (clientId && room.hostClientId && clientId === room.hostClientId) ||
        (peerId && peerId === room.hostPeerId && !room.host.resumeTicket);
      if (!authOk) {
        return {
          ok: false,
          reply: { type: 'ROOM_ERROR', roomId, code: 'auth-failed', message: 'ホスト再接続チケットが無効です。' }
        };
      }
      if (room.host.socket && room.host.socket !== socket) {
        socketBindings.delete(room.host.socket);
        safeCloseWs(room.host.socket, 1000, 'host_reconnected');
      }
      room.host.socket = socket;
      room.host.connected = true;
      room.host.leftExplicitly = false;
      room.host.lastSeenAt = now;
      room.updatedAt = now;
      if (socket) {
        bindSocket(socket, { roomId, role: 'host', peerId: room.hostPeerId });
      }
      const reply = {
        type: 'RECONNECTED',
        roomId,
        role: 'host',
        peerId: room.hostPeerId,
        lastSeq: room.host.seq,
        epoch: room.epoch
      };
      if (socket) {
        safeSendWs(socket, reply);
        const replayed = replayInbox(room.host, socket, lastSeq);
        return { ok: true, sentDirect: true, reply, messages: replayed };
      }
      const missed = replayInbox(room.host, null, lastSeq);
      return { ok: true, reply: { ...reply, messages: missed } };
    }

    let guest = peerId ? room.guests.get(peerId) : null;
    if (!guest && ticket) {
      for (const g of room.guests.values()) {
        if (g.resumeTicket === ticket) {
          guest = g;
          break;
        }
      }
    }
    if (!guest && clientId) {
      for (const g of room.guests.values()) {
        if (g.clientId === clientId) {
          guest = g;
          break;
        }
      }
    }
    if (!guest || (guest.clientId && room.kickedClients.has(guest.clientId)) || guest.kicked) {
      return {
        ok: false,
        reply: { type: 'ROOM_ERROR', roomId, code: 'guest-not-found', message: 'ゲスト情報が見つかりません。' }
      };
    }

    if (guest.socket && guest.socket !== socket) {
      socketBindings.delete(guest.socket);
      safeCloseWs(guest.socket, 1000, 'guest_reconnected');
    }
    guest.socket = socket;
    guest.connected = true;
    guest.leftExplicitly = false;
    guest.lastSeenAt = now;
    room.updatedAt = now;
    if (socket) {
      bindSocket(socket, { roomId, role: 'guest', peerId: guest.peerId });
    }
    const reply = {
      type: 'RECONNECTED',
      roomId,
      role: 'guest',
      peerId: guest.peerId,
      hostPeerId: room.hostPeerId,
      lastSeq: guest.seq,
      epoch: room.epoch
    };
    if (socket) {
      safeSendWs(socket, reply);
      const replayed = replayInbox(guest, socket, lastSeq);
      return { ok: true, sentDirect: true, reply, messages: replayed };
    }
    const missed = replayInbox(guest, null, lastSeq);
    return { ok: true, reply: { ...reply, messages: missed } };
  }

  function handleToHost(msg, boundMeta = null) {
    const roomId = String(msg.roomId || boundMeta?.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) return { ok: false, code: 'room-not-found' };
    const fromPeerId = String(msg.fromPeerId || msg.peerId || boundMeta?.peerId || '').trim();
    room.updatedAt = Date.now();
    const guest = room.guests.get(fromPeerId);
    if (guest) guest.lastSeenAt = room.updatedAt;
    const seq = deliverToParticipant(room.host, {
      type: 'GUEST_DATA',
      roomId,
      fromPeerId,
      data: msg.data
    });
    return { ok: true, seq };
  }

  function handleToGuest(msg, boundMeta = null) {
    const roomId = String(msg.roomId || boundMeta?.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) return { ok: false, code: 'room-not-found' };
    const toPeerId = String(msg.toPeerId || msg.targetPeerId || msg.guestPeerId || '').trim();
    const guest = room.guests.get(toPeerId);
    if (!guest) return { ok: false, code: 'guest-not-found' };
    room.updatedAt = Date.now();
    room.host.lastSeenAt = room.updatedAt;
    const seq = deliverToParticipant(guest, {
      type: 'HOST_DATA',
      roomId,
      fromPeerId: room.hostPeerId,
      data: msg.data
    });
    return { ok: true, seq };
  }

  function handleBroadcastGuests(msg, boundMeta = null) {
    const roomId = String(msg.roomId || boundMeta?.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) return { ok: false, code: 'room-not-found' };
    const excludePeerId = msg.excludePeerId ? String(msg.excludePeerId) : '';
    room.updatedAt = Date.now();
    room.host.lastSeenAt = room.updatedAt;
    let sent = 0;
    for (const guest of room.guests.values()) {
      if (guest.kicked || guest.leftExplicitly) continue;
      if (excludePeerId && guest.peerId === excludePeerId) continue;
      deliverToParticipant(guest, {
        type: 'HOST_DATA',
        roomId,
        fromPeerId: room.hostPeerId,
        data: msg.data
      });
      sent++;
    }
    return { ok: true, sent };
  }

  function handleKickGuest(msg, boundMeta = null) {
    const roomId = String(msg.roomId || boundMeta?.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) return { ok: false, code: 'room-not-found' };
    const targetPeerId = String(msg.targetPeerId || msg.toPeerId || msg.guestPeerId || msg.peerId || '').trim();
    const guest = room.guests.get(targetPeerId);
    if (!guest) return { ok: false, code: 'guest-not-found' };
    room.updatedAt = Date.now();
    guest.kicked = true;
    guest.connected = false;
    if (guest.clientId) {
      room.kickedClients.add(guest.clientId);
    }
    deliverToParticipant(guest, {
      type: 'ROOM_ERROR',
      roomId,
      code: 'kicked',
      message: 'ホストがルームから退出させました。'
    });
    if (guest.socket) {
      const sock = guest.socket;
      guest.socket = null;
      socketBindings.delete(sock);
      safeCloseWs(sock, 1000, 'kicked');
    }
    room.guests.delete(targetPeerId);
    return { ok: true, targetPeerId };
  }

  function handleLeaveRoom(msg, boundMeta = null) {
    const roomId = String(msg.roomId || boundMeta?.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) return { ok: true, alreadyGone: true };
    const peerId = String(msg.peerId || boundMeta?.peerId || '').trim();
    const isHost = boundMeta?.role === 'host' ||
      String(msg.role || '').toLowerCase() === 'host' ||
      peerId === room.hostPeerId;

    if (isHost) {
      room.host.leftExplicitly = true;
      room.host.connected = false;
      for (const guest of room.guests.values()) {
        deliverToParticipant(guest, {
          type: 'HOST_LEFT',
          roomId,
          hostPeerId: room.hostPeerId,
          message: 'ホストがルームを閉じました。'
        });
        if (guest.socket) {
          socketBindings.delete(guest.socket);
          safeCloseWs(guest.socket, 1000, 'host_left');
          guest.socket = null;
        }
      }
      if (room.host.socket) {
        socketBindings.delete(room.host.socket);
        safeCloseWs(room.host.socket, 1000, 'host_left');
        room.host.socket = null;
      }
      rooms.delete(roomId);
      dirRooms.delete(roomId);
      return { ok: true, closedRoom: true };
    }

    const guest = room.guests.get(peerId);
    if (guest) {
      guest.leftExplicitly = true;
      guest.connected = false;
      if (guest.socket) {
        socketBindings.delete(guest.socket);
        safeCloseWs(guest.socket, 1000, 'guest_left');
        guest.socket = null;
      }
      room.updatedAt = Date.now();
      deliverToParticipant(room.host, {
        type: 'GUEST_DISCONNECTED',
        roomId,
        guestPeerId: guest.peerId,
        peerId: guest.peerId,
        reason: 'leave_room',
        explicit: true
      });
    }
    return { ok: true };
  }

  function handlePoll(body) {
    const now = Date.now();
    pruneExpired(now);

    const roomId = String(body.roomId || '').trim();
    const room = rooms.get(roomId);
    if (!room) {
      return { ok: false, code: 'room-not-found', message: 'ルームが見つかりません。', messages: [], events: [] };
    }

    const peerId = String(body.peerId || '').trim();
    const role = String(body.role || '').toLowerCase();
    const ticket = String(body.resumeTicket || '').trim();
    const clientId = String(body.clientId || '').trim();
    const afterSeq = Number.isFinite(Number(body.sinceSeq ?? body.lastSeq ?? body.seq ?? 0))
      ? Math.max(0, Math.floor(Number(body.sinceSeq ?? body.lastSeq ?? body.seq ?? 0)))
      : 0;

    room.updatedAt = now;

    if (role === 'host' || peerId === room.hostPeerId || (ticket && ticket === room.host.resumeTicket)) {
      room.host.lastSeenAt = now;
      room.host.connected = true;
      const messages = replayInbox(room.host, null, afterSeq);
      return {
        ok: true,
        roomId,
        peerId: room.hostPeerId,
        role: 'host',
        messages,
        events: messages,
        lastSeq: room.host.seq,
        seq: room.host.seq,
        ts: now
      };
    }

    let guest = peerId ? room.guests.get(peerId) : null;
    if (!guest && ticket) {
      for (const g of room.guests.values()) {
        if (g.resumeTicket === ticket) {
          guest = g;
          break;
        }
      }
    }
    if (!guest && clientId) {
      for (const g of room.guests.values()) {
        if (g.clientId === clientId) {
          guest = g;
          break;
        }
      }
    }
    if (!guest || (guest.clientId && room.kickedClients.has(guest.clientId)) || guest.kicked) {
      return {
        ok: false,
        code: 'kicked',
        message: 'ルームから退出されました。',
        messages: [{ type: 'ROOM_ERROR', roomId, code: 'kicked', message: 'ルームから退出されました。' }],
        events: [{ type: 'ROOM_ERROR', roomId, code: 'kicked', message: 'ルームから退出されました。' }]
      };
    }

    guest.lastSeenAt = now;
    guest.connected = true;
    const messages = replayInbox(guest, null, afterSeq);
    return {
      ok: true,
      roomId,
      peerId: guest.peerId,
      role: 'guest',
      messages,
      events: messages,
      lastSeq: guest.seq,
      seq: guest.seq,
      ts: now
    };
  }

  function handleWsMessage(socket, rawData) {
    let msg;
    try {
      const str = typeof rawData === 'string' ? rawData : String(rawData ?? '');
      msg = JSON.parse(str);
    } catch {
      safeSendWs(socket, { type: 'ROOM_ERROR', code: 'bad-json', message: 'Invalid JSON payload' });
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    const bound = socketBindings.get(socket) || null;
    if (bound) {
      const boundRoom = rooms.get(bound.roomId);
      if (boundRoom) boundRoom.updatedAt = Date.now();
    }

    switch (msg.type) {
      case 'PING': {
        safeSendWs(socket, { type: 'PONG', ts: msg.ts ?? Date.now(), serverTs: Date.now() });
        return;
      }
      case 'CREATE_ROOM': {
        const res = handleCreateRoom(msg, socket);
        safeSendWs(socket, res.reply);
        return;
      }
      case 'JOIN_ROOM': {
        const res = handleJoinRoom(msg, socket);
        safeSendWs(socket, res.reply);
        return;
      }
      case 'RECONNECT_ROOM': {
        const res = handleReconnectRoom(msg, socket);
        if (!res.sentDirect && res.reply) {
          safeSendWs(socket, res.reply);
        }
        return;
      }
      case 'TO_HOST': {
        handleToHost(msg, bound);
        return;
      }
      case 'TO_GUEST': {
        handleToGuest(msg, bound);
        return;
      }
      case 'BROADCAST_GUESTS': {
        handleBroadcastGuests(msg, bound);
        return;
      }
      case 'KICK_GUEST': {
        handleKickGuest(msg, bound);
        return;
      }
      case 'LEAVE_ROOM': {
        handleLeaveRoom(msg, bound);
        return;
      }
      default: {
        safeSendWs(socket, { type: 'ROOM_ERROR', code: 'unknown-type', message: `Unsupported message type: ${String(msg.type)}` });
      }
    }
  }

  function handleWsClose(socket, closeCode = 1000) {
    const bound = socketBindings.get(socket);
    if (!bound) return;
    socketBindings.delete(socket);

    const room = rooms.get(bound.roomId);
    if (!room) return;

    // Code 1012 = rolling server restart; keep session warm for immediate RECONNECT_ROOM
    if (closeCode === 1012) {
      if (bound.role === 'host' && room.host.socket === socket) {
        room.host.socket = null;
      } else if (bound.role === 'guest') {
        const g = room.guests.get(bound.peerId);
        if (g && g.socket === socket) g.socket = null;
      }
      return;
    }

    if (bound.role === 'host') {
      if (room.host.socket === socket) {
        room.host.socket = null;
        room.host.connected = false;
        room.updatedAt = Date.now();
      }
      return;
    }

    const guest = room.guests.get(bound.peerId);
    if (guest && guest.socket === socket) {
      guest.socket = null;
      guest.connected = false;
      room.updatedAt = Date.now();
      if (!guest.leftExplicitly && !guest.kicked) {
        deliverToParticipant(room.host, {
          type: 'GUEST_DISCONNECTED',
          roomId: room.roomId,
          guestPeerId: guest.peerId,
          peerId: guest.peerId,
          reason: 'ws_closed',
          explicit: false
        });
      }
    }
  }

  function attachSocket(socket) {
    socket.onmessage = (event) => {
      handleWsMessage(socket, event.data);
    };
    socket.onclose = (event) => {
      handleWsClose(socket, event?.code ?? 1000);
    };
    socket.onerror = () => {
      // close handler cleans up binding
    };
    return socket;
  }

  async function handleRoomsHttp(req, context) {
    const now = Date.now();
    pruneExpired(now);
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET') {
      const qAction = url.searchParams.get('action');
      if (qAction === 'poll') {
        return jsonResponse(handlePoll({
          roomId: url.searchParams.get('roomId'),
          peerId: url.searchParams.get('peerId'),
          role: url.searchParams.get('role'),
          resumeTicket: url.searchParams.get('resumeTicket'),
          clientId: url.searchParams.get('clientId'),
          sinceSeq: url.searchParams.get('sinceSeq') ?? url.searchParams.get('lastSeq') ?? 0
        }));
      }
      const blobsList = await readBlobsDirectory(context);
      const roomsList = listPublicDirectory(blobsList, now);
      return jsonResponse({ ok: true, rooms: roomsList, ts: now });
    }

    if (req.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);
    }

    let body = {};
    try {
      body = await req.json();
    } catch {
      return jsonResponse({ ok: false, code: 'bad-json', error: 'Invalid JSON body' }, 400);
    }
    if (!body || typeof body !== 'object') body = {};

    const action = String(body.action || body.type || 'list').trim();

    // 1. Public Room Directory Actions
    if (action === 'list' || action === 'dir_list') {
      const blobsList = await readBlobsDirectory(context);
      return jsonResponse({ ok: true, rooms: listPublicDirectory(blobsList, now), ts: now });
    }

    if (action === 'announce' || action === 'dir_register') {
      const src = (body.room && typeof body.room === 'object') ? body.room : body;
      const prev = src.roomId ? dirRooms.get(String(src.roomId)) : null;
      const entry = sanitizeDirectoryEntry(src, prev, now);
      if (!entry) {
        return jsonResponse({ ok: false, code: 'invalid-room', error: 'roomId and passphrase are required' }, 400);
      }
      if (entry.isPrivate) {
        dirRooms.delete(entry.roomId);
      } else {
        dirRooms.set(entry.roomId, entry);
      }
      const publicList = listPublicDirectory(null, now);
      await writeBlobsDirectory(context, publicList);
      return jsonResponse({ ok: true, room: entry, rooms: publicList, ts: now });
    }

    if (action === 'update' || action === 'dir_update') {
      const src = (body.patch && typeof body.patch === 'object')
        ? body.patch
        : ((body.room && typeof body.room === 'object') ? body.room : body);
      const roomId = String(src.roomId || body.roomId || '').trim();
      const prev = roomId ? dirRooms.get(roomId) : null;
      const entry = sanitizeDirectoryEntry({ ...prev, ...src, roomId }, prev, now);
      if (!entry) {
        return jsonResponse({ ok: false, code: 'room-not-found', error: 'Directory entry not found' }, 404);
      }
      if (entry.isPrivate) {
        dirRooms.delete(entry.roomId);
      } else {
        dirRooms.set(entry.roomId, entry);
      }
      const publicList = listPublicDirectory(null, now);
      await writeBlobsDirectory(context, publicList);
      return jsonResponse({ ok: true, room: entry, ts: now });
    }

    if (action === 'remove' || action === 'unregister' || action === 'dir_unregister') {
      const roomId = String(body.roomId || body.room?.roomId || '').trim();
      if (roomId) {
        dirRooms.delete(roomId);
        const publicList = listPublicDirectory(null, now);
        await writeBlobsDirectory(context, publicList);
      }
      return jsonResponse({ ok: true, removed: Boolean(roomId), roomId, ts: now });
    }

    // 2. HTTP Polling Relay Fallback Actions
    if (action === 'create' || action === 'CREATE_ROOM') {
      const res = handleCreateRoom(body, null);
      if (!res.ok) {
        return jsonResponse({ ok: false, ...res.reply, error: res.reply.message }, 409);
      }
      return jsonResponse({ ok: true, ...res.reply });
    }

    if (action === 'join' || action === 'JOIN_ROOM') {
      const res = handleJoinRoom(body, null);
      if (!res.ok) {
        const status = res.reply.code === 'room-not-found' ? 404 : 403;
        return jsonResponse({ ok: false, ...res.reply, error: res.reply.message }, status);
      }
      return jsonResponse({ ok: true, ...res.reply });
    }

    if (action === 'reconnect' || action === 'RECONNECT_ROOM') {
      const res = handleReconnectRoom(body, null);
      if (!res.ok) {
        return jsonResponse({ ok: false, ...res.reply, error: res.reply.message }, 404);
      }
      return jsonResponse({ ok: true, ...res.reply });
    }

    if (action === 'poll') {
      const res = handlePoll(body);
      return jsonResponse(res, res.ok ? 200 : (res.code === 'room-not-found' ? 404 : 403));
    }

    if (action === 'send' || action === 'TO_HOST' || action === 'TO_GUEST' || action === 'BROADCAST_GUESTS' || action === 'KICK_GUEST' || action === 'kick') {
      const inner = (body.envelope && typeof body.envelope === 'object')
        ? body.envelope
        : ((body.packet && typeof body.packet === 'object')
          ? body.packet
          : ((body.message && typeof body.message === 'object') ? body.message : body));
      const relayType = String(
        action !== 'send'
          ? action
          : (inner.type || inner.kind || body.kind || inner.msgType || inner.relayType || '')
      ).trim();

      const payloadData = inner.data !== undefined ? inner.data : (body.data !== undefined ? body.data : inner.payload);
      const baseMsg = {
        roomId: inner.roomId || body.roomId,
        fromPeerId: inner.fromPeerId || inner.peerId || body.fromPeerId || body.peerId,
        toPeerId: inner.toPeerId || inner.targetPeerId || inner.guestPeerId || body.toPeerId || body.targetPeerId,
        targetPeerId: inner.targetPeerId || inner.toPeerId || inner.guestPeerId || body.targetPeerId || body.toPeerId,
        excludePeerId: inner.excludePeerId || body.excludePeerId,
        data: payloadData
      };

      if (relayType === 'KICK_GUEST' || relayType === 'kick') {
        return jsonResponse(handleKickGuest(baseMsg));
      }
      if (relayType === 'BROADCAST_GUESTS' || inner.broadcast === true || body.broadcast === true || inner.target === 'guests' || inner.target === 'broadcast' || body.target === 'guests' || body.target === 'broadcast') {
        return jsonResponse(handleBroadcastGuests(baseMsg));
      }
      if (relayType === 'TO_GUEST' || baseMsg.toPeerId || inner.target === 'guest' || body.target === 'guest') {
        return jsonResponse(handleToGuest(baseMsg));
      }
      return jsonResponse(handleToHost(baseMsg));
    }

    if (action === 'leave' || action === 'LEAVE_ROOM') {
      return jsonResponse(handleLeaveRoom(body));
    }

    return jsonResponse({ ok: false, code: 'unknown-action', error: `Unknown action: ${action}` }, 400);
  }

  async function fetch(req, context) {
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const upgradeHeader = (req.headers.get('upgrade') || '').toLowerCase();

    if (upgradeHeader === 'websocket' && (pathname === '/api/ws' || pathname.startsWith('/api/'))) {
      const { socket, response } = upgradeWebSocket(req, { idleTimeout: 55 });
      attachSocket(socket);
      return response;
    }

    if (pathname === '/api/health') {
      const now = Date.now();
      pruneExpired(now);
      return jsonResponse({
        ok: true,
        server: 'momo-netlify-ws',
        version: SERVER_VERSION,
        activeRooms: rooms.size,
        ts: now
      });
    }

    if (pathname === '/api/rooms') {
      return handleRoomsHttp(req, context);
    }

    if (pathname === '/api/ws') {
      return jsonResponse({
        ok: true,
        endpoint: '/api/ws',
        upgradeRequired: true,
        server: 'momo-netlify-ws',
        version: SERVER_VERSION
      }, 426);
    }

    return jsonResponse({ ok: false, error: 'Not Found', path: pathname }, 404);
  }

  function closeAllForShutdown() {
    for (const room of rooms.values()) {
      safeCloseWs(room.host?.socket, 1012, 'Server restarting');
      for (const g of room.guests.values()) {
        safeCloseWs(g.socket, 1012, 'Server restarting');
      }
    }
  }

  return {
    fetch,
    attachSocket,
    closeAllForShutdown,
    pruneExpired,
    rooms,
    dirRooms
  };
}

const defaultServer = createMomoServerHandler();

onShutdown(() => {
  defaultServer.closeAllForShutdown();
  for (const socket of getWebSockets()) {
    safeCloseWs(socket, 1012, 'Server restarting');
  }
});

export const config = {
  path: ['/api/*']
};

export default {
  fetch: (req, context) => defaultServer.fetch(req, context),
  config
};
