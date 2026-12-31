// POST /api/strips: saves a finished strip and returns its id.
import { put } from '@vercel/blob';
import { json, pathFor } from '../../lib/strips.js';

const MAX_BYTES = 4.4 * 1024 * 1024; // Vercel functions accept up to 4.5 MB

export async function POST(request) {
  const origin = request.headers.get('origin');
  let host = null;
  try { host = new URL(origin).host; } catch {}
  if (!host || host !== request.headers.get('host')) return json({ error: 'Not allowed' }, 403);
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > MAX_BYTES) return json({ error: 'Too large' }, 413);
  if (body[0] !== 0xff || body[1] !== 0xd8 || body[2] !== 0xff) return json({ error: 'JPEG only' }, 415);
  const id = crypto.randomUUID().replaceAll('-', ''); // unguessable
  await put(pathFor(id), body, { access: 'private', contentType: 'image/jpeg' });
  return json({ id }, 201);
}
