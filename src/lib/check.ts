import { createPublicClient, getAddress, http, isAddress } from "viem";
import type { ChainInfo } from "./chains";
import { classifyCode, type Classification } from "./classify";
import { findKnownSweeper, type KnownSweeper } from "./sweepers";

export class CheckError extends Error {
  readonly kind: "invalid-address" | "network";
  constructor(kind: CheckError["kind"], message: string) {
    super(message);
    this.name = "CheckError";
    this.kind = kind;
  }
}

/** The one RPC method this app uses. */
export interface CodeReader {
  getCode(args: { address: `0x${string}` }): Promise<string | undefined>;
}

export interface CheckResult {
  address: string;
  chain: ChainInfo;
  classification: Classification;
  /** Only set for delegated accounts: does the delegate address hold code on this chain? */
  delegateHasCode?: boolean;
  /** Only set when the delegate is on the sweeper list. */
  knownSweeper?: KnownSweeper;
}

export function parseAddress(input: string): `0x${string}` {
  const trimmed = input.trim();
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    throw new CheckError("invalid-address", "Enter a 42-character address that starts with 0x.");
  }
  // Mixed-case input must match its EIP-55 checksum; all-lower or all-upper is accepted as is.
  const mixed = /[a-f]/.test(trimmed.slice(2)) && /[A-F]/.test(trimmed.slice(2));
  if (mixed && !isAddress(trimmed, { strict: true })) {
    throw new CheckError("invalid-address", "The capital letters do not match the address checksum. Check for a typo.");
  }
  return getAddress(trimmed);
}

export function readerFor(chain: ChainInfo): CodeReader {
  return createPublicClient({
    transport: http(chain.rpcUrl, { timeout: 10_000, retryCount: 1 }),
  });
}

export async function checkAddress(
  input: string,
  chain: ChainInfo,
  reader: CodeReader = readerFor(chain),
  sweepers?: readonly KnownSweeper[],
): Promise<CheckResult> {
  const address = parseAddress(input);

  let code: string | undefined;
  try {
    code = await reader.getCode({ address });
  } catch {
    throw new CheckError("network", `Could not read ${chain.name} through its public RPC. Try again in a moment.`);
  }

  let classification: Classification;
  try {
    classification = classifyCode(code);
  } catch {
    throw new CheckError("network", `${chain.name} RPC returned an unexpected answer. Try again in a moment.`);
  }
  const result: CheckResult = { address, chain, classification };
  if (classification.kind !== "delegated") return result;

  const delegate = getAddress(classification.delegate);
  result.knownSweeper = sweepers
    ? findKnownSweeper(delegate, sweepers)
    : findKnownSweeper(delegate);
  try {
    const delegateCode = await reader.getCode({ address: delegate });
    result.delegateHasCode = classifyCode(delegateCode).kind !== "eoa";
  } catch {
    // The delegate lookup is a bonus detail. The main answer is already known.
  }
  return result;
}
