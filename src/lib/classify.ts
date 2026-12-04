/** EIP-7702 delegation designator: 0xef0100 followed by a 20-byte address (23 bytes in total). */
export const DELEGATION_PREFIX = "0xef0100";
const DELEGATION_HEX_LENGTH = DELEGATION_PREFIX.length + 40;

export type AccountKind = "eoa" | "delegated" | "contract" | "malformed";

export type Classification =
  | { kind: "eoa" }
  | { kind: "delegated"; delegate: string }
  | { kind: "contract"; codeBytes: number }
  | { kind: "malformed"; codeBytes: number };

/**
 * Classifies the result of `eth_getCode`.
 *
 * - empty code: a plain EOA (an account controlled by a key, nothing delegated)
 * - exactly `0xef0100` + 20 bytes: an EOA that has delegated to a contract (EIP-7702)
 * - other `0xef...` code: not valid contract code and not a valid delegation
 * - anything else: a regular contract
 */
export function classifyCode(code: string | null | undefined): Classification {
  const hex = normalizeHex(code);
  if (hex === "0x") return { kind: "eoa" };

  const lower = hex.toLowerCase();
  const codeBytes = (hex.length - 2) / 2;

  if (lower.startsWith(DELEGATION_PREFIX)) {
    if (lower.length === DELEGATION_HEX_LENGTH) {
      return { kind: "delegated", delegate: `0x${lower.slice(DELEGATION_PREFIX.length)}` };
    }
    return { kind: "malformed", codeBytes };
  }
  if (lower.startsWith("0xef")) return { kind: "malformed", codeBytes };
  return { kind: "contract", codeBytes };
}

function normalizeHex(code: string | null | undefined): string {
  if (code == null || code === "" || code === "0x") return "0x";
  if (!/^0x([0-9a-fA-F]{2})+$/.test(code)) {
    throw new TypeError("eth_getCode returned something that is not byte-aligned hex");
  }
  return code;
}
