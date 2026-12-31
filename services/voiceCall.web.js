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
    speaker.play().catch(() => {});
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
