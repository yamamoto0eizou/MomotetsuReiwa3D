import { getWebSockets, onShutdown, upgradeWebSocket } from '@netlify/server';
import { createMomoServerHandler as createRoomService } from '../../server/momo-room.mjs';

const BLOBS_STORE_NAME = 'momo-rooms';
const BLOBS_DIR_KEY = 'directory_v1';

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

export function createMomoServerHandler(options = {}) {
  const server = createRoomService({
    serverName: 'momo-netlify-ws',
    readDirectory: readBlobsDirectory,
    writeDirectory: writeBlobsDirectory,
    ...options
  });
  return {
    ...server,
    fetch(request, context) {
      const path = new URL(request.url).pathname;
      if (request.headers.get('Upgrade')?.toLowerCase() === 'websocket' && path.startsWith('/api/')) {
        const { socket, response } = upgradeWebSocket(request, { idleTimeout: 55 });
        server.attachSocket(socket);
        return response;
      }
      return server.fetch(request, context);
    }
  };
}

const defaultServer = createMomoServerHandler();
onShutdown(() => {
  defaultServer.closeAllForShutdown();
  for (const socket of getWebSockets()) {
    try { socket.close(1012, 'Server restarting'); } catch (_) {}
  }
});

export const config = { path: ['/api/*'] };
export default { fetch: defaultServer.fetch, config };
