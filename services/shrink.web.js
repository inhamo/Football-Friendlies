// Makes a phone photo small enough for slow internet. Drawing it again also
// leaves behind everything hidden in the file, such as where it was taken.
export const canAddPictures = true;

const MOST = 230 * 1024;
export async function shrink(uri) {
  const image = new window.Image();
  await new Promise((done, fail) => {
    image.onload = done;
    image.onerror = () => fail(new Error("That picture did not open. Choose another one."));
    image.src = uri;
  });
  for (const [side, quality] of [[1200, 0.74], [1080, 0.62], [900, 0.55], [720, 0.5], [560, 0.45]]) {
    const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
    const w = Math.max(1, Math.round(image.naturalWidth * scale));
    const h = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const pen = canvas.getContext("2d");
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, w, h);
    pen.drawImage(image, 0, 0, w, h);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (blob && blob.size <= MOST) return { blob, w, h, uri: URL.createObjectURL(blob) };
  }
  throw new Error("That picture is too big. Choose another one.");
}
