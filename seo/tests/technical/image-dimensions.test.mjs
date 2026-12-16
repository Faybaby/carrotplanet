import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyImages } from '../../../scripts/measure-carrot-images.mjs';

test('published Carrot body and social image dimensions match the reviewed files', async () => {
  const counts = await verifyImages();
  assert.ok(counts.images > 0 && counts.tags > 0, 'No images checked');
});
