const WORKER_BASE_URL = 'https://bible-app-api.joyeassefa21.workers.dev';

async function readBody(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') {
    return null;
  }
  return request.arrayBuffer();
}

export async function onRequestGet(context) {
  return proxyRequest(context.request);
}

export async function onRequestPost(context) {
  return proxyRequest(context.request);
}

export async function onRequestPatch(context) {
  return proxyRequest(context.request);
}

export async function onRequestDelete(context) {
  return proxyRequest(context.request);
}

export async function onRequestOptions(context) {
  return proxyRequest(context.request);
}

export async function onRequest(context) {
  return proxyRequest(context.request);
}

async function proxyRequest(request) {
  const url = new URL(request.url);
  const targetUrl = new URL(url.pathname + url.search, WORKER_BASE_URL);

  const headers = new Headers(request.headers);
  headers.set('host', new URL(WORKER_BASE_URL).host);

  const body = await readBody(request);
  const upstream = await fetch(new Request(targetUrl.toString(), {
    method: request.method,
    headers,
    body,
    redirect: 'manual',
  }));

  const responseHeaders = new Headers(upstream.headers);

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
