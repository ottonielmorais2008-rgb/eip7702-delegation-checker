import { useEffect, useState, type FormEvent } from "react";
import { Result } from "./Result";
import { RevokeGuide } from "./RevokeGuide";
import { CHAINS, chainById, type ChainId } from "./lib/chains";
import { CheckError, checkAddress, type CheckResult } from "./lib/check";
import { SWEEPER_REGISTRY } from "./lib/sweepers";

const SOURCE_URL = "https://github.com/ottonielmorais2008-rgb/eip7702-delegation-checker";

const EXAMPLES: ReadonlyArray<{ label: string; address: string; chain: ChainId }> = [
  { label: "Foundry/Hardhat test wallet #0", address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", chain: "ethereum" },
  { label: "USDC contract", address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", chain: "ethereum" },
  { label: "Burn address (no code)", address: "0x000000000000000000000000000000000000dEaD", chain: "ethereum" },
];

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; result: CheckResult };

function initialInputs(): { address: string; chain: ChainId } {
  const params = new URLSearchParams(window.location.search);
  const chain = chainById(params.get("chain") ?? "")?.id ?? "ethereum";
  return { address: params.get("address") ?? "", chain };
}

export function App() {
  const initial = initialInputs();
  const [address, setAddress] = useState(initial.address);
  const [chainId, setChainId] = useState<ChainId>(initial.chain);
  const [state, setState] = useState<State>({ status: "idle" });

  async function run(addr: string, id: ChainId) {
    const chain = chainById(id);
    if (!chain) return;
    setState({ status: "loading" });
    const url = new URL(window.location.href);
    url.searchParams.set("address", addr.trim());
    url.searchParams.set("chain", id);
    window.history.replaceState(null, "", url);
    try {
      setState({ status: "ready", result: await checkAddress(addr, chain) });
    } catch (e) {
      const message = e instanceof CheckError ? e.message : "Something went wrong. Try again.";
      setState({ status: "error", message });
    }
  }

  useEffect(() => {
    // A shared link such as ?address=0x…&chain=base checks straight away.
    if (initial.address.trim() !== "") void run(initial.address, initial.chain);
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void run(address, chainId);
  }

  function useExample(ex: (typeof EXAMPLES)[number]) {
    setAddress(ex.address);
    setChainId(ex.chain);
    void run(ex.address, ex.chain);
  }

  const loading = state.status === "loading";

  return (
    <main className="page">
      <header className="hero">
        <p className="eyebrow">Read-only · no wallet · no keys</p>
        <h1>EIP-7702 Delegation Checker</h1>
        <p className="lede">
          Paste an address and see whether it is a plain account, an account that has handed its code to a contract
          (EIP-7702), or a regular contract. It only reads the account's code from a public RPC.
        </p>
      </header>

      <form className="panel form" onSubmit={onSubmit}>
        <label htmlFor="address">EVM address</label>
        <input
          id="address"
          name="address"
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          placeholder="0x…"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />

        <fieldset className="chains">
          <legend>Chain</legend>
          {CHAINS.map((c) => (
            <label key={c.id} className={chainId === c.id ? "chip chip-on" : "chip"}>
              <input
                type="radio"
                name="chain"
                value={c.id}
                checked={chainId === c.id}
                onChange={() => setChainId(c.id)}
              />
              {c.name}
            </label>
          ))}
        </fieldset>

        <div className="actions">
          <button type="submit" className="primary" disabled={loading || address.trim() === ""}>
            {loading ? "Checking…" : "Check address"}
          </button>
          <span className="muted small">Try:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.label} type="button" className="link" onClick={() => useExample(ex)} disabled={loading}>
              {ex.label}
            </button>
          ))}
        </div>
      </form>

      {state.status === "error" && (
        <div className="banner banner-alert" role="alert">
          {state.message}
        </div>
      )}
      {state.status === "ready" && <Result result={state.result} />}

      <RevokeGuide />

      <section className="panel">
        <h2>Why this matters</h2>
        <p>
          Since EIP-7702, a plain address can point its code at a contract. Tools that only ask “does this address have
          code?” then call these wallets contracts, even though a key still owns them. This app tells the three cases
          apart by looking at the code itself: empty is an EOA, exactly 23 bytes starting with <code>0xef0100</code> is
          a delegation, and anything else is a contract.
        </p>
        <p className="muted small">
          What people on X say:{" "}
          <a href="https://x.com/0xKaiSec/status/2127995942603288863" target="_blank" rel="noreferrer">@0xKaiSec</a>,{" "}
          <a href="https://x.com/userescind/status/2127427163150274993" target="_blank" rel="noreferrer">@userescind</a>,{" "}
          <a href="https://x.com/RialtoVenice/status/2127746788677284134" target="_blank" rel="noreferrer">@RialtoVenice</a>.
        </p>
      </section>

      <footer className="muted small">
        <p>
          Sweeper list: <a href={SWEEPER_REGISTRY.source} target="_blank" rel="noreferrer">{SWEEPER_REGISTRY.attribution}</a>{" "}
          ({SWEEPER_REGISTRY.license}), snapshot {SWEEPER_REGISTRY.snapshot}. Not financial advice. Data comes from public
          RPC nodes. <a href={SOURCE_URL} target="_blank" rel="noreferrer">Source code</a>.
        </p>
      </footer>
    </main>
  );
}
