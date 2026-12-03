# Independent AI review — FAIL / RELEASE NO_GO

2026-12-03 ICT. Continuation of [KTS Issue 6 checkpoint 7374125080](https://github.com/wilson86/KTS/issues/6#issuecomment-7374125080).
This review supersedes the earlier overall readiness and broad Undo claims in
the qualification receipt. Original executed test outcomes remain unchanged.

Frozen source:

| Output | Candidate SHA | Version | Rollback base |
|---|---|---|---|
| Mobile / Unified / Đá Vòng | `b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524` | 2.0.34 / 1.0.23 | `14a41425d49512cd3a7c2fb6466332ca05f16315` |
| Ngang | `6dfca7e6d6adcb8d0c7582a9d80fb8198591222a` | 1.0.32 | `ed26dd46b320f3bff958bdaaa0f4ba602f6ce6d5` |

Review performed read-only by a separate AI reviewer, task
`/root/issue6_independent_review`, and corroborated by the implementation agent.
This is independent AI source review, not human approval or device acceptance.
No candidate edits and no rerun of the 36 local suites, 59 browser assertions or
8 cache/rollback assertions. Identity verification only checks saved hashes,
clean trees and ZIP integrity; it is not newly executed functional QA.

## P1: Đá Vòng Clear still blocks automatic region changes

At the frozen Mobile SHA, [app/index.html line 255](https://github.com/wilson86/tach-dai-mobile/blob/b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524/app/index.html#L255)
calls `KTS_DV_UI.beforeClear()`. This is the `snapshot` function exposed at
[unified-core.js line 701](https://github.com/wilson86/tach-dai-mobile/blob/b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524/app/unified-core.js#L701).
Snapshot unconditionally pushes Undo at lines 312–316, including an empty
snapshot. Clear at lines 693–694 clears source/rows but leaves Undo. The V2 idle
provider at lines 702–703 requires `!undoStack.length`. Therefore even pressing
Xóa on blank Đá Vòng yields non-idle and the shared controller at app/index.html
line 315 HOLDs automatic switching. This is a deterministic source call-chain
finding; no new browser reproduction was run during this review.

## P1: Đá Vòng Undo lacks a current region/date guard

[unified-core.js lines 323–335](https://github.com/wilson86/tach-dai-mobile/blob/b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524/app/unified-core.js#L323)
pop and restore source/rows without checking current selectors against the
snapshot's `sourceRegion` and `sourceDate`. Source scenario: generate in MN/date A,
Xóa, disable auto, manually select MB/date B, then Hoàn tác. Restoration can show
MN/A rows under MB/B selectors. Mobile index.html lines 1802–1809 and Ngang
index.html lines 1781–1788 perform rejection before consuming the snapshot;
Đá Vòng has no equivalent guard. Treat this as a data-integrity release blocker.

## Findings on preserved evidence

- The 59 browser assertions remain PASS for executed cases. Scoped Clear/Undo
  loops cover only `tachFrame` and `ngangFrame` at
  [auto-region-browser.cjs line 99](https://github.com/wilson86/tach-dai-mobile/blob/b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524/tests/auto-region-browser.cjs#L99).
  They do not prove Đá Vòng scoped Undo acceptance.
- The 8 cache assertions rehearse warm upgrade, version/capability identity,
  storage sentinels and offline rollback. They do not exercise active wager
  ledger or Undo through the round trip. See the sentinel fixture at
  [issue6-cache-upgrade-browser.cjs line 49](https://github.com/wilson86/tach-dai-mobile/blob/b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524/tests/issue6-cache-upgrade-browser.cjs#L49).
  Full active-data rollback acceptance remains NOT_RUN.
- The old statement "Undo remains in-memory; reload closes history" applies to
  Mobile/Ngang history, not all modes. Đá Vòng serializes Undo in active ledgers
  at unified-core.js lines 300–304 and restores it at lines 585–589.
- Source review confirms coherent candidate headers, script URLs, metadata,
  cache keys and V2 declarations. Mixed V1/V2 capabilities fail closed.
- Recorded source hashes match both frozen clean trees. Engine/calendar Git
  blobs remain identical to the respective exact bases. Four archived ZIPs
  retain recorded SHA256 and pass CRC integrity checks.
- Mobile/Ngang automatic idle still gates live input/results, records, working
  ledger, debounce and clipboard. Explicit Clear detaches only scoped history;
  mismatched-scope Undo retains the snapshot. This conclusion is limited to
  these two modes and is not full cross-surface acceptance.

## Disposition

`INDEPENDENT_REVIEW=FAIL`; `RELEASE=NO_GO`; `ANDROID=NOT_RUN`;
`ACTIVE_DATA_ROLLBACK_ACCEPTANCE=NOT_RUN`; `COST_USD=0`.
The two source candidates remain frozen and published only for review.
No PR is opened: existing PR workflows would repeat suites explicitly excluded
by the owner's instruction. Review branches have no matching push deployment
or QA trigger. Evidence lives on a separate documentation branch; its commit
must never be substituted for a candidate source SHA.

No merge, deployment, production mutation or Telegram task. Future correction
must use a successor candidate under an updated scope, with targeted Đá Vòng
Clear/Undo regression coverage and active-data rollback qualification. Current
candidates must not be approved merely because earlier counts were green.
