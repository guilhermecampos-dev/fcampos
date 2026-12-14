// THROWAWAY (E01-REQ-01/-02 check): a deliberately failing money-rule test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paraCentavos } from '../src/classificar.js';

test('throwaway: R$ 19.99 is 1998 cents (deliberately wrong)', () => {
  assert.equal(paraCentavos(19.99), 1998);
});
