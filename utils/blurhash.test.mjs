import test from 'node:test';
import assert from 'node:assert/strict';

import { blurhashSampleSize } from './blurhash.ts';

test('blurhashSampleSize shrinks photos to a tiny sample before encoding', () => {
  // Auf 1200 × 900 dauerte encode() 2 s (Desktop-CPU), auf 32 × 24 rund 2 ms.
  assert.deepEqual(blurhashSampleSize(1200, 900), { width: 32, height: 24 });
  assert.deepEqual(blurhashSampleSize(900, 1200), { width: 24, height: 32 });
  assert.deepEqual(blurhashSampleSize(4000, 100), { width: 32, height: 1 });
});

test('blurhashSampleSize leaves images that are already tiny unchanged', () => {
  assert.deepEqual(blurhashSampleSize(20, 10), { width: 20, height: 10 });
});
