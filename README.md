# ServiceCredit Desk for GenLayer

A Studionet application for a funded, bilateral service-level agreement. A provider reserves a fixed compensation bond, a named customer accepts immutable SLA terms, and GenLayer reviews complete, content-bound incident reports before settlement. This is a working testnet prototype, not production insurance, a security audit, or certified monitoring.

## Links

- App: https://klopp78.github.io/servicecredit-desk-genlayer/
- Full Intelligent Contract: [contracts/service_credit.py](contracts/service_credit.py)
- Deployment, source matching and finalized transaction proof: [deployments](deployments)
- Public behavioral CI: https://github.com/klopp78/servicecredit-desk-genlayer/actions

## Actual protected workflow

1. Provider connects an OKX or browser wallet on Studionet (chain 61999). Create an agreement for a **different** customer, fund a positive fixed bond (at most 1 test GEN), and specify service, exact SLA definition, coverage interval, outage threshold, 1–3 exact incident JSON URLs and challenge window (60–86,400 seconds). Deposit must exactly match its canonical wei argument.
2. Customer reads the complete terms, source trust model and timeout policy, then accepts the exact terms hash. Historical coverage is allowed up to seven days; this supports explicitly agreed retrospective credits, not an assertion of pre-incident coverage.
3. Customer files one named incident with a SHA-256 content commitment for **every agreed URL**. No third party can file or occupy the challenge path.
4. Anyone can sponsor assessment. Leader and validators each retrieve the complete source bytes, reject non-200/oversized/inaccessible/changed content, validate report schema, service/incident/time/duration, and independently interpret the narrative under the SLA with GenLayer. The validator compares the entire canonical result, including source bytes, status, hashes, quotes, duration, verdict and terms/bundle commitments. The LLM never chooses a monetary amount.
5. Either named party may challenge once during the agreed window. Resolution runs through the same explicit nondeterministic consensus block with all original and counterevidence references. Immutable earlier rounds remain visible.
6. After the challenge window or a resolved challenge, anyone may settle. The **entire fixed bond** becomes customer credit only for a qualifying outage. No-compensation or initially inconclusive reviews refund the provider. No arbitrary executor or externally asserted payment can consume an approval.
7. Anyone may sponsor `withdraw_credit(recipient)`, but it pays only that credit owner; the caller cannot redirect the recipient. The frontend reserves external-message fees, waits for successful consensus finality, reads back credit, and separately checks the recipient balance. For a self-paid withdrawal, the app does not claim an exact balance delta because fees affect that delta.

### Bounded recovery

Unaccepted offer: provider refund after accept deadline. Accepted but unclaimed agreement: provider refund after coverage ends plus 24 hours. Unreviewed claim: provider refund after one hour. Stalled challenge: settle using the **prior valid review** after one hour, so a losing party cannot erase an earned credit simply by stalling. An inconclusive challenge likewise retains the prior review. A resolved conclusive review may settle immediately. Each agreement settles exactly once. Credits aggregate by recipient, never by global latest agreement.

## Source trust and input format

Sources are **bilaterally approved reporting endpoints**. Their hostname is parsed with Python's standard URL parser; credentials, ports, query/fragment components, ambiguous authorities, numeric IP destinations, encoded paths and local hostnames are rejected. This is not registrable-domain independence, authenticated issuer identity, DNS pinning, an SSRF-complete production fetch proxy, or cryptographic proof that a website's assertions are true. Parties must trust the agreed publishers. SHA-256 binds the full bytes observed, not real-world truth. No page is truncated and accepted as complete. Sources must return UTF-8 JSON of 30–16,000 bytes, with exactly:

```json
{"service":"Example API","incident_id":"incident-001","started_at":1797372000,"ended_at":1797372900,"unavailable_seconds":900,"report":"The API was unavailable; all requests failed for the stated interval."}
```

Both timestamps are integer Unix seconds and must lie within the agreement coverage. The positive interval bounds the nonnegative unavailability count. Boolean/floating-point durations are rejected. A qualifying decision requires every report to be valid and every independently interpreted outcome to agree. Disagreement, malformed model output, unsupported exact quotes or prompt-injection text without factual support cannot establish a qualifying outage. LLM interpretation remains fallible; approved sources and human-readable immutable terms are part of the trust model.

In v1.1 the model returns only a fixed relation category. The exported quote is generated deterministically from the entire report (maximum 1,000 UTF-8 bytes), rather than asking different models to select identical free-form excerpts. Identical source commitments in an original claim and its challenge are evaluated once per round; the complete original and challenge reference lists and objection remain bound in the bundle. The objection is included in the semantic review, and narrative/structured duration contradictions must be treated as inconclusive. This corrects an observed v1.0 challenge-resolution disagreement, preserved in `deployments/attempt-1.json` rather than mislabeled as success.

The public `fixtures/demo-incident.json` is a **controlled fictional outage**, served from this repository. Both role wallets belong to the project operator. It proves test workflow execution, not independent monitoring, customers, production availability or organic usage.

## Frontend and finality

The browser uses `genlayer-js` 2.0.0, not ordinary ethers ABI calls. It verifies wallet network and contract version, estimates fees, shows value and wei before signing, waits for FINALIZED + accepted lifecycle + FINISHED_WITH_RETURN, then reads exact finalized state. Creation derives a provider/contract/nonce-specific ID before sending and checks every submitted term on readback, even with concurrent creates. A saved pending transaction is shown after reload for inspection, not automatically resent. Discovery uses bounded pagination.

An unresolved saved action blocks new signatures. The Verify saved transaction control checks terminal state, contract and sender binding, reloads the agreement, and distinguishes a successful execution from a terminal failure before releasing the saved action. The frontend also checks role, agreement state and deadline before requesting a signature. Contract checks remain authoritative.

## Reproduce

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run dev
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements-test.txt
GENVM_VERSION=v0.6.0-rc19 python -m pytest tests -q
```

The official Direct Mode tests execute the submitted Python class, not a separate JavaScript model. They mock web/LLM host services and explicitly test captured validator functions, hostile callers, complete commitments, schema failures, zero/wrong-unit bonds, replay, all timeout states and credit isolation. Transfer-host tests are labeled as simulations; they do not prove network delivery or chain-layer atomicity. Live deployment evidence must separately prove actual recipient balance changes. Python compilation is not full GenVM semantic linting.

Current local validation: **55 official Direct Mode tests, 8 client tests, 3 GenVM AST lint checks**. Full semantic lint is blocked by a missing pinned runner in the linter's published SDK bundle; it is not reported as passed. See [validation scope](deployments/validation.md). The live harness uses fresh, isolated test accounts through the supported SDK; no Studio or user wallet private key was exported. Browser OKX connection was denied, so no OKX-signed write is claimed for this session.

## Deployment procedure

Use a **new file/instance** in https://studio.genlayer.com/ with the pinned v0.4 runner. Keep normal full consensus enabled. Do not upgrade an unrelated deployed contract. Publish the exact full source and record source matching in deployment proof. Never use mainnet funds. The app is pinned to Studionet and accepts only up to 1 test GEN per agreement. No private keys or API keys belong in this repository.

## Limits

One incident and fixed all-or-nothing compensation per agreement; no recurring billing, partial payout tiers or independent oracle authentication. Monetary conservation is in test GEN only. Website availability can change after claim; snapshots retain assessment-time bytes. External transfers are emitted on finalization; application-level execution alone is not proof of an external payment, and runtime/chain-layer delivery failures require separate inspection. No production-safe automatic recovery from an externally accepted-but-undelivered message is claimed.
