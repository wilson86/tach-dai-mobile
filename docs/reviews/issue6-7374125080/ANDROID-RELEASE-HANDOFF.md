# Android acceptance and release handoff — HOLD

All items below are a prepared operator plan, not performed actions. Current
candidate review is NO_GO due to the two Đá Vòng P1 findings in
[INDEPENDENT-REVIEW.md](INDEPENDENT-REVIEW.md). No request to deploy these SHAs.

## Gate order

1. Keep frozen source references: Mobile `b00ba59bb7a78f4dfcfd313fd3ff7e425c32f524`,
   Ngang `6dfca7e6d6adcb8d0c7582a9d80fb8198591222a`. Review evidence is separate.
2. Resolve Đá Vòng Clear/Undo blockers in a separately authorized successor.
   Qualify new targeted fixtures; prior 36/59/8 results retain their original
   source identity and must not be transferred automatically to modified code.
3. Independently review the successor, including real active-ledger and Undo
   upgrade/rollback cases. Record exact SHA, test/source/environment identity.
4. Obtain separate exact-SHA human release approval and rollback readiness.
5. Only an authorized operator may publish the paired Ngang companion first,
   verify served files/version/cache, then Mobile/Unified. A mismatch stops the
   release. No branch push or evidence upload constitutes publication approval.
6. After that separately approved deployment, perform physical Android smoke
   on the real installed PWA and record device/browser/installed version.
   Rollback on a defect requires a controlled operator decision and preserved
   state; never force reload an active session to make a gate appear green.

## Physical Android checklist

Use synthetic tickets only. Record actual device model, Android version,
browser/PWA version, origin, timestamp/timezone, candidate SHA and operator.
Do not clear browser storage, uninstall PWA, change device clock or replace the
user profile as a shortcut. Browser emulation and screenshots alone do not PASS
the on-device gate. Source/ledger exports must remain local to the operator;
do not publish customer material to GitHub.

| Case | Expected acceptance | Current status |
|---|---|---|
| Installed identity | Header, metadata, served bytes and all three SW/cache versions match approved successor SHAs | NOT_RUN |
| Three modes | Tách Đài, Ngang, Đá Vòng share region/date without automatic processing | NOT_RUN |
| Toggle | Checked locks all region selectors, unchecked unlocks; choice survives reopen | NOT_RUN |
| Fixed Vietnam schedule | MN before 16:30, MT from 16:30, MB from 17:30; midnight advances date in GMT+7 | NOT_RUN |
| Foreground/background | Catch up safely after resume, without F5 | NOT_RUN |
| Data HOLD | Input, output, partial ledger, clipboard/debounce and unknown child preserve current scope | NOT_RUN |
| Clear then boundary, all modes | Explicit Xóa permits safe transition, preserving recoverable scoped Undo | BLOCKED_BY_P1_DAVONG_CLEAR |
| Cross-scope Undo, all modes | Reject without consuming snapshot; original scope recovers exact input/output/ledger | BLOCKED_BY_P1_DAVONG_UNDO |
| Historical date | Manual historical date stays fixed; auto never silently advances it | NOT_RUN |
| Offline reopen | Loaded PWA/children operate offline; active persisted ledger retains exact original scope and rows | NOT_RUN |
| Active-data rollback | Approved base recovery retains actual synthetic ledgers, source, remaining rows and scope; Undo durability stated per mode | NOT_RUN |

Observe real boundary time on the device or use a separately approved private
fixture with an explicitly identified synthetic clock. Desktop fixtures already
PASS are inherited evidence, not a replacement for on-device behavior.

## Rollback references and limits

Mobile base `14a41425d49512cd3a7c2fb6466332ca05f16315` restores Mobile 2.0.33 /
Unified 1.0.22. Ngang base `ed26dd46b320f3bff958bdaaa0f4ba602f6ce6d5` restores 1.0.31.
Both original bases retain scoped namespace cleanup; do not substitute earlier
Ngang versions which may clear sibling caches. Exact original/candidate ZIP hashes
are in IDENTITY-VERIFICATION.json; archives remain local. Git objects preserve
source recovery. This does not prove any current deployment platform rollback
state or live active-data rollback acceptance.

The 8 inherited checks prove synthetic sentinel/version/offline round-trip only.
Do not claim they preserve in-memory Mobile/Ngang Undo through reload. Đá Vòng
Undo can be serialized inside an active ledger; its restoration must obey scope.
Never clear localStorage/sessionStorage/IndexedDB to complete update or rollback.

`RELEASE=NO_GO`; `ANDROID_PHYSICAL=NOT_RUN`; `HUMAN_ACCEPTANCE=NOT_RUN`;
`MERGE=NO`; `DEPLOY=NO`; `TELEGRAM_WORK=NONE`; `COST_USD=0`.
