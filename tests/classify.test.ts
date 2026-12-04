import { describe, expect, it } from "vitest";
import { DELEGATION_PREFIX, classifyCode } from "../src/lib/classify";

const DELEGATE = "8a67b5020ee254ef48e3b6a04927f39baf7e408a";

describe("classifyCode", () => {
  it("treats empty code as a plain EOA", () => {
    expect(classifyCode("0x")).toEqual({ kind: "eoa" });
    expect(classifyCode("")).toEqual({ kind: "eoa" });
    expect(classifyCode(undefined)).toEqual({ kind: "eoa" });
    expect(classifyCode(null)).toEqual({ kind: "eoa" });
  });

  it("reads the 20-byte delegate from a valid 23-byte designator", () => {
    expect(classifyCode(`${DELEGATION_PREFIX}${DELEGATE}`)).toEqual({
      kind: "delegated",
      delegate: `0x${DELEGATE}`,
    });
  });

  it("is case-insensitive and returns the delegate in lower case", () => {
    expect(classifyCode(`0xEF0100${DELEGATE.toUpperCase()}`)).toEqual({
      kind: "delegated",
      delegate: `0x${DELEGATE}`,
    });
  });

  it("does not call a delegated wallet a contract (the labelling bug)", () => {
    expect(classifyCode(`0xef0100${DELEGATE}`).kind).not.toBe("contract");
  });

  it("classifies ordinary bytecode as a contract and reports its size", () => {
    expect(classifyCode("0x6080604052")).toEqual({ kind: "contract", codeBytes: 5 });
  });

  it("does not mistake code that merely contains the prefix for a delegation", () => {
    expect(classifyCode(`0x60ef0100${DELEGATE}`).kind).toBe("contract");
  });

  it("flags a too-short designator as malformed", () => {
    expect(classifyCode("0xef0100aabb")).toEqual({ kind: "malformed", codeBytes: 5 });
  });

  it("flags a too-long designator as malformed", () => {
    expect(classifyCode(`0xef0100${DELEGATE}00`).kind).toBe("malformed");
  });

  it("flags other code starting with 0xef as malformed", () => {
    expect(classifyCode("0xef0200aabbcc")).toEqual({ kind: "malformed", codeBytes: 6 });
    expect(classifyCode("0xef")).toEqual({ kind: "malformed", codeBytes: 1 });
  });

  it("accepts a delegation to the zero address as delegated", () => {
    expect(classifyCode(`0xef0100${"00".repeat(20)}`)).toEqual({
      kind: "delegated",
      delegate: `0x${"00".repeat(20)}`,
    });
  });

  it("rejects values that are not byte-aligned hex", () => {
    expect(() => classifyCode("0xabc")).toThrow(TypeError);
    expect(() => classifyCode("not hex")).toThrow(TypeError);
    expect(() => classifyCode("0xzz")).toThrow(TypeError);
  });
});
