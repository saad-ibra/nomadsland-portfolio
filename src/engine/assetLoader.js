import { SHEETS, UI_SKINS } from './spriteAtlas';
import { fetchLiveGithubData } from '../services/githubTelemetry';

/**
 * Cached image & data preloader for pixel-art tilesets, sprite sheets, UI skins,
 * and portfolio JSON feeds so every scene enters pre-decoded with zero pop-in.
 */

const imageCache = new Map();
const promiseCache = new Map();
let githubCache = null;
let goodreadsCache = null;
let preloadPromise = null;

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
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // decode() can reject on certain browsers even when onload already completed
      }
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

/**
 * Returns an array of decoded HTMLImageElements synchronously if all srcs are already cached;
 * otherwise returns null so the caller can fall back to loadImages(srcs).
 */
export function getCachedImagesSync(srcs) {
  const out = new Array(srcs.length);
  for (let i = 0; i < srcs.length; i++) {
    const img = imageCache.get(srcs[i]);
    if (!img) return null;
    out[i] = img;
  }
  return out;
}

export function getPrefetchedGithub() {
  return githubCache;
}

export function getPrefetchedGoodreads() {
  return goodreadsCache;
}

/**
 * Preloads and decodes every pixel-art tileset, sprite sheet, UI frame,
 * and static JSON data feed during the startup loading screen.
 */
export function preloadAllGameAssets(onProgress) {
  if (preloadPromise) return preloadPromise;

  const sheetSrcs = Object.values(SHEETS).map((s) => s.src);
  const controlImgs = ['/doodle-brain.png', '/doodle-island.png', '/doodle-butterflies.png'];
  const allImages = [...new Set([...sheetSrcs, ...UI_SKINS, ...controlImgs])];
  const totalTasks = allImages.length + 2; // + github.json & goodreads.json
  let completed = 0;

  const bump = () => {
    completed++;
    if (onProgress) onProgress(Math.min(1, completed / totalTasks));
  };

  const imgTasks = allImages.map((src) =>
    loadImage(src).catch(() => null).finally(bump)
  );

  const githubTask = fetchLiveGithubData()
    .then((data) => {
      if (data) githubCache = data;
    })
    .catch(() => null)
    .finally(bump);

  const goodreadsTask = fetch('/goodreads.json')
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data) goodreadsCache = data;
    })
    .catch(() => null)
    .finally(bump);

  preloadPromise = Promise.all([...imgTasks, githubTask, goodreadsTask]).then(() => {
    if (onProgress) onProgress(1);
  });
  return preloadPromise;
}
