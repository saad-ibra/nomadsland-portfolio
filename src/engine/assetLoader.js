/**
 * Cached image preloader for pixel-art tilesets and sprite sheets.
 * Ensures canvas renderers only draw once sheets have decoded.
 */

const imageCache = new Map();
const promiseCache = new Map();

export function loadImage(src) {
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src));
  }
  if (promiseCache.has(src)) {
    return promiseCache.get(src);
  }
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(src, img);
      promiseCache.delete(src);
      resolve(img);
    };
    img.onerror = (err) => {
      promiseCache.delete(src);
      reject(new Error(`Failed to load asset: ${src}`, { cause: err }));
    };
    img.src = src;
  });
  promiseCache.set(src, promise);
  return promise;
}

export function loadImages(srcs) {
  return Promise.all(srcs.map(loadImage));
}

export function getCachedImage(src) {
  return imageCache.get(src) || null;
}
