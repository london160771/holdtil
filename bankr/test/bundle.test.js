import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { build, OUT } from '../scripts/bundle.js';

// `bankr x402 deploy` uploads only index.ts (+ package.json deps), so the shipped file must be self-contained.
describe('shipped index.ts (what Bankr builds)', () => {
  const shipped = readFileSync(OUT, 'utf8');

  it('is up to date (run: npm run bankr:bundle)', async () => {
    expect(shipped).toBe(await build());
  });

  it('imports nothing but npm packages: no relative imports', () => {
    const from = [...shipped.matchAll(/^import .* from ["']([^"']+)["'];?$/gm)].map((m) => m[1]);
    expect(from.sort()).toEqual(['viem', 'viem/chains']);
    expect(shipped).not.toMatch(/from ["']\.{1,2}\//);
    expect(shipped).not.toMatch(/import\s*\(/);
  });

  it("avoids the things Bankr's deploy check rejects", () => {
    expect(shipped).not.toMatch(/\bctx\s*\./);
    expect(shipped).not.toMatch(/type:\s*["']macro["']/);
    expect(shipped).not.toMatch(/\bassert\s*\{/);
  });

  it('has a default handler and a handle() export', () => {
    expect(shipped).toMatch(/export \{ handler as default, handle \};/);
  });
});
