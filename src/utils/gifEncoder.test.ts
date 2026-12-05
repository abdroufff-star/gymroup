import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeGif89a } from './gifEncoder';

test('encodeGif89a produces valid GIF89a binary with NETSCAPE2.0 loop and trailer', () => {
  const width = 16;
  const height = 12;

  const makeGradientFrame = (offset: number) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        rgba[idx] = (x * 16 + offset) & 255;
        rgba[idx + 1] = (y * 20 + offset) & 255;
        rgba[idx + 2] = 128;
        rgba[idx + 3] = 255;
      }
    }
    return { rgba, delayMs: 125 };
  };

  const bytes = encodeGif89a(width, height, [
    makeGradientFrame(0),
    makeGradientFrame(40),
    makeGradientFrame(80),
  ]);

  // Verify GIF89a magic signature
  const signature = String.fromCharCode(...bytes.slice(0, 6));
  assert.equal(signature, 'GIF89a');

  // Verify logical screen descriptor width & height (LE16)
  assert.equal(bytes[6] | (bytes[7] << 8), width);
  assert.equal(bytes[8] | (bytes[9] << 8), height);

  // Verify NETSCAPE2.0 auto-loop extension exists right after header (13) + GCT (768)
  const netscapeStart = 13 + 768;
  assert.equal(bytes[netscapeStart], 0x21);
  assert.equal(bytes[netscapeStart + 1], 0xff);
  const netscapeLabel = String.fromCharCode(...bytes.slice(netscapeStart + 3, netscapeStart + 14));
  assert.equal(netscapeLabel, 'NETSCAPE2.0');

  // Verify GIF trailer byte 0x3B
  assert.equal(bytes[bytes.length - 1], 0x3b);

  // Should contain 3 graphic control extensions (0x21 0xF9 0x04)
  let gceCount = 0;
  for (let i = netscapeStart + 19; i < bytes.length - 2; i++) {
    if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) {
      gceCount++;
    }
  }
  assert.equal(gceCount, 3);
});

test('encodeGif89a handles large frames with >256 distinct colors and throws on bad inputs', () => {
  const width = 40;
  const height = 40;
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = (i * 7) & 255;
    rgba[i * 4 + 1] = (i * 13) & 255;
    rgba[i * 4 + 2] = (i * 29) & 255;
    rgba[i * 4 + 3] = 255;
  }

  const gif = encodeGif89a(width, height, [{ rgba, delayMs: 100 }]);
  assert.equal(String.fromCharCode(...gif.slice(0, 6)), 'GIF89a');
  assert.equal(gif[gif.length - 1], 0x3b);
  assert.ok(gif.length > 800);

  assert.throws(() => encodeGif89a(0, 10, [{ rgba, delayMs: 100 }]));
  assert.throws(() => encodeGif89a(10, 10, []));
});
