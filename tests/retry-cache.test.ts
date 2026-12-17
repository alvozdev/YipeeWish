import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retryCache } from '../src/lib/retry-cache';

test('a temporary load failure can retry in the same tab, and successful loads are shared', async () => {
  let attempts = 0;
  const load = retryCache(async (key: string) => {
    attempts++;
    if (attempts === 1) return null;
    if (attempts === 2) throw new Error('temporary decode failure');
    return key;
  });
  const first = load('swingshot');
  assert.equal(load('swingshot'), first);
  assert.equal(await first, null);
  assert.equal(await load('swingshot'), null);
  assert.equal(await load('swingshot'), 'swingshot');
  assert.equal(await load('swingshot'), 'swingshot');
  assert.equal(attempts, 3);
});
