// Moves people through: welcome > camera > result, or phone when a QR was scanned.
import { SHOTS, COUNTDOWN_SECONDS, PAUSE_BETWEEN_MS } from './config.js';
import { Camera, cameraMessage } from './camera.js';
import { makeStrip, today } from './strip.js';
import { template } from './strip-template.js';
import { uploadStrip, drawQR, shareNote, saveFile, canSave, stripUrl, sharedId } from './share.js';

const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const camera = new Camera($('video'));
const slots = [...$('shots').children];
const shape = template.slots[0].w / template.slots[0].h; // the camera view matches the strip's windows
document.documentElement.style.setProperty('--shape', shape);
let session = 0; // goes up whenever people leave a step, so late work is ignored
let strip = null;
let stripSrc = '';

function show(name) {
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== name; });
  if (name === 'welcome') $('preview-date').textContent = today();
  scrollTo(0, 0);
}

/* ---------- camera ---------- */
function notice(text, retry = false) {
  $('notice').classList.toggle('on', Boolean(text));
  $('notice-text').textContent = text;
  $('retry').hidden = !retry;
}

function resetShots() {
  slots.forEach((li) => { li.className = ''; li.style.backgroundImage = ''; });
  $('count').textContent = '';
  $('hint').textContent = `three photos, ${COUNTDOWN_SECONDS} seconds each. get cozy!`;
}

function ready(on) { for (const id of ['take', 'flip', 'mirror']) $(id).disabled = !on; }

/* mirror: remembered on this device */
try { Object.assign(camera.mirror, JSON.parse(localStorage.getItem('booth-mirror'))); } catch {}
function showMirror() {
  $('mirror').hidden = false;
  $('mirror').textContent = `MIRROR: ${camera.mirrored ? 'ON' : 'OFF'}`;
  $('mirror').setAttribute('aria-pressed', camera.mirrored);
}
function toggleMirror() {
  camera.setMirror(!camera.mirrored);
  showMirror();
  try { localStorage.setItem('booth-mirror', JSON.stringify(camera.mirror)); } catch {}
}

// claude.ai reloads the page after "allow camera"; remember to come back here.
const remember = (on) => { try { on ? sessionStorage.setItem('booth-opening', Date.now()) : sessionStorage.removeItem('booth-opening'); } catch {} };
const wasOpening = () => { try { return Date.now() - sessionStorage.getItem('booth-opening') < 120000; } catch { return false; } };

async function openCamera(action = () => camera.start()) {
  const mine = ++session;
  show('camera');
  resetShots();
  ready(false);
  $('flip').hidden = true;
  $('mirror').hidden = true;
  notice('waking up the camera… say yes if your browser asks!');
  try {
    await action();
    if (mine !== session) { if ($('camera').hidden) camera.stop(); return; }
    remember(false);
    const cams = await camera.list().catch(() => []);
    if (mine !== session) return;
    $('flip').hidden = cams.length < 2;
    showMirror();
    notice('');
    ready(true);
    $('take').focus({ preventScroll: true });
  } catch (e) {
    if (mine !== session) return;
    camera.stop();
    notice(cameraMessage(e), true);
  }
}

camera.onEnded = () => { session++; camera.stop(); resetShots(); ready(false); notice(cameraMessage(), true); };

