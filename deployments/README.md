# Deployment evidence

Submitted instance: **ServiceCredit v1.1**, Studionet chain **61999**.

- Contract: https://explorer-studio.genlayer.com/address/0xFb49eC9C8FCCEd588d662405209A137ca40670b3
- Deployment: `0xbd02f959aeb49c501ef15282100385fd9ab138574b6449a1e62c2980a5be8c27`, finalized successful execution.
- Agreement: `sla_7f705499b363135c5d39a0c2fb883c6279f725796f412f139dac49e1a6995326`.
- `source-proof.json`: independently retrieved deployed source matches the normalized repository source.
- `live-proof.json`: all eight finalized successful SDK transactions: fund, accept, claim, assess, challenge, resolve, settle and withdraw. `step: paid`, `payment_verified: true`. Contains exact hashes and protocol fees, not credentials.
- Payout: https://explorer-studio.genlayer.com/tx/0x0e1628ee293ca367b1fbd37021986df9500cadc2b17348f515e36873a415940f
- Fixed customer `0xa2ca0893eddfa2e9683248383d98b0701ca2cc7e` balance increased by exactly `1000000000000000` wei (**0.001 test GEN**); its credit then read as zero. A different sponsor paid fees, so the observed delta is not reduced by recipient transaction fees.
- `workflow-verification.json`: read-only independent transaction, sender, calldata, finality, snapshot and resulting state verification. Reproduce with `npm run verify:live`; no key is loaded and no write is sent.
- `validation.md`: honest test scope and limitations, including the denied browser-wallet connection and missing semantic-linter artifact.

The source fixture is fictional and both fresh role wallets are operator-owned. These are not production incidents, independent publishers, organic users or mainnet funds. Browser readback is verified; the signed live writes used the same supported SDK through the bounded local harness, not an OKX-signed browser session.

## Superseded attempt

The first v1.0 instance (`0x80eC5C5A6C555a601262497a4628090E7D7E227a`) exposed a real consensus failure: model-selected quote text differed across validators during a challenge. Its finalized transaction had undetermined outcome and is **not counted as successful**. See `attempt-1.json`. v1.1 removes free-form quote generation, retains complete snapshots and includes the objection in semantic evaluation.

Its separate test bond has now also been recovered after the real dispute deadline: `attempt-1-recovery.json` records successful finalized timeout settlement and sponsored withdrawal, an exact 0.001 test GEN recipient balance increase and zero remaining credit. This independently exercises the prior-review recovery path, but is not the submitted v1.1 workflow. `test-budget.json` verifies aggregate reserved fee budgets for both attempts and recovery remain below the 0.01 test GEN cap. No mainnet assets or user/Studio wallet keys were used.
