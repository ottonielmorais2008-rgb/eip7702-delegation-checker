import { explorerAddressUrl } from "./lib/chains";
import type { CheckResult } from "./lib/check";
import { SWEEPER_REGISTRY } from "./lib/sweepers";

function short(address: string): string {
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}

export function Result({ result }: { result: CheckResult }) {
  const { classification: c, chain, address } = result;

  return (
    <section className="panel" aria-live="polite">
      <p className="muted small">
        {chain.name} · <code>{short(address)}</code> ·{" "}
        <a href={explorerAddressUrl(chain, address)} target="_blank" rel="noreferrer">
          {chain.explorerName}
        </a>
      </p>

      {c.kind === "eoa" && (
        <>
          <h2><span className="badge badge-ok">EOA</span> Plain account, no code</h2>
          <p>
            This address has no code on {chain.name}. It is an ordinary account controlled by a private key, and it has
            not delegated to any contract. It can also be an address nobody has used yet.
          </p>
        </>
      )}

      {c.kind === "contract" && (
        <>
          <h2><span className="badge badge-info">Contract</span> Regular smart contract</h2>
          <p>
            This address holds {c.codeBytes.toLocaleString("en-US")} bytes of contract code. It is a deployed smart
            contract, not a wallet that delegated to one.
          </p>
        </>
      )}

      {c.kind === "malformed" && (
        <>
          <h2><span className="badge badge-warn">Unusual</span> Code starts with 0xef</h2>
          <p>
            The code ({c.codeBytes.toLocaleString("en-US")} bytes) starts with <code>0xef</code> but is not a valid
            EIP-7702 delegation, which is exactly 23 bytes: <code>0xef0100</code> plus a 20-byte address. Treat it as
            unknown and look at it on the explorer.
          </p>
        </>
      )}

      {c.kind === "delegated" && (
        <>
          <h2><span className="badge badge-warn">Delegated EOA</span> A wallet that runs a contract's code</h2>
          <p>
            This is still an account owned by a key, but its code is a pointer (<code>0xef0100</code> + 20 bytes) to
            another contract. Every call to this address runs that contract's code. It is <strong>not</strong> a
            regular contract.
          </p>

          <dl className="facts">
            <div>
              <dt>Delegate (20 bytes)</dt>
              <dd>
                <code className="break">{c.delegate}</code>
                <br />
                <a href={explorerAddressUrl(chain, c.delegate)} target="_blank" rel="noreferrer">
                  View on {chain.explorerName}
                </a>
              </dd>
            </div>
            <div>
              <dt>Delegate has code here?</dt>
              <dd>
                {result.delegateHasCode === undefined && "Could not check"}
                {result.delegateHasCode === true && "Yes"}
                {result.delegateHasCode === false && "No. The delegate is empty on this chain."}
              </dd>
            </div>
          </dl>

          {result.knownSweeper ? (
            <div className="banner banner-alert" role="alert">
              <strong>Known sweeper.</strong> This delegate is on the public SweepCheck list as “{result.knownSweeper.label}
              ” (evidence: {result.knownSweeper.evidence}
              {result.knownSweeper.verified ? `, verified ${result.knownSweeper.verified}` : ""}). Sweepers forward
              anything sent to the account to an attacker. Do not send funds here, and revoke the delegation if the
              account is yours.
            </div>
          ) : (
            <div className="banner banner-warn">
              <strong>Not on the sweeper list.</strong> That is not proof it is safe. The list ({SWEEPER_REGISTRY.delegates.length}{" "}
              entries for these chains, snapshot {SWEEPER_REGISTRY.snapshot}) only covers sweepers someone already found. Open
              the delegate on the explorer, check whether its code is verified, and ask yourself whether you chose it.
            </div>
          )}
        </>
      )}
    </section>
  );
}
