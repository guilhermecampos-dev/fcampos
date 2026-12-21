import { test } from 'node:test';
import assert from 'node:assert/strict';

// Deliberate failure to exercise the PR's Auto-fix monitor; reverted in the next commit.
test('Auto-fix drill: this test fails on purpose', () => {
  assert.equal(1 + 1, 3);
});
