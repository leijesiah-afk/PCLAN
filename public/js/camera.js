// Everything that touches the webcam.
export class Camera {
  constructor(video) {
    this.video = video;
    this.stream = null;
    this.facing = 'user';
    this.deviceId = null;
    this.onEnded = () => {};
    // Selfie view starts mirrored, like a real booth. A back camera does not.
    this.mirror = { front: true, back: false };
    this.side = 'front';
  }

  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NoCameraSupport' });
    this.stop();
    const pick = this.deviceId ? { deviceId: { exact: this.deviceId } } : { facingMode: this.facing };
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { ...pick, width: { ideal: 1920 }, height: { ideal: 1440 } },
    });
    this.stream = stream;
    const track = stream.getVideoTracks()[0];
    track.addEventListener('ended', () => { if (this.stream === stream) this.onEnded(); });
    this.side = track.getSettings().facingMode === 'environment' ? 'back' : 'front';
    this.setMirror(this.mirrored);
    this.video.srcObject = stream;
    await this.video.play();
  }

  get mirrored() { return this.mirror[this.side]; }

  // Changes the live view and the photos together, so they always match.
  setMirror(on) {
    this.mirror[this.side] = on;
    this.video.classList.toggle('mirror', on);
  }

  stop() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  async list() {
    return (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
  }

  async flip() {
    const before = { facing: this.facing, deviceId: this.deviceId };
    const now = this.stream?.getVideoTracks()[0].getSettings() ?? {};
    if (now.facingMode) { // phones and tablets: front and back
      this.deviceId = null;
      this.facing = now.facingMode === 'environment' ? 'user' : 'environment';
    } else { // computers: next webcam
      const cams = await this.list();
      const at = cams.findIndex((c) => c.deviceId === now.deviceId);
      this.deviceId = cams[(at + 1) % cams.length].deviceId;
    }
    try { await this.start(); }
    catch (e) { Object.assign(this, before); await this.start(); }
  }

  // Returns a full-resolution canvas, cropped to the area shown on screen.
  capture(shape) {
    const { videoWidth: vw, videoHeight: vh } = this.video;
    if (!this.stream || !vw) throw new Error('The camera is not ready');
    const w = Math.round(Math.min(vw, vh * shape)), h = Math.round(w / shape);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    if (this.mirrored) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(this.video, (vw - w) / 2, (vh - h) / 2, w, h, 0, 0, w, h);
    return c;
  }
}

export function cameraMessage(error) {
  switch (error?.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return "we can't see you yet! allow the camera for this page, then try again. if no question pops up, check the camera setting in your browser. inside the Claude phone app the camera is off, so open this link in Chrome or Safari there.";
    case 'NotFoundError':
    case 'OverconstrainedError':
      return "we couldn't find a camera. plug one in, or open this page on a phone or laptop that has one.";
    case 'NotReadableError':
    case 'AbortError':
      return 'another app is using the camera. close it (video calls are the usual one), then try again.';
    case 'NoCameraSupport':
      return "this browser can't use the camera here. try the newest Chrome, Safari, Edge or Firefox, on an https address.";
    default:
      return 'the camera went to sleep. try again to wake it up.';
  }
}