async function takeThree() {
  const mine = ++session;
  const photos = [];
  resetShots();
  ready(false);
  try {
    for (let i = 0; i < SHOTS; i++) {
      slots[i].className = 'next';
      $('hint').textContent = `photo ${i + 1} of ${SHOTS}`;
      for (let n = COUNTDOWN_SECONDS; n > 0; n--) {
        const digit = document.createElement('span');
        digit.textContent = n;
        $('count').replaceChildren(digit);
        await sleep(1000);
        if (mine !== session) return;
      }
      $('count').textContent = '';
      photos.push(camera.capture(shape));
      $('flash').classList.remove('on');
      void $('flash').offsetWidth; // restart the flash animation
      $('flash').classList.add('on');
      slots[i].className = 'done';
      slots[i].style.backgroundImage = `url(${thumb(photos[i])})`;
      await sleep(PAUSE_BETWEEN_MS);
      if (mine !== session) return;
    }
    $('hint').textContent = 'printing your strip…';
    const blob = await makeStrip(photos);
    if (mine !== session) return;
    camera.stop();
    showResult(blob);
  } catch (e) {
    if (mine !== session) return;
    console.error(e);
    camera.stop();
    notice('oops, that one slipped away. try again?', true);
  }
}

function thumb(photo) {
  const c = document.createElement('canvas');
  c.width = 280; c.height = Math.round(280 / shape);
  c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

/* ---------- result ---------- */
function showResult(blob) {
  strip = blob;
  URL.revokeObjectURL(stripSrc);
  stripSrc = URL.createObjectURL(blob);
  $('strip').src = stripSrc;
  $('save-note').textContent = '';
  show('result');
  makeQR();
}

async function makeQR() {
  const mine = ++session;
  const box = $('qr');
  box.replaceChildren();
  box.hidden = false;
  box.classList.add('busy');
  $('qr-retry').hidden = true;
  $('qr-note').textContent = 'making your QR code…';
  $('qr-foot').textContent = '';
  try {
    const url = await uploadStrip(strip);
    if (mine !== session) return;
    drawQR(box, url);
    $('qr-note').textContent = 'SCAN TO TAKE YOUR MEMORIES WITH YOU ♡';
    $('qr-foot').textContent = shareNote();
  } catch (e) {
    if (mine !== session) return;
    console.error(e);
    box.hidden = true;
    $('qr-note').textContent = `no QR code this time: ${e.message || 'the upload failed.'}`;
    $('qr-retry').hidden = false;
  }
  box.classList.remove('busy');
}

async function save(blob, note) {
  note.textContent = '';
  try { if (await saveFile(blob)) note.textContent = 'saved! ♡'; }
  catch (e) { note.textContent = e.message; }
}

/* ---------- phone page ---------- */
async function openShared(id) {
  session++;
  camera.stop();
  show('phone');
  const img = $('phone-strip'), note = $('phone-note'), button = $('phone-download');
  const print = img.parentElement;
  print.hidden = true;
  button.hidden = true;
  note.textContent = 'finding your strip…';
  img.src = stripUrl(id);
  try { await img.decode(); }
  catch { note.textContent = "we couldn't find this strip. its link may have expired, or this page isn't shared with you yet."; return; }
  print.hidden = false;
  note.textContent = 'press and hold the strip to save it to your photos.';
  if (!(await canSave().catch(() => false))) return;
  button.hidden = false;
  button.onclick = async () => {
    // Re-draw from the loaded picture, so no second download is needed.
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    c.toBlob((b) => save(b, note), 'image/jpeg', 0.95);
  };
}

/* ---------- wiring ---------- */
function goHome() { session++; camera.stop(); remember(false); show('welcome'); }
const begin = () => { remember(true); openCamera(); };

$('start').onclick = begin;
$('retry').onclick = begin;
$('retake').onclick = begin;
$('take').onclick = takeThree;
$('mirror').onclick = toggleMirror;
$('flip').onclick = () => openCamera(() => camera.flip());
$('download').onclick = () => save(strip, $('save-note'));
$('qr-retry').onclick = makeQR;
document.querySelectorAll('[data-home]').forEach((b) => { b.onclick = goHome; });
addEventListener('pagehide', () => camera.stop());

function route() {
  const id = sharedId();
  if (id) openShared(id);
  else if (!$('phone').hidden) goHome();
}
$('preview-date').textContent = today();
addEventListener('hashchange', route);
route();
if (!sharedId() && wasOpening()) { remember(false); openCamera(); }
