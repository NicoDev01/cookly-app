import { encode } from "blurhash";

/** Kantenlänge der Probe: Für 4 × 3 Komponenten reicht ein Mini-Bild, das volle Foto blockiert den Main-Thread sekundenlang. */
const SAMPLE_MAX_SIZE = 32;

export const blurhashSampleSize = (width: number, height: number) => {
  const scale = Math.min(1, SAMPLE_MAX_SIZE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
};

const loadImage = async (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (...args) => reject(args);
    img.crossOrigin = "Anonymous"; // Important for external images
    img.src = src;
  });

const getImageData = (image: HTMLImageElement): ImageData => {
  const { width, height } = blurhashSampleSize(image.naturalWidth || image.width, image.naturalHeight || image.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not get canvas context");
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
};

export const encodeImageToBlurhash = async (imageUrl: string): Promise<string> => {
  const image = await loadImage(imageUrl);
  const imageData = getImageData(image);
  // 4x3 components is a good balance for most images
  return encode(imageData.data, imageData.width, imageData.height, 4, 3);
};
