// Runs once a day (see vercel.json) and deletes strips older than 7 days.
// Safe to open by hand: it can only remove strips that have already expired.
import { del, list } from '@vercel/blob';
import { expired, json } from '../lib/strips.js';

export async function GET() {
  let cursor, removed = 0;
  do {
    const page = await list({ prefix: 'strips/', cursor });
    const old = page.blobs.filter((b) => expired(b.uploadedAt)).map((b) => b.url);
    if (old.length) await del(old);
    removed += old.length;
    cursor = page.cursor;
  } while (cursor);
  return json({ removed });
}
