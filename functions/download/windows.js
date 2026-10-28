const LATEST_WINDOWS_ZIP =
  'https://github.com/joyeking/read-bible-downloads/releases/latest/download/ReadBible-Windows-x64.zip';
const DOWNLOAD_FILENAME = 'ReadBible-Windows-x64.zip';

function downloadHeaders(upstream) {
  const headers = new Headers();
  headers.set('Content-Type', 'application/octet-stream');
  headers.set('Content-Disposition', `attachment; filename="${DOWNLOAD_FILENAME}"`);
  const contentLength = upstream?.headers.get('content-length');
  if (contentLength) {
    headers.set('Content-Length', contentLength);
  }
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');
  return headers;
}

export async function onRequestGet() {
  const upstream = await fetch(LATEST_WINDOWS_ZIP, { redirect: 'follow' });
  if (!upstream.ok || !upstream.body) {
    return new Response(
      'The latest Read Bible desktop build is temporarily unavailable. Please try again in a moment.',
      {
        status: 502,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: downloadHeaders(upstream),
  });
}

export async function onRequestHead() {
  const upstream = await fetch(LATEST_WINDOWS_ZIP, {
    method: 'HEAD',
    redirect: 'follow',
  });

  if (!upstream.ok) {
    return new Response(null, {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  return new Response(null, {
    status: 200,
    headers: downloadHeaders(upstream),
  });
}
