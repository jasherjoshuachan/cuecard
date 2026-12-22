import assert from 'node:assert/strict';
import { test } from 'node:test';
import { insetsFor, intersect, PORTRAIT } from '../src/safeZones.ts';

test('All portrait is the max inset on each edge (matches BRIEF table)', () => {
  assert.deepEqual(insetsFor('all-portrait', false), { top: 0.07, bottom: 0.25, left: 0.04, right: 0.14 });
});

test('single platform returns its own insets', () => {
  assert.deepEqual(insetsFor('tiktok', false), PORTRAIT.tiktok.insets);
});

test('landscape always uses YouTube 16:9, off draws nothing', () => {
  assert.deepEqual(insetsFor('tiktok', true), { top: 0.04, bottom: 0.1, left: 0.03, right: 0.03 });
  assert.equal(insetsFor('off', false), null);
});

test('intersect never goes below zero', () => {
  assert.deepEqual(intersect([]), { top: 0, bottom: 0, left: 0, right: 0 });
});
