// A voice call between two phones. The sound goes straight between them.
export const canCall = () => typeof RTCPeerConnection !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

const HELPERS = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];

export async function makeLine(onState) {
  let mic;
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch {
    throw new Error("Allow the microphone, then try again.");
  }
  const line = new RTCPeerConnection({ iceServers: HELPERS });
  mic.getTracks().forEach((track) => line.addTrack(track, mic));
  const speaker = new Audio();
  speaker.autoplay = true;
  speaker.setAttribute("playsinline", "");
  line.ontrack = (event) => {
    speaker.srcObject = event.streams[0];
    // answered from the phone's notice: some phones want one touch before sound
    speaker.play().catch(() => window.addEventListener("pointerdown", () => speaker.play().catch(() => {}), { once: true }));
  };
  line.onconnectionstatechange = () => onState(line.connectionState);
  // wait briefly for the ways to reach this phone, then send them all at once
  const ready = () =>
    new Promise((done) => {
      if (line.iceGatheringState === "complete") return done();
      const timer = setTimeout(done, 2500);
      line.addEventListener("icegatheringstatechange", () => {
        if (line.iceGatheringState !== "complete") return;
        clearTimeout(timer);
        done();
      });
    });
  return {
    async offer() {
      await line.setLocalDescription(await line.createOffer());
      await ready();
      return line.localDescription.sdp;
    },
    async answer(sdp) {
      await line.setRemoteDescription({ type: "offer", sdp });
      await line.setLocalDescription(await line.createAnswer());
      await ready();
      return line.localDescription.sdp;
    },
    accept: (sdp) => line.setRemoteDescription({ type: "answer", sdp }),
    mute: (off) => mic.getAudioTracks().forEach((track) => { track.enabled = !off; }),
    close() {
      mic.getTracks().forEach((track) => track.stop());
      line.onconnectionstatechange = null;
      line.close();
      speaker.srcObject = null;
    },
  };
}

// The ringing sound. Phones only allow sound after a touch, so the first touch
// anywhere in the app gets it ready.
let bell;
const wake = () => {
  try {
    bell = bell || new (window.AudioContext || window.webkitAudioContext)();
    if (bell.state !== "running") bell.resume().catch(() => {});
  } catch {}
};
let touched = Date.now();
if (typeof window !== "undefined")
  for (const kind of ["pointerdown", "touchend", "keydown"]) window.addEventListener(kind, () => { touched = Date.now(); wake(); }, { passive: true });
// somebody is really using the app, not a page left open on a desk
export const inUse = () => typeof document !== "undefined" && document.visibilityState === "visible" && Date.now() - touched < 5 * 60e3;

export function startRinging(loud) {
  const beep = (after, high) => {
    if (bell?.state !== "running") return;
    const at = bell.currentTime + after;
    const tone = bell.createOscillator();
    const level = bell.createGain();
    tone.frequency.value = high;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud ? 0.35 : 0.06, at + 0.03);
    level.gain.setValueAtTime(loud ? 0.35 : 0.06, at + 0.35);
    level.gain.linearRampToValueAtTime(0, at + 0.4);
    tone.connect(level).connect(bell.destination);
    tone.start(at);
    tone.stop(at + 0.42);
  };
  const once = () => {
    wake();
    beep(0.05, loud ? 660 : 425);
    beep(0.55, loud ? 830 : 425);
    if (loud) navigator.vibrate?.([350, 150, 350]);
  };
  once();
  const clock = setInterval(once, loud ? 2000 : 3500);
  return () => {
    clearInterval(clock);
    if (loud) navigator.vibrate?.(0);
  };
}
// Answered or over: take the ringing notice off the phone too.
export async function clearCallNotice() {
  try {
    const worker = await navigator.serviceWorker?.getRegistration("/");
    (await worker?.getNotifications({ tag: "call" }))?.forEach((item) => item.close());
  } catch {}
}
