// Shared rules for the temporary photo storage on Vercel.
export const KEEP_MS = 7 * 24 * 60 * 60 * 1000;
export const pathFor = (id) => `strips/${id}.jpg`;
export const expired = (uploadedAt) => Date.now() - new Date(uploadedAt).getTime() > KEEP_MS;
export const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
