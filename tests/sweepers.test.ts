import { describe, expect, it } from "vitest";
import { SWEEPER_REGISTRY, findKnownSweeper, type KnownSweeper } from "../src/lib/sweepers";

const list: KnownSweeper[] = [
  { address: "0x7c802f062c67058d0dd40b041204b960e8bde26a", chain: "base", label: "Test sweeper", evidence: "checked-live", verified: "2026-11-03" },
];

describe("findKnownSweeper", () => {
  it("matches an address regardless of letter case", () => {
    expect(findKnownSweeper("0x7C802F062C67058D0DD40B041204B960E8BDE26A", list)?.label).toBe("Test sweeper");
  });

  it("returns undefined for an address that is not listed", () => {
    expect(findKnownSweeper("0x0000000000000000000000000000000000000001", list)).toBeUndefined();
  });
});

describe("bundled sweeper registry", () => {
  it("carries attribution, a licence and a snapshot date", () => {
    expect(SWEEPER_REGISTRY.license).toBe("CC-BY-4.0");
    expect(SWEEPER_REGISTRY.attribution).toContain("SweepCheck");
    expect(SWEEPER_REGISTRY.snapshot).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("only holds well-formed addresses on the chains this app checks", () => {
    expect(SWEEPER_REGISTRY.delegates.length).toBeGreaterThan(0);
    for (const s of SWEEPER_REGISTRY.delegates) {
      expect(s.address).toMatch(/^0x[0-9a-f]{40}$/);
      expect(["ethereum", "base", "bsc"]).toContain(s.chain);
    }
  });

  it("has no duplicate addresses", () => {
    const addresses = SWEEPER_REGISTRY.delegates.map((s) => s.address);
    expect(new Set(addresses).size).toBe(addresses.length);
  });
});
