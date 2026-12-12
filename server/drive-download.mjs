const driveToken = /^[A-Za-z0-9_-]{1,160}$/;

export function parseDriveShareLink(link) {
  let url;
  try {
    url = new URL(link || '');
  } catch {
    throw new Error('Set MOMO_DRIVE_RELEASE_LINK to the Google Drive sharing link for the built game.zip.');
  }
  const fileId = url.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]{10,160})(?:\/(?:view|edit))?\/?$/)?.[1];
  const resourceKey = url.searchParams.get('resourcekey');
  if (url.origin !== 'https://drive.google.com' || url.username || url.password || !fileId ||
      (resourceKey && !driveToken.test(resourceKey))) {
    throw new Error('MOMO_DRIVE_RELEASE_LINK must be a Google Drive file sharing link.');
  }
  return { fileId, resourceKey };
}

export function driveDownloadUrl({ fileId, resourceKey }) {
  const url = new URL('https://drive.usercontent.google.com/download');
  url.searchParams.set('id', fileId);
  url.searchParams.set('export', 'download');
  url.searchParams.set('confirm', 't');
  if (resourceKey) url.searchParams.set('resourcekey', resourceKey);
  return url;
}

export async function serveDriveArchive(request, release) {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS'
  };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { ...cors, Allow: 'GET, HEAD, OPTIONS' } });
  }
  const headers = {
    ...cors,
    'Content-Type': 'application/zip',
    'Content-Disposition': 'attachment; filename="MomotetsuReiwa3D.zip"',
    'Content-Length': String(release.size),
    'Cache-Control': 'public, max-age=300'
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  try {
    const upstream = await fetch(driveDownloadUrl(release.drive));
    const length = upstream.headers.get('content-length');
    if (upstream.ok && upstream.body && !upstream.headers.get('content-type')?.startsWith('text/html') &&
        (!length || Number(length) === release.size)) {
      return new Response(upstream.body, { headers });
    }
    await upstream.body?.cancel();
  } catch {
    // Clients can retry without making any changes to the game folder.
  }
  return new Response('Google Drive release is unavailable.', {
    status: 502,
    headers: { ...cors, 'Cache-Control': 'no-store' }
  });
}
