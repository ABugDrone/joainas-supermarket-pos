import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

describe('Sales product list', () => {
  const source = readFileSync(
    resolve(process.cwd(), 'src/components/POSModule.tsx'),
    'utf8'
  );

  test('the entire product row adds the item to the bill', () => {
    expect(source).toContain('onClick={() => requestAddToCart(p, 1)}');
    expect(source).toContain('cursor-pointer');
    expect(source).toContain('title={`Add ${p.name} to the bill`}');
  });

  test('the + Add button still works without double-adding', () => {
    expect(source).toContain('e.stopPropagation();');
    expect(source).toContain('requestAddToCart(p, 1);');
  });
});
