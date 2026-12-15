import assert from "node:assert/strict";
import test from "node:test";
import { compressImage, MAX_EDGE, TARGET_BYTES } from "../app/admin/_lib/compress-image.ts";
import { MAX_UPLOAD_BYTES } from "../worker/admin/media-config.ts";
import nextConfig from "../next.config.ts";

/** Stands in for the browser: an encoder whose output size is bytesAt(quality). */
function fakeBrowser({ width, height, bytesAt, webp = true }) {
  const calls = [];
  const canvas = {
    getContext: () => ({ drawImage() {} }),
    toBlob(done, type, quality) {
      calls.push({ type, quality });
      const actual = type === "image/webp" && !webp ? "image/png" : type;
      done(new Blob([new Uint8Array(bytesAt(quality))], { type: actual }));
    },
  };
  globalThis.createImageBitmap = async () => ({ width, height, close() {} });
  globalThis.document = { createElement: () => canvas };
  return { calls, canvas };
}

const photo = (bytes) => new File([new Uint8Array(bytes)], "lawn.jpg", { type: "image/jpeg" });

test("an ordinary photo is encoded once, at the best quality", async () => {
  const { calls, canvas } = fakeBrowser({ width: 4400, height: 2200, bytesAt: () => 300_000 });
  const out = await compressImage(photo(2_000_000));
  assert.equal(out.name, "lawn.webp");
  assert.equal(canvas.width, MAX_EDGE);
  assert.deepEqual(calls.map((call) => call.quality), [0.88]);
});

test("a heavy photo steps down in quality until it fits", async () => {
  const { calls } = fakeBrowser({ width: 1856, height: 1376, bytesAt: (q) => (q > 0.8 ? 1_100_000 : 900_000) });
  const out = await compressImage(photo(1_500_000));
  assert.ok(out.size <= TARGET_BYTES);
  assert.deepEqual(calls.map((call) => call.quality), [0.88, 0.82, 0.76]);
});

test("a browser without WebP encoding gets a JPEG that still fits", async () => {
  fakeBrowser({ width: 1856, height: 1376, webp: false, bytesAt: (q) => (q > 0.85 ? 1_100_000 : 900_000) });
  const out = await compressImage(photo(1_500_000));
  assert.equal(out.name, "lawn.jpg");
  assert.equal(out.type, "image/jpeg");
  assert.ok(out.size <= TARGET_BYTES);
});

test("the original is kept when it is already the smaller file", async () => {
  fakeBrowser({ width: 800, height: 600, bytesAt: () => 200_000 });
  const original = photo(100_000);
  assert.equal(await compressImage(original), original);
});

test("the framework's body limit lets a full-size upload through", () => {
  const limit = Number.parseFloat(nextConfig.experimental.serverActions.bodySizeLimit) * 1024 * 1024;
  assert.ok(limit > MAX_UPLOAD_BYTES, "uploads would be refused with a bare 413");
  assert.ok(limit < 4.5 * 1024 * 1024, "over Vercel's own ceiling");
});
