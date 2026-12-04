import { describe, expect, it, vi } from "vitest";
import { CHAINS, chainById, explorerAddressUrl } from "../src/lib/chains";
import { CheckError, checkAddress, parseAddress, type CodeReader } from "../src/lib/check";
import type { KnownSweeper } from "../src/lib/sweepers";

const ETH = CHAINS[0];
const WALLET = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const DELEGATE = "0x8a67b5020ee254ef48e3b6a04927f39baf7e408a";
const DELEGATION = `0xef0100${DELEGATE.slice(2)}`;

function reader(codes: Record<string, string | undefined>): CodeReader & { getCode: ReturnType<typeof vi.fn> } {
  return {
    getCode: vi.fn(async ({ address }: { address: string }) => codes[address.toLowerCase()]),
  };
}

describe("parseAddress", () => {
  it("accepts lower-case, upper-case and valid checksummed addresses", () => {
    expect(parseAddress(WALLET)).toBe(WALLET);
    expect(parseAddress(WALLET.toLowerCase())).toBe(WALLET);
    expect(parseAddress(`0x${WALLET.slice(2).toUpperCase()}`)).toBe(WALLET);
  });

  it("trims whitespace", () => {
    expect(parseAddress(`  ${WALLET}\n`)).toBe(WALLET);
  });

  it("rejects bad length, missing prefix and non-hex characters", () => {
    for (const bad of ["", "0x1234", WALLET.slice(2), `${WALLET}00`, `0x${"g".repeat(40)}`, "vitalik.eth"]) {
      expect(() => parseAddress(bad)).toThrow(CheckError);
    }
  });

  it("rejects a mixed-case address with a wrong checksum", () => {
    const wrong = WALLET.replace("f39F", "F39f");
    expect(() => parseAddress(wrong)).toThrow(/checksum/);
  });
});

describe("checkAddress", () => {
  it("reports an EOA for empty code and never asks about a delegate", async () => {
    const r = reader({ [WALLET.toLowerCase()]: undefined });
    const result = await checkAddress(WALLET, ETH, r);
    expect(result.classification).toEqual({ kind: "eoa" });
    expect(result.delegateHasCode).toBeUndefined();
    expect(r.getCode).toHaveBeenCalledTimes(1);
  });

  it("reports a regular contract", async () => {
    const r = reader({ [WALLET.toLowerCase()]: "0x6080604052" });
    const result = await checkAddress(WALLET, ETH, r);
    expect(result.classification).toEqual({ kind: "contract", codeBytes: 5 });
  });

  it("reports a delegated EOA and looks at the delegate's code", async () => {
    const r = reader({ [WALLET.toLowerCase()]: DELEGATION, [DELEGATE]: "0x6080" });
    const result = await checkAddress(WALLET, ETH, r);
    expect(result.classification).toEqual({ kind: "delegated", delegate: DELEGATE });
    expect(result.delegateHasCode).toBe(true);
    expect(result.knownSweeper).toBeUndefined();
  });

  it("notes when the delegate holds no code on that chain", async () => {
    const r = reader({ [WALLET.toLowerCase()]: DELEGATION, [DELEGATE]: "0x" });
    const result = await checkAddress(WALLET, ETH, r);
    expect(result.delegateHasCode).toBe(false);
  });

  it("flags a delegate that is on the sweeper list", async () => {
    const list: KnownSweeper[] = [
      { address: DELEGATE, chain: "ethereum", label: "Test sweeper", evidence: "checked-live", verified: null },
    ];
    const r = reader({ [WALLET.toLowerCase()]: DELEGATION, [DELEGATE]: "0x6080" });
    const result = await checkAddress(WALLET, ETH, r, list);
    expect(result.knownSweeper?.label).toBe("Test sweeper");
  });

  it("still answers when only the delegate lookup fails", async () => {
    const getCode = vi
      .fn()
      .mockResolvedValueOnce(DELEGATION)
      .mockRejectedValueOnce(new Error("boom"));
    const result = await checkAddress(WALLET, ETH, { getCode });
    expect(result.classification.kind).toBe("delegated");
    expect(result.delegateHasCode).toBeUndefined();
  });

  it("turns an RPC failure into a network CheckError", async () => {
    const getCode = vi.fn().mockRejectedValue(new Error("fetch failed"));
    await expect(checkAddress(WALLET, ETH, { getCode })).rejects.toMatchObject({ kind: "network" });
  });

  it("turns a garbage RPC answer into a network CheckError", async () => {
    const getCode = vi.fn().mockResolvedValue("0xabc");
    await expect(checkAddress(WALLET, ETH, { getCode })).rejects.toMatchObject({ kind: "network" });
  });

  it("rejects an invalid address before any request is made", async () => {
    const r = reader({});
    await expect(checkAddress("nope", ETH, r)).rejects.toMatchObject({ kind: "invalid-address" });
    expect(r.getCode).not.toHaveBeenCalled();
  });
});

describe("chains", () => {
  it("offers Ethereum, Base and BNB Chain with keyless HTTPS RPCs", () => {
    expect(CHAINS.map((c) => c.id)).toEqual(["ethereum", "base", "bsc"]);
    for (const c of CHAINS) {
      expect(c.rpcUrl).toMatch(/^https:\/\//);
      expect(c.rpcUrl).not.toMatch(/key|token|apikey/i);
    }
  });

  it("looks chains up by id and builds explorer links", () => {
    expect(chainById("base")?.chainId).toBe(8453);
    expect(chainById("nope")).toBeUndefined();
    expect(explorerAddressUrl(CHAINS[1], WALLET)).toBe(`https://basescan.org/address/${WALLET}`);
  });
});
