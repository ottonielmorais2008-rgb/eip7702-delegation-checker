export type ChainId = "ethereum" | "base" | "bsc";

export interface ChainInfo {
  id: ChainId;
  name: string;
  chainId: number;
  /** Public RPC that needs no API key and allows browser requests. */
  rpcUrl: string;
  explorerName: string;
  explorerUrl: string;
}

export const CHAINS: readonly ChainInfo[] = [
  {
    id: "ethereum",
    name: "Ethereum",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    explorerName: "Etherscan",
    explorerUrl: "https://etherscan.io",
  },
  {
    id: "base",
    name: "Base",
    chainId: 8453,
    rpcUrl: "https://base-rpc.publicnode.com",
    explorerName: "BaseScan",
    explorerUrl: "https://basescan.org",
  },
  {
    id: "bsc",
    name: "BNB Chain",
    chainId: 56,
    rpcUrl: "https://bsc-rpc.publicnode.com",
    explorerName: "BscScan",
    explorerUrl: "https://bscscan.com",
  },
];

export function chainById(id: string): ChainInfo | undefined {
  return CHAINS.find((c) => c.id === id);
}

export function explorerAddressUrl(chain: ChainInfo, address: string): string {
  return `${chain.explorerUrl}/address/${address}`;
}
