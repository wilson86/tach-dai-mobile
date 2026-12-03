# Active-ledger storage and Undo — isolated review candidate

Unified 1.0.26 / Mobile 2.0.36, paired with unchanged Ngang 1.0.33 at
74e14ac707f08c781fd6399abd0675f1a06ff1b2. Not merged or deployed.

Two newly reproduced data-integrity gaps: a nested malformed Undo record could
throw after consuming history, and a released-baseline Cut writes an unscoped
snapshot that the successor could not use after an upgrade/rollback round trip.
The first negative fixture initially aliased its top-level groups with Undo
groups, so it did not exercise the intended path. The corrected deep-copy
fixture reproduces the actual handler TypeError; both RED logs are retained.

The candidate validates working rows/groups and Undo shape before any restore
mutation. Invalid or wrong-scope entries stay held and unconsumed, with saved
bytes retained. Only a legacy active-ledger snapshot whose explicit source
region/date, exact origin/input and raw original match the containing validated
ledger receives an in-memory scope binding. Raw/edit snapshots, mismatched
source or scope and malformed records are not promoted. No money or parser
rules change; no old storage is rewritten merely by opening it.

Self-review added a reproduced negative case: identical raw fields with changed
row text could be bound by the initial adapter. The final adapter also requires
the same ordered row IDs/text/group/source-line references and group definitions
as the parent ledger, with only alive/selection history varying. Four immutable
row/group mutations are refused; the valid lookalike remains restorable.

Three new source cases first passed; a fourth adds eight negative legacy
variants. Final output reports 4 PASS, but its monitor raced with the already
exited Node process while enumerating children, so final process exit/resource
receipt was not captured. Do not infer a monitored-run PASS from that output.
Earlier three-case monitored run exited 0 (0.828 s, 101326848 bytes peak).
No inherited 36/59/8 or native23/native6 suite was replayed.

After the immutable-row correction, five source cases passed on the changed
source, monitored exit0/0.250s/91533312bytes. The earlier 7 native active-ledger
cases passed on d3c3a2ec (8.719s/782741504bytes/exit0/no owned remainder).
Because the adapter changed after that run, the final native record must be read
separately from operator-evidence/active-ledger-native-final-receipt.json; no
unchanged native PASS is silently transferred to a changed application.

Native active-data/version qualification is a separate new task, not proven by
the source fixture or cache sentinels. Released baseline cross-scope behavior
does not become safe merely because exact same-source interoperation works.
Android, operator/human acceptance, live active-data rollback and exact-revision
release approval remain separate; RELEASE=HOLD. No production mutation.
