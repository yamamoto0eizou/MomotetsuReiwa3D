import { DurableObject } from 'cloudflare:workers';
import { createMomoServerHandler } from './momo-room.mjs';
import splitAssets from '../dist/split-assets.json';
import driveRelease from '../dist/drive-release.json';
import { serveDriveArchive } from './drive-download.mjs';

export class MomoRooms extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.server = createMomoServerHandler({ serverName: 'momo-cloudflare-ws' });
  }

  fetch(request) {
    if (new URL(request.url).pathname === '/api/ws' &&
        request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      const [client, server] = Object.values(new WebSocketPair());
      server.accept();
      this.server.attachSocket(server);
      return new Response(null, { status: 101, webSocket: client });
    }
    return this.server.fetch(request);
  }
}

function serveSplitAsset(request, env, entry, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS') {
    return new Response(null, { status: 405 });
  }
  const isZip = pathname.endsWith('.zip');
  const headers = {
    'Content-Type': isZip ? 'application/zip' : 'text/javascript; charset=utf-8',
    'Content-Length': String(entry.size),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Cache-Control': 'public, max-age=300'
  };
  if (isZip) headers['Content-Disposition'] = 'attachment; filename="MomotetsuReiwa3D.zip"';
  if (request.method === 'OPTIONS') {
    delete headers['Content-Length'];
    return new Response(null, { status: 204, headers });
  }
  if (request.method === 'HEAD') return new Response(null, { headers });

  let next = 0;
  const body = new ReadableStream({
    async pull(controller) {
      if (next >= entry.parts.length) {
        controller.close();
        return;
      }
      const response = await env.ASSETS.fetch(new URL(entry.parts[next++], request.url));
      if (!response.ok) throw new Error('Missing release asset part');
      controller.enqueue(new Uint8Array(await response.arrayBuffer()));
    }
  });
  return new Response(body, { headers });
}

export default {
  fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (driveRelease?.path === pathname) return serveDriveArchive(request, driveRelease);
    if (pathname.startsWith('/api/')) return env.ROOMS.getByName('railway-rooms').fetch(request);
    const entry = Object.hasOwn(splitAssets, pathname) && splitAssets[pathname];
    if (entry) return serveSplitAsset(request, env, entry, pathname);
    return env.ASSETS.fetch(request);
  }
};
