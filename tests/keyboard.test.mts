import test from 'node:test';
import assert from 'node:assert/strict';
import {
  keyboardOverlap,
  inputScrollTarget,
} from '../src/components/keyboardGeometry.ts';

test('only the part of the keyboard overlapping the form needs padding', () => {
  assert.equal(keyboardOverlap(32, 788, 520), 300);
  assert.equal(keyboardOverlap(32, 488, 520), 0);
  assert.equal(keyboardOverlap(32, 488, 460), 60);
  assert.equal(keyboardOverlap(32, 788), 0);
});

test('wallet and balance follow the visible area above the footer', () => {
  assert.equal(inputScrollTarget(0, 330, 460, 52), 194);
  assert.equal(inputScrollTarget(194, 290, 346, 52), 314);
  assert.equal(inputScrollTarget(314, 290, -48, 52), 254);
});

test('leave visible inputs in place and keep long notes accessible', () => {
  assert.equal(inputScrollTarget(50, 310, 130, 48), 50);
  assert.equal(inputScrollTarget(20, 140, 90, 180), 110);
  assert.equal(inputScrollTarget(0, 300, 0, 50), 0);
});
