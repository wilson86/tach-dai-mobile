# Unified 1.0.22 candidate

Authority: [KTS Issue 6 checkpoint 7342074198](https://github.com/wilson86/KTS/issues/6#issuecomment-7342074198).

Base Mobile: `57edc4243ea5b421466604612d906ebb308e72d5`.
Companion Ngang base: `34b917f3b56d8aefcb23854051ea2b0856f1f70a`.
Code-bearing Router/Desktop reference: `release/kts-desktop-live-layout-20261004-final@fc730fdd84b5ab0f06829d74ec12be9823dd9f13`.

The opt-in shared checkbox has no default cutover hours. Operators enter three ordered daily start times (Nam < Trung < Bac); the period before Nam uses Bac from the cyclic schedule. All dates and boundaries use fixed UTC+7 without network or host timezone dependence. Manual region selection disables automatic selection. Historical dates pause automatic selection.

Automatic changes require explicit idle capabilities from all three modes and no saved source/ledger. Input, results, internal records, active ledger, Undo history, clipboard operations, missing capabilities, unavailable frames and inaccessible storage defer the change. Launch, one-second timer, visibility, focus and pageshow recheck current time. No automatic Run, parser, Cut, Undo, customer send or ledger mutation is introduced. Failed setting application rolls back scope controls and disables auto selection.

Mobile 2.0.33 and Ngang 1.0.31 supply read-only state capabilities. Ngang 1.0.31 also confines service-worker cleanup to its own cache namespace: the earlier worker deleted sibling caches. All generated engines/calendars are unchanged. Ngang and Mobile retain their intentional allocation differences. Older Ngang safely holds automatic selection until its separately reviewed companion is admitted.

## Local qualification

Run Node tests from each repository root. The browser harness requires installed Chromium and a sibling Ngang checkout (or `NGANG_ROOT`); it starts a bounded localhost server, uses a fresh synthetic profile, then closes its own browser/server. It tests actual service-worker offline reload and a Los Angeles host timezone. It is desktop Chromium with mobile viewport emulation, not physical Android acceptance.

```powershell
node --test tests/auto-region.test.cjs
node tests/auto-region-browser.cjs
node tests/regression-tests.js
node tests/source-output-cut-conservation.js
node tests/source-copy-cut-actions.js
node tests/source-pane-after-result-cut.js
node tests/davong-source-line-cut-provenance.js
node tests/unified-ledger-mode-local-cross-frame.js
node tests/unified-offline-engine-cache.js
node tests/release-review-asset-consistency.js
```

The legacy source-action fixtures failed identically on clean base SHAs: obsolete source-pane checkbox assumptions and a missing lexical render fixture. Updated fixtures exercise native RESULT Cut, readonly source references and native mode-specific allocation counts; parser/oracle expectations are unchanged. Original failing logs and baseline reproductions remain in the local evidence packet.

## Cross-surface matrix

| Surface | Candidate scope and evidence |
| --- | --- |
| Mobile standalone run/validateBatch | Idle reader, embedded-only GMT+7 delegation and clipboard accounting; existing parser, source, Cut/Undo regression suites |
| Ngang standalone | Same idle capability; own-cache cleanup; native allocation/source/money regression suites |
| Unified iframe and Da Vong | Changed checkbox/controller/idle reader; deterministic boundaries, actual three-tab browser, persisted Cut ledger, rollback, foreground and offline tests |
| PWA/cache/version/adapters | Coherent Unified 1.0.22, Mobile 2.0.33, Ngang 1.0.31; actual simultaneous workers, offline navigation and static asset gates |
| Generated engine/calendar | UNMODIFIED_BY_DESIGN; base-to-candidate Git blob identity, engine contract `046935677f9d88468b71246410444c27435c72e1415aeb359c799452584c36eb` |
| Router/bridge/Desktop/backend/reports | UNMODIFIED_BY_DESIGN; separate reference checkout unchanged, no transport/runtime mutation. Fresh runtime/real-money parity NOT_RUN; no business-rule change claimed |
| Physical Android | NOT_RUN; requires separately approved deployment, installed-version/cache verification and manual smoke |
| Real monetary oracle / human release | NOT_RUN; synthetic regression evidence does not constitute financial or human approval |

## Release and rollback

Eligible status is at most `READY_FOR_HUMAN_RELEASE_REVIEW`. No merge, deploy, publish, live cache update or production access is authorized by this packet. Review both companion commits together. A later separately approved rollout must admit Ngang's idle capability/cache fix and the Mobile/Unified package, verify exact deployed bytes, then execute physical Android smoke and human acceptance. Keep auto off until configured. An unavailable/old companion remains a visible HOLD.

Rollback inputs are the two immutable base commits above; preserve local source and exported base/candidate archives. Roll back code through separately authorized deployment, never by clearing localStorage, sessionStorage, ledgers or browser data. No storage schema migrations occur. Older Ngang workers must not be reactivated alongside other same-origin applications without retaining the cache-namespace correction.

`COST_USD=0; PRODUCTION_MUTATION=NO; E_ACCESS=NO; F_ACCESS=NO; MERGE=NO; DEPLOY=NO`.
