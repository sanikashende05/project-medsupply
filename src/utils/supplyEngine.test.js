import { describe, it, expect } from 'vitest';
import * as supplyEngine from './supplyEngine';

describe('supplyEngine exports and guardrails', () => {
  it('exports callable functions or helpers cleanly', () => {
    const exportedEntries = Object.entries(supplyEngine);
    expect(exportedEntries.length).toBeGreaterThan(0);

    for (const [, value] of exportedEntries) {
      if (typeof value === 'function') {
        expect(() => value([], {})).not.toThrow();
      }
    }
  });
});
