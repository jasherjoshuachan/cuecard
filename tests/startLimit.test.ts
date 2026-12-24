import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startedInTime } from '../src/startLimit.ts';

const after = (ms: number, error?: string) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (error ? reject(new Error(error)) : resolve()), ms));

test('a start that answers in time counts, and its error is passed on', async () => {
  assert.equal(await startedInTime(after(1), 200), true);
  await assert.rejects(startedInTime(after(1, 'no camera'), 200), /no camera/);
});

test('a start that never answers is given up on', async () => {
  assert.equal(await startedInTime(new Promise(() => {}), 10), false);
});

test('an error after giving up is not left unhandled', async () => {
  assert.equal(await startedInTime(after(20, 'late'), 5), false);
  await after(40);
});
