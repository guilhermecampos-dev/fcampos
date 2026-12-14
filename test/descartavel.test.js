// THROWAWAY (E01-REQ-04 check): most money-rule tests removed, so coverage falls below the 70% floor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dataLocal } from '../src/classificar.js';

test('throwaway: only dataLocal is exercised', () => {
  assert.equal(dataLocal('2027-07-28T03:00:00.000Z'), '2027-07-28');
});
