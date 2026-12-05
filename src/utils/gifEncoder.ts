/**
 * Pure TypeScript GIF89a (LZW) Encoder + Browser Video-to-GIF Converter.
 * Runs 100% client-side with zero external dependencies.
 */

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  delayMs: number;
}

export interface VideoToGifOptions {
  startSeconds: number;
  durationSeconds: number;
  fps: 6 | 8 | 10;
  width: 240 | 320;
  onProgress?: (percent: number, stage: string) => void;
}

interface ColorBox {
  colors: number[]; // packed 15-bit RGB555 indices
  counts: Map<number, number>;
  rMin: number;
  rMax: number;
  gMin: number;
  gMax: number;
  bMin: number;
  bMax: number;
  totalPixels: number;
}

function makeColorBox(colors: number[], counts: Map<number, number>): ColorBox {
  let rMin = 31;
  let rMax = 0;
  let gMin = 31;
  let gMax = 0;
  let bMin = 31;
  let bMax = 0;
  let totalPixels = 0;

  for (let i = 0; i < colors.length; i++) {
    const c = colors[i];
    const r = (c >> 10) & 31;
    const g = (c >> 5) & 31;
    const b = c & 31;
    if (r < rMin) rMin = r;
    if (r > rMax) rMax = r;
    if (g < gMin) gMin = g;
    if (g > gMax) gMax = g;
    if (b < bMin) bMin = b;
    if (b > bMax) bMax = b;
    totalPixels += counts.get(c) ?? 1;
  }

  return { colors, counts, rMin, rMax, gMin, gMax, bMin, bMax, totalPixels };
}

/**
 * Median-cut quantizer building a 256-entry RGB palette (768 bytes)
 * and a fast 32x32x32 RGB555 lookup table.
 */
