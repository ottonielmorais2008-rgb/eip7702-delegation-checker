export function RevokeGuide() {
  return (
    <section className="panel">
      <h2>How to revoke a delegation</h2>
      <ol className="steps">
        <li>
          A delegation stays on the account until it is replaced. It does not expire, and a new one replaces the old one.
        </li>
        <li>
          To remove it, the account's owner signs a new EIP-7702 authorization that points to the{" "}
          <strong>zero address</strong> (<code>0x0000000000000000000000000000000000000000</code>) and sends it in a
          type-4 transaction. The account's code is then cleared and it is a plain EOA again.
        </li>
        <li>
          You need a wallet or tool that supports EIP-7702 authorizations. This site never asks for a wallet or a key
          and cannot sign or send anything.
        </li>
        <li>
          A delegation can be set for one chain or for all chains at once, so check each chain with the selector above.
        </li>
        <li>
          If you did not choose the delegation, assume the private key is compromised. Revoking is not enough: anyone
          holding the key can delegate again. Move what is left to a new wallet with a fresh key.
        </li>
      </ol>
    </section>
  );
}
