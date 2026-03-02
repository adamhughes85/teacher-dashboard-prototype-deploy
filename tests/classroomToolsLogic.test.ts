import assert from 'node:assert/strict';
import test from 'node:test';

import { computeSelectorPool } from '../src/lib/classroomToolsLogic.js';

test('computeSelectorPool keeps present and unpicked students in roster order', () => {
  const students = [
    { id: 's1', present: true },
    { id: 's2', present: false },
    { id: 's3', present: true },
    { id: 's4', present: true }
  ];

  const pool = computeSelectorPool(students, ['s3']);
  assert.deepEqual(pool, ['s1', 's4']);
});

test('computeSelectorPool returns empty after every present student has been picked', () => {
  const students = [
    { id: 's1', present: true },
    { id: 's2', present: false },
    { id: 's3', present: true }
  ];

  const pool = computeSelectorPool(students, ['s1', 's3']);
  assert.deepEqual(pool, []);
});
