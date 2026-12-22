import test from 'node:test';
import assert from 'node:assert/strict';

import { pickRecipeImage, sizedImageUrl } from './imageUrl.ts';

const placeholder = 'https://images.unsplash.com/photo-1495521821757-a1efb6729352?q=80&w=2626&auto=format&fit=crop';

test('sizedImageUrl requests Unsplash images at the displayed size', () => {
  assert.equal(new URL(sizedImageUrl(placeholder, 56, 3)).searchParams.get('w'), '200');
  assert.equal(new URL(sizedImageUrl(placeholder, 170, 3)).searchParams.get('w'), '600');
  assert.equal(new URL(sizedImageUrl(placeholder, 1024, 2)).searchParams.get('w'), '1600');
  assert.equal(new URL(sizedImageUrl(placeholder, 56, 3)).searchParams.get('q'), '80');
});

test('sizedImageUrl leaves other images untouched', () => {
  const storage = 'https://patient-swan-852.convex.cloud/api/storage/abc';
  assert.equal(sizedImageUrl(storage, 56, 3), storage);
  assert.equal(sizedImageUrl(placeholder, 0, 3), placeholder);
});

test('pickRecipeImage uses the thumbnail only where it stays sharp', () => {
  assert.equal(pickRecipeImage('orig', 'thumb', 64, 3), 'thumb');
  assert.equal(pickRecipeImage('orig', 'thumb', 340, 3), 'orig', 'full-width cards keep the original');
  assert.equal(pickRecipeImage('orig', undefined, 64, 3), 'orig');
  assert.equal(pickRecipeImage('orig', 'thumb', 0, 3), 'orig', 'unknown size keeps the original');
});

test('pickRecipeImage keeps the thumbnail for the favorites grid on large 3x phones', () => {
  // Rasterkachel = (Breite − 2 × 24 px Rand − 16 px Abstand) / 2: 430 pt → 183, 440 pt → 188.
  assert.equal(pickRecipeImage('orig', 'thumb', 183, 3), 'thumb', 'iPhone Plus / Pro Max (430 pt)');
  assert.equal(pickRecipeImage('orig', 'thumb', 188, 3), 'thumb', 'iPhone 16/17 Pro Max (440 pt)');
  assert.equal(pickRecipeImage('orig', 'thumb', 174, 3.5), 'thumb', 'Android 412 dp at 3.5x');
});