function buildPaletteAndLut(frames: GifFrameInput[]): {
  palette: Uint8Array;
  lut: Uint8Array;
} {
  const counts = new Map<number, number>();
  // Sample pixels across all frames
  for (let f = 0; f < frames.length; f++) {
    const rgba = frames[f].rgba;
    const stride = rgba.length > 320 * 320 * 4 ? 8 : 4;
    for (let i = 0; i < rgba.length; i += stride) {
      const r5 = rgba[i] >> 3;
      const g5 = rgba[i + 1] >> 3;
      const b5 = rgba[i + 2] >> 3;
      const key = (r5 << 10) | (g5 << 5) | b5;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const uniqueColors = Array.from(counts.keys());
  const palette = new Uint8Array(256 * 3);
  const lut = new Uint8Array(32768);

  if (uniqueColors.length === 0) {
    return { palette, lut };
  }

  const boxes: ColorBox[] = [makeColorBox(uniqueColors, counts)];

  while (boxes.length < 256) {
    let bestIdx = -1;
    let bestScore = -1;

    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.colors.length <= 1) continue;
      const span = Math.max(box.rMax - box.rMin, box.gMax - box.gMin, box.bMax - box.bMin);
      const score = span * Math.sqrt(box.totalPixels);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    if (bestIdx === -1) break;

    const box = boxes[bestIdx];
    const rRange = box.rMax - box.rMin;
    const gRange = box.gMax - box.gMin;
    const bRange = box.bMax - box.bMin;

    const shift = rRange >= gRange && rRange >= bRange ? 10 : gRange >= bRange ? 5 : 0;
    box.colors.sort((a, b) => ((a >> shift) & 31) - ((b >> shift) & 31));

    const halfPixels = box.totalPixels / 2;
    let acc = 0;
    let splitIdx = 1;
    for (let i = 0; i < box.colors.length - 1; i++) {
      acc += counts.get(box.colors[i]) ?? 1;
      if (acc >= halfPixels) {
        splitIdx = Math.max(1, i + 1);
        break;
      }
    }

    const left = box.colors.slice(0, splitIdx);
    const right = box.colors.slice(splitIdx);
    boxes.splice(bestIdx, 1, makeColorBox(left, counts), makeColorBox(right, counts));
  }

  const paletteCount = Math.min(256, boxes.length);
  const pR = new Uint8Array(paletteCount);
  const pG = new Uint8Array(paletteCount);
  const pB = new Uint8Array(paletteCount);

  for (let i = 0; i < paletteCount; i++) {
    const box = boxes[i];
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let wSum = 0;
    for (let j = 0; j < box.colors.length; j++) {
      const c = box.colors[j];
      const w = counts.get(c) ?? 1;
      rSum += (((c >> 10) & 31) * 255 / 31) * w;
      gSum += (((c >> 5) & 31) * 255 / 31) * w;
      bSum += ((c & 31) * 255 / 31) * w;
      wSum += w;
    }
    const r = wSum > 0 ? Math.round(rSum / wSum) : 0;
    const g = wSum > 0 ? Math.round(gSum / wSum) : 0;
    const b = wSum > 0 ? Math.round(bSum / wSum) : 0;
    pR[i] = r;
    pG[i] = g;
    pB[i] = b;
    palette[i * 3] = r;
    palette[i * 3 + 1] = g;
    palette[i * 3 + 2] = b;
  }

  // Assign LUT entries directly from each box's colors first
  const visited = new Uint8Array(32768);
  for (let i = 0; i < paletteCount; i++) {
    const box = boxes[i];
    for (let j = 0; j < box.colors.length; j++) {
      const c = box.colors[j];
      lut[c] = i;
      visited[c] = 1;
    }
  }

  // Nearest-color fallback for any unvisited RGB555 colors during encoding
  for (let f = 0; f < frames.length; f++) {
    const rgba = frames[f].rgba;
    for (let i = 0; i < rgba.length; i += 4) {
      const key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
      if (visited[key]) continue;
      const r = rgba[i];
      const g = rgba[i + 1];
      const b = rgba[i + 2];
      let best = 0;
      let bestDist = Infinity;
      for (let p = 0; p < paletteCount; p++) {
        const dr = r - pR[p];
        const dg = g - pG[p];
        const db = b - pB[p];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          best = p;
          if (dist === 0) break;
        }
      }
      lut[key] = best;
      visited[key] = 1;
    }
  }

  return { palette, lut };
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const maxTableSize = 4096;

  // Hash table for (prefix << 8 | suffix) -> code
  const HASH_SIZE = 8192;
  const hashKeys = new Int32Array(HASH_SIZE).fill(-1);
  const hashVals = new Int16Array(HASH_SIZE);

  const out: number[] = [];
  const subBlock = new Uint8Array(255);
  let subLen = 0;

  let bitBuffer = 0;
  let bitCount = 0;

  const flushSubBlock = () => {
    if (subLen > 0) {
      out.push(subLen);
      for (let i = 0; i < subLen; i++) {
        out.push(subBlock[i]);
      }
      subLen = 0;
    }
  };

  const emitCode = (code: number, codeSize: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      subBlock[subLen++] = bitBuffer & 0xff;
      if (subLen === 255) flushSubBlock();
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;

  const resetTable = () => {
    hashKeys.fill(-1);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  out.push(minCodeSize);
  emitCode(clearCode, codeSize);

  if (indices.length > 0) {
    let prefix = indices[0];

    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      let slot = ((key * 2654435761) >>> 19) & (HASH_SIZE - 1);
      let found = -1;

      while (hashKeys[slot] !== -1) {
        if (hashKeys[slot] === key) {
          found = hashVals[slot];
          break;
        }
        slot = (slot + 1) & (HASH_SIZE - 1);
      }

      if (found !== -1) {
        prefix = found;
      } else {
        emitCode(prefix, codeSize);
        if (nextCode < maxTableSize) {
          hashKeys[slot] = key;
          hashVals[slot] = nextCode;
          nextCode++;
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          emitCode(clearCode, codeSize);
          resetTable();
        }
        prefix = k;
      }
    }

    emitCode(prefix, codeSize);
  }

  emitCode(eoiCode, codeSize);
  if (bitCount > 0) {
    subBlock[subLen++] = bitBuffer & 0xff;
  }
  flushSubBlock();
  out.push(0x00); // Block terminator

  return new Uint8Array(out);
}

/**
 * Encodes an array of RGBA frames into a valid looping GIF89a Uint8Array.
 */
export function encodeGif89a(
  width: number,
  height: number,
  frames: GifFrameInput[],
  onFrameEncoded?: (frameIndex: number, totalFrames: number) => void,
): Uint8Array {
  if (width <= 0 || height <= 0) {
    throw new Error('GIF dimensions must be positive integers.');
  }
  if (frames.length === 0) {
    throw new Error('At least one frame is required to encode a GIF.');
  }

  const expectedLen = width * height * 4;
  for (const frame of frames) {
    if (frame.rgba.length !== expectedLen) {
      throw new Error(`Frame buffer length mismatch: expected ${expectedLen}, got ${frame.rgba.length}.`);
    }
  }

  const { palette, lut } = buildPaletteAndLut(frames);
  const chunks: Uint8Array[] = [];

  // 1. Header + Logical Screen Descriptor (13 bytes)
  const header = new Uint8Array(13);
  // "GIF89a"
  header[0] = 0x47;
  header[1] = 0x49;
  header[2] = 0x46;
  header[3] = 0x38;
  header[4] = 0x39;
  header[5] = 0x61;
  // Width (LE)
  header[6] = width & 0xff;
  header[7] = (width >> 8) & 0xff;
  // Height (LE)
  header[8] = height & 0xff;
  header[9] = (height >> 8) & 0xff;
  // Global Color Table Flag (1) | Color Res (7) | Sort (0) | Size of GCT (7 -> 256)
  header[10] = 0xf7;
  header[11] = 0x00; // Background color index
  header[12] = 0x00; // Pixel aspect ratio
  chunks.push(header);

  // 2. Global Color Table (768 bytes)
  chunks.push(palette);

  // 3. NETSCAPE2.0 Application Extension (Infinite Auto-Loop)
  chunks.push(
    new Uint8Array([
      0x21, 0xff, 0x0b,
      0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
      0x03, 0x01,
      0x00, 0x00, // Loop count 0 = infinite
      0x00,
    ]),
  );

  // 4. Frames
  const pixelIndices = new Uint8Array(width * height);
  for (let f = 0; f < frames.length; f++) {
    const { rgba, delayMs } = frames[f];
    const delayCentisec = Math.max(2, Math.round(delayMs / 10));

    // Graphic Control Extension
    chunks.push(
      new Uint8Array([
        0x21, 0xf9, 0x04,
        0x04, // Disposal method: Do not dispose
        delayCentisec & 0xff,
        (delayCentisec >> 8) & 0xff,
        0x00, // Transparent color index (unused)
        0x00,
      ]),
    );

    // Image Descriptor
    chunks.push(
      new Uint8Array([
        0x2c,
        0x00, 0x00, // Left
        0x00, 0x00, // Top
        width & 0xff,
        (width >> 8) & 0xff,
        height & 0xff,
        (height >> 8) & 0xff,
        0x00, // Use global color table, non-interlaced
      ]),
    );

    // Map RGBA pixels to palette indices via RGB555 LUT
    for (let p = 0, i = 0; p < pixelIndices.length; p++, i += 4) {
      const key = ((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3);
      pixelIndices[p] = lut[key];
    }

    chunks.push(lzwEncode(pixelIndices, 8));
    onFrameEncoded?.(f + 1, frames.length);
  }

  // 5. GIF Trailer
  chunks.push(new Uint8Array([0x3b]));

  // Concatenate chunks
  let totalLen = 0;
  for (const c of chunks) totalLen += c.length;
  const result = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    result.set(c, offset);
    offset += c.length;
  }
  return result;
}

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const clamped = Math.max(0, Math.min(timeSec, Math.max(0, (video.duration || 0) - 0.02)));
    if (Math.abs(video.currentTime - clamped) < 0.01 && video.readyState >= 2) {
      resolve();
      return;
    }
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Gagal memproses frame video.'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.currentTime = clamped;
  });
}

