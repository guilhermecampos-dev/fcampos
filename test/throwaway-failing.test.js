import { test } from 'node:test';
import assert from 'node:assert/strict';

test('E02-REQ-15b: throwaway test that fails on purpose', () => {
  assert.equal(1, 2);
});
