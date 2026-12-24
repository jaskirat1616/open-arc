import { domToBlob } from "modern-screenshot";

export function screenshotFilename(title: string) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "page";
  return `open-arc-${slug}-${stamp}.png`;
}

export async function captureNode(node: HTMLElement) {
  const blob = await domToBlob(node, {
    scale: Math.min(2, window.devicePixelRatio || 1),
    backgroundColor: null,
    filter: (item) => {
      if (!(item instanceof HTMLElement)) return true;
      return item.dataset.captureIgnore !== "true";
    },
  });
  if (!blob || blob.size < 32) {
    throw new Error("The capture came back empty. Try again once the page has finished drawing.");
  }
  return blob;
}

export async function captureSharedScreen() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error("This browser cannot share the screen, so an embedded site cannot be captured here.");
  }
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false,
    });
  } catch (reason) {
    if (reason instanceof DOMException && reason.name === "NotAllowedError") {
      throw new Error("Screen capture was cancelled.");
    }
    throw new Error("The screen could not be shared for a capture.");
  }

  try {
    const video = document.createElement("video");
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play();
    await new Promise<void>((resolve) => {
      if (video.videoWidth > 0) {
        resolve();
        return;
      }
      video.onloadeddata = () => resolve();
    });
    await new Promise((resolve) => window.requestAnimationFrame(() => resolve(null)));
    if (!video.videoWidth || !video.videoHeight) {
      throw new Error("The shared screen had no picture to save.");
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("The capture could not be drawn.");
    context.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The capture came back empty.");
    return blob;
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyBlob(blob: Blob) {
  if (!navigator.clipboard || typeof ClipboardItem === "undefined") {
    throw new Error("This browser cannot copy an image. Download the PNG instead.");
  }
  await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
}