/**
 * Extracts frames from an HTMLVideoElement using Canvas and encodes an auto-looping GIF89a Blob.
 */
export async function convertVideoToGifBlob(
  video: HTMLVideoElement,
  options: VideoToGifOptions,
): Promise<Blob> {
  const { startSeconds, durationSeconds, fps, width, onProgress } = options;

  const vw = video.videoWidth || 320;
  const vh = video.videoHeight || 240;
  const targetWidth = width;
  const targetHeight = Math.max(16, Math.round((vh / vw) * targetWidth));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D tidak tersedia di browser ini.');
  }

  const totalFrames = Math.max(2, Math.round(durationSeconds * fps));
  const frameStep = durationSeconds / totalFrames;
  const delayMs = Math.round(1000 / fps);
  const frames: GifFrameInput[] = [];

  video.pause();
  onProgress?.(5, 'Mengambil frame video...');

  for (let i = 0; i < totalFrames; i++) {
    const t = startSeconds + i * frameStep;
    await seekVideo(video, t);
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
    const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
    frames.push({
      rgba: new Uint8ClampedArray(imgData.data),
      delayMs,
    });
    const pct = 5 + Math.round(((i + 1) / totalFrames) * 55);
    onProgress?.(pct, `Mengambil frame ${i + 1}/${totalFrames}...`);
    // Yield to browser paint loop so progress bar updates smoothly
    await new Promise((r) => setTimeout(r, 0));
  }

  onProgress?.(65, 'Mengompresi GIF89a (LZW)...');
  await new Promise((r) => setTimeout(r, 10));

  const bytes = encodeGif89a(targetWidth, targetHeight, frames, (done, total) => {
    const pct = 65 + Math.round((done / total) * 33);
    onProgress?.(pct, `Encoding frame ${done}/${total}...`);
  });

  onProgress?.(100, 'Selesai!');
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'image/gif' });
}
