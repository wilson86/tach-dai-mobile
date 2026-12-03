# Issue 6 checkpoint 7374125080 — local release candidate

Base: `14a41425d49512cd3a7c2fb6466332ca05f16315`. Paired Ngang base:
`ed26dd46b320f3bff958bdaaa0f4ba602f6ce6d5`.
Versions: Mobile 2.0.34, Unified / Da Vong 1.0.23, paired Ngang 1.0.32.

The previous timer already ran every second. An explicit Clear retained unscoped
Undo history, so the child idle gate stayed false indefinitely until reload.
The exact release fixture reproduces this path; it does not identify the unseen
operator device's complete state.

Each snapshot now carries its original region and concrete date. Only an explicit
Clear with fully validated snapshot scopes detaches historical Undo from the idle
gate. Undo never consumes or restores a snapshot under a different region/date.
Its status explains how to disable auto, return to the original scope and recover.
Active input/results, ledger, debounce, clipboard, unknown capability and unknown
snapshot scope still HOLD. Manual input editing cancels detached-history status.
Undo remains in-memory as before; closing/reloading does not persist this history.
No automatic processing, sends or restoration of historical data is introduced.

Standalone date helpers now use fixed UTC+7, matching the offline shell clock.
All three idle providers and the shell require V2; mixed cached V1/V2 fails closed.
Headers, script URLs, metadata, cache keys and offline fallbacks advance together.
Engine, calendar, allocation, parser, settlement and Telegram remain untouched.

Qualification: 36 local suites PASS across both repositories; 59 isolated Windows
Chromium assertions PASS; 8 warm-cache upgrade/rollback assertions PASS. These
include all approved boundaries, timer without F5 after Clear, foreground,
historical dates, lock/unlock, exact partial-Cut Clear/Undo, active restored ledger,
offline reload, mixed capabilities and standalone host-timezone independence.
Ngang synthetic money boundary matrix: 792/792 PASS, not an independent cash oracle.
Two old readable-ledger tests failed on baseline because they assumed retired
upper result rows and identical Ngang allocation count. The tests now inspect the
current protected original-source pane and preserve distinct allocation counts.
All failed attempts remain in the workspace output logs.

Release: READY_FOR_HUMAN_RELEASE_REVIEW only. No push, PR, merge or deployment.
CI and physical Android acceptance NOT_RUN. Runtime Router/Desktop/backend parity
NOT_RUN; those consumers are unchanged by design, not asserted runtime PASS.
COST_USD=0. No production browser profile, source/ledger storage or live service
was touched. Existing writer branches and other review lanes were not modified.

Rollback: exact base Git ZIPs and hashes are retained in the workspace outputs.
Synthetic browser rehearsal upgrades all three old caches, retains storage,
then restores all three old versions/capabilities and verifies offline reload.
Any later release requires a new exact-head check and separate approval. Deploy
the paired Ngang companion before Mobile/Unified, verify every published byte,
version and cache, then obtain physical Android acceptance. Stop on mismatch.
Rollback must restore the paired approved source without clearing browser data;
never use F5 or cache clearing as a substitute for draining active work.
