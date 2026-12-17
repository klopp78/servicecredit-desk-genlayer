# Validation scope

- Official GenLayer Direct Mode (`genlayer-test` 0.30.0), pinned runner: **55 passed**.
- Client logic: **8 passed**, covering finality, units, canonical encoding, concurrent-create binding, wallet addresses, action preflight and saved-action recovery.
- `genvm-lint` 0.11.0 AST lint: **passed (3 checks)**.
- Full GenVM SDK semantic validation: **blocked**, not passed. Published linter SDK bundle reports missing archive `runners/py-genlayer/kz/ybg95x1gn21dw72m7hyg0maaap04n4nx55j9yt6fkdqxtz6bz0.tar`.
- Actual Studio full-consensus deployment: FINALIZED / FINISHED_WITH_RETURN. Exact normalized source equality independently checked with read-only `getContractCode`; see `source-proof.json`.
- Live website tested through Chrome galax. Checksum-preserving contract addressing is required by Studio's current read path; the frontend normalizes to EIP-55. Finalized claim history was read successfully through the real client. 390px mobile and desktop checked for horizontal overflow; project logo renders.
- Browser OKX connection returned a denied-signature response; no repeated connection request or wallet configuration change was made. The live demonstration uses fresh isolated operator test accounts through the **same supported GenLayer SDK**, not exported Studio/user keys. Windows user-encrypted keys are outside this repository. This is not a claim that an OKX-signed write flow was completed in this session.
- Controlled test receipt and payment status: see `live-proof.json`. An in-progress `step` or non-null `pending` is **not** a successful complete workflow. Only `step: paid` and `payment_verified: true` prove the harness observed the recipient's exact balance increase.
- Simulated transfer-host rollback in Direct Mode is separate from network finality and does not prove asynchronous external-delivery rollback.
