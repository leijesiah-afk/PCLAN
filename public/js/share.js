// Puts a strip somewhere a phone can reach, and saves files to the device.
// Two homes, one interface: claude.ai storage, or this project's own worker.
import { CLAUDE_PAGE_URL, FILE_NAME } from './config.js';

const onClaude = () => Boolean(window.claude?.use);
const within = (promise, ms, message) => Promise.race([
  promise,
  new Promise((_, fail) => setTimeout(() => fail(new Error(message)), ms)),
]);

const claudeHome = {
  note: 'opens for people this page is shared with',
  async upload(blob) {
    const assets = await within(window.claude.use('assets'), 30000, 'photo sharing took too long to answer.');
    if (!assets) throw new Error('only people who can edit this page can make a QR code here. you can still download your strip.');
    const { id } = await within(assets.upload(blob), 60000, 'the upload took too long.');
    return `${CLAUDE_PAGE_URL}#strip-${id}`;
  },
  imageUrl: (id) => `/_blob/${id}`,
};

const ownHome = {
  note: 'this link works for 7 days',
  async upload(blob) {
    const res = await within(fetch('/api/strips', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob }), 60000, 'the upload took too long.');
    if (!res.ok) throw new Error("the photo server didn't answer properly.");
    const { id } = await res.json();
    return `${location.origin}${location.pathname}#strip-${id}`;
  },
  imageUrl: (id) => `/api/strips/${id}`,
};

const home = () => (onClaude() ? claudeHome : ownHome);

export const shareNote = () => home().note;
export const uploadStrip = (blob) => home().upload(blob);
export const stripUrl = (id) => home().imageUrl(id);
export const sharedId = () => location.hash.match(/^#strip-([A-Za-z0-9_-]{8,64})$/)?.[1] ?? null;

// Can this view save files? Visitors from outside claude.ai sometimes cannot.
export async function canSave() {
  return !onClaude() || Boolean(await window.claude.use('downloads'));
}

export async function saveFile(blob) {
  if (onClaude()) {
    const downloads = await window.claude.use('downloads');
    if (!downloads) throw new Error('press and hold (or right-click) the strip to save it.');
    try { await downloads.save({ filename: FILE_NAME, data: blob }); }
    catch (e) {
      if (e.code === 'declined') return false;
      throw new Error('press and hold (or right-click) the strip to save it.');
    }
    return true;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = FILE_NAME;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}

export function drawQR(el, url) {
  const qr = window.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  el.firstElementChild.setAttribute('role', 'img');
  el.firstElementChild.setAttribute('aria-label', 'QR code that opens your photostrip');
}
