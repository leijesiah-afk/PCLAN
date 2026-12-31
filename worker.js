// Temporary photo storage for the QR codes. Strips delete themselves after 7 days.
const KEEP_SECONDS = 7 * 24 * 60 * 60;
const MAX_BYTES = 8 * 1024 * 1024;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/strips' && request.method === 'POST') {
      if (request.headers.get('Origin') !== url.origin) return json({ error: 'Not allowed' }, 403);
      if (Number(request.headers.get('Content-Length')) > MAX_BYTES) return json({ error: 'Too large' }, 413);
      const body = await request.arrayBuffer();
      if (body.byteLength > MAX_BYTES) return json({ error: 'Too large' }, 413);
      const head = new Uint8Array(body.slice(0, 3));
      if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) return json({ error: 'JPEG only' }, 415);
      const id = crypto.randomUUID().replaceAll('-', ''); // unguessable
      await env.STRIPS.put(id, body, { expirationTtl: KEEP_SECONDS });
      return json({ id }, 201);
    }

    const id = url.pathname.match(/^\/api\/strips\/([a-f0-9]{32})$/)?.[1];
    if (id && request.method === 'GET') {
      const strip = await env.STRIPS.get(id, 'stream');
      if (!strip) return json({ error: 'Not found' }, 404);
      return new Response(strip, { headers: {
        'Content-Type': 'image/jpeg',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex',
        'Cache-Control': 'private, max-age=3600',
      } });
    }
    return json({ error: 'Not found' }, 404);
  },
};
