# EIP-7702 Delegation Checker

**Live demo:** https://eip7702-delegation-checker.vercel.app
[![CI](https://github.com/ottonielmorais2008-rgb/eip7702-delegation-checker/actions/workflows/ci.yml/badge.svg)](https://github.com/ottonielmorais2008-rgb/eip7702-delegation-checker/actions/workflows/ci.yml)

![The EIP-7702 Delegation Checker showing a delegated EOA with its delegate address](docs/screenshot.png)

A read-only web app that answers one question about an EVM address: is it a plain account, an account that has delegated to a contract with EIP-7702, or a regular smart contract? Paste an address, pick Ethereum, Base or BNB Chain, and it reads the account's code from a public RPC.

There are no API keys, no wallet connection, and nothing is ever signed or sent.

## Why

EIP-7702 lets a plain account (an EOA) point its code at a contract. The account is still owned by a key, but every call to it now runs that contract's code. People on X describe two problems this creates:

- **Delegations can be abused.** [@0xKaiSec](https://x.com/0xKaiSec/status/2127995942603288863) writes that "Wintermute found 80%+ of early delegations pointed to one sweeper that auto-drains leaked wallets", and warns to never sign a delegation you never asked for. [@userescind](https://x.com/userescind/status/2127427163150274993) says the test wallets that ship with Foundry and Hardhat are delegated to sweeper contracts, so anything sent to them leaves in the same block.
- **Delegated wallets get mislabelled.** [@RialtoVenice](https://x.com/RialtoVenice/status/2127746788677284134) spotted contracts "by reading an address's code", found two top holders with 23 bytes of code starting `0xef0100`, and had them labelled "contract" until a fix made them read "wallet".

This app does the same code check, and tells the three cases apart instead of lumping them together. The figures above are quoted from those posts, not measured here.

## Features

- **Three-way classification** from a single `eth_getCode` call:
  - empty code: **EOA**, a plain key-controlled account
  - exactly 23 bytes, `0xef0100` followed by 20 bytes: **delegated EOA**
  - any other code: **regular contract**
  - other code starting with `0xef`: flagged as **unusual**, because it is not a valid delegation
- **The delegate address** (the 20 bytes) with a link to the block explorer, plus whether the delegate holds code on that chain.
- **Known sweeper warning** when the delegate is on a real public list, the [SweepCheck sweeper registry](https://github.com/cantstop113/sweepcheck) (CC BY 4.0, snapshot 2026-11-28, six Base and BNB Chain entries). If the delegate is not on the list the app says that is not proof of safety, because the list only covers sweepers someone has already found.
- **How to revoke a delegation**, in plain English: sign a new EIP-7702 authorization that points to the zero address and send it in a type-4 transaction, plus a note that a compromised key can simply delegate again.
- Address validation with EIP-55 checksum checking, shareable links (`?address=0x…&chain=base`), and honest error states when the RPC fails.

## How it works

1. `parseAddress` validates the input and rejects mixed-case addresses whose checksum does not match.
2. [viem](https://viem.sh) calls `eth_getCode` on a keyless public RPC (publicnode.com for Ethereum, Base and BNB Chain). The browser talks to the RPC directly, so there is no backend.
3. `classifyCode` is a pure function that returns `eoa`, `delegated` (with the delegate), `contract` or `malformed`.
4. For a delegated account the app reads the delegate's code too and looks the delegate up in the sweeper list.

## Tech

- React 19, TypeScript, Vite, viem
- Vitest unit tests with a mocked RPC reader: classification edge cases (empty code, valid and malformed designators, upper-case hex, a prefix hidden inside normal bytecode, the zero-address delegate), address validation, the sweeper lookup, and the RPC failure paths
- GitHub Actions: lint, typecheck, test and build on every push and pull request

```
src/lib/classify.ts   Pure logic: EOA / delegated EOA / contract / malformed
src/lib/check.ts      Address validation, RPC read, delegate and sweeper lookup
src/lib/chains.ts     Chains, public RPC URLs and explorer links
src/lib/sweepers.ts   Lookup in the bundled sweeper list
src/data/sweepers.json  Snapshot of the SweepCheck registry (CC BY 4.0)
src/Result.tsx        Result card for each case
src/RevokeGuide.tsx   Plain-English revoke steps
tests/                Vitest tests
```

## Limits

- It shows the current state only. It cannot tell you who signed a delegation or when.
- A delegate that is not on the sweeper list may still be malicious. Open it on the explorer and decide whether you chose it.
- A delegation can exist on one chain and not on another, so check each chain.
- It depends on the public RPC being reachable. If it is not, the app says so.
- This is an educational tool, not a security audit, and not financial advice.

## Running it yourself

Requires Node.js 20.9+.

```bash
npm install
npm test
npm run dev
```

## Credits and license

The sweeper list is a snapshot of [SweepCheck](https://github.com/cantstop113/sweepcheck)'s `registry/sweepers.json` by Manda Mora, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only entries marked as sweepers on Ethereum, Base and BNB Chain are kept.

The code is under the [MIT license](LICENSE).
