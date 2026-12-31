// GET /api/strips/:id: sends a strip to the phone that scanned its QR code.
import { get } from '@vercel/blob';
import { expired, json, pathFor } from '../../lib/strips.js';

export async function GET(request) {
  const id = new URL(request.url).pathname.match(/\/([a-f0-9]{32})$/)?.[1];
  if (!id) return json({ error: 'Not found' }, 404);
  const file = await get(pathFor(id), { access: 'private' });
  if (!file?.stream || expired(file.blob.uploadedAt)) return json({ error: 'Not found' }, 404);
  return new Response(file.stream, { headers: {
    'Content-Type': 'image/jpeg',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
    'Cache-Control': 'private, max-age=3600',
  } });
}
