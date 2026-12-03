# KTS P0 — explicit Đá Vòng Clear and shared raw source

Review-only followup to afdb587f; Unified1.0.25 / Mobile2.0.35, paired with Ngang1.0.33. No merge/deploy/publication authorization.

The source regression uses the shipping shell Clear handler and shared-input component: after Clear the local fields were blank but shared session and sibling raw copies remained populated. This still deferred the automatic transition even after the scoped Undo fix. Unseen operator/device state remains unverified.

An explicit Đá Vòng Clear now notifies the shared authority. Only sibling copies exactly matching the old shared raw text can be cleared, and only after a matching-engine V2 child positively returns `sharedRawClearSafe=true`. The new read-only child predicate refuses active results, records, ledger, Undo, debounce and clipboard activity. Unknown/older child capability, another source or a serialized exact-output ledger is preserved. No Run/parser/clear-storage call is made by this synchronization.

New offline component regression covers raw copies, exact ledger, unknown/busy/wrong-engine child, distinct source, and the actual child capability's negative cases. Six impacted local suites passed. Earlier scoped DaVong Undo evidence remains scoped to unchanged relevant code. Browser attempt exceeded the declared512MiB LIGHT tree-RSS cap before assertions; all owned processes were torn down. No memory-cap increase, browser recipe retry, native acceptance or Android PASS is claimed. Paired browser/cache/rollback acceptance still required before release review. Parent36/59/8 evidence is historical parent-only.

Generated business engine and station calendar must stay byte-identical to the original bases. No monetary/Telegram/backend/Desktop behavior change or runtime qualification claimed. HARDWARE_HOLD remains for heavy/GPU/model work; only bounded ordinary LIGHT development was performed. CI NOT_RUN; RELEASE HOLD; COST_USD0.

Followup source regression found that even redundant raw republication could overwrite a restored sibling exact-output ledger. Normal publication now preserves serialized mode-local ledgers in other modes, including malformed/unknown ledger-prefixed content. The origin operator may still explicitly edit its own source; ordinary raw-only sharing remains. This is a UI data-isolation guard, not a parser or ledger reconstruction change. New five-case component regression plus original mode-local sharing regression passed; browser/Android acceptance remains pending.
