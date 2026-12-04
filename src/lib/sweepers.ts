import registry from "../data/sweepers.json";

export interface KnownSweeper {
  address: string;
  chain: string;
  label: string;
  evidence: string;
  verified: string | null;
}

export interface SweeperRegistry {
  source: string;
  license: string;
  attribution: string;
  snapshot: string;
  delegates: readonly KnownSweeper[];
}

export const SWEEPER_REGISTRY: SweeperRegistry = registry;

/** Case-insensitive lookup of a delegate address in a sweeper list. */
export function findKnownSweeper(
  address: string,
  list: readonly KnownSweeper[] = SWEEPER_REGISTRY.delegates,
): KnownSweeper | undefined {
  const needle = address.toLowerCase();
  return list.find((s) => s.address.toLowerCase() === needle);
}
