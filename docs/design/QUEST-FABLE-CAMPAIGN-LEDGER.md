# Quest! campaign ledger

Durable state for the Nov 2026 audit-and-implementation campaign. One current status per item.
Updated at every phase boundary. Historical notes are labelled as history.

## Current continuation (Nov 20, 2026) — card E5 accessibility

Card E5 on `cursor/e5-a11y`: 48pt targets, Pressable labels/roles, sticker alts, 130% text caps,
reduce-motion on tab/badge press, colour+icon/count signals (zone, chips, queue, XP banner).
Findings in `docs/design/A11Y-PASS-2026-11.md`. Status: locally tested. SQL not executed.

- Documentation reconciliation updated README, PRODUCT, ROADMAP, ARCHITECTURE, launch runbook,
  migration index, specs 01–07/index, UI overhaul plan, seed note and this ledger.
- SEC-01 remains open: broad profiles SELECT exposes `push_token` to authenticated clients.
- Migration clean-install ordering remains unresolved; timestamped baseline sorts after numbered
  follow-ups. No hosted database or function was accessed in this continuation.
- The Nov 10 runbook reports hosted migrations through 038 plus the timestamped baseline. This
  is a repository-recorded claim, not independently verified here. Push sender/webhook deployment
  and live merchant counter use also remain unverified.
- Next: use [CLAUDE-NEXT-IMPLEMENTATION-PROMPT.md](CLAUDE-NEXT-IMPLEMENTATION-PROMPT.md) to
  resolve SEC-01 and migration bootstrap documentation, then implement the Spec 06 Sunday recap.

### Continuation — November 11, 2026, implementation session

That prompt was run. Supersedes the "Next" line above and F-004, F-005 and Phase 3 below.

- SEC-01 / F-004: migration `039` plus mobile changes are in the checkout. **Applied to production
  by the owner Nov 11, 2026** (`db push --remote --include-all`). The "Verifying 039" queries are
  not yet recorded as run, so the fix is applied but unverified.
- DB-01 / F-005: clean-install procedure written in `supabase/migrations/README.md`. **Not
  executed** (no CLI, no `psql`, Docker not running).
- Phase 3, Spec 06 §2: migration `040`, recap screen, share card, Rankings entry. **040 applied to
  production Nov 11, 2026; not device-tested.** No Sunday push.
- Local checks: 50 geofence + redemption, 159 logic, 9 quest-window, 24 recap, 8 profile-privacy,
  both `tsc`. No hosted service was accessed.
- Nothing was committed by that session unless the git log says otherwise.
- Next concrete action: owner runs the remaining runbook Step 0a items (the 039 checks; 039 and
  040 are applied),
  then device-tests the recap. After that: outbox draining (F-007), then Spec 06 §3.

### Continuation — November 17, 2026, audit and build plan

Supersedes the "Next concrete action" lines above. A read-only re-audit of code, specs and docs
produced [NEXT-BUILD-PLAN-2026-11.md](NEXT-BUILD-PLAN-2026-11.md). Owner decisions: pilot launch
first; chains stay deferred (35 live quests); the plan carries an owner-only launch checklist.

- New findings: `send-push-outbox` never checks `res.ok` and has no row claiming (extends F-007);
  four moderation read actions and `/api/places/search` skip `requireAdmin`; empty admin
  allowlist allows all outside production; `proof_submitted` fires before insert and failed
  inserts orphan place photos; `badge_unlocked` is never fired.
- Phase 0 (this session): doc contradictions on 039/040 status, tap targets and sprites reconciled;
  CI widened.
- Phase 1 (1a–1f) is merged into this branch and locally tested. New migrations are 041
  (push draining, recap push) and 042 (proof-photo owner policies). Neither has been applied
  or executed, the function is not deployed, and nothing has been device-tested.
- Next concrete action: owner checklist in plan Phase 2. That means applying 041 and 042,
  setting the Vault values for the drain cron, deploying both push functions with their
  webhooks, and running the "Verifying 039/041/042" queries. Code work continues in parallel from
  [NEXT-BUILD-PLAN-2026-11-19.md](NEXT-BUILD-PLAN-2026-11-19.md): Lane A (Phase 3 offline queue,
  mobile only) and Lane B (Phase 4a XP events: migration 043 + admin), then 4b, then Phase 5 duo.
- Nov 19: Lanes A and B are merged into this branch and locally tested (all mobile and geofence
  tests, both `tsc`, admin `next build`). Migrations 041, 042 and 043 are written but not applied; apply them in
  that order. Nothing in Phases 3–4a is device-tested. Next code: Phase 4b (card C), then Phase 5.

### Continuation — November 20, 2026, ultra plan

Supersedes the "Next code" line above. A read-only check of the repo produced
[ULTRA-PLAN-2026-11-20.md](ULTRA-PLAN-2026-11-20.md) and the Cursor task cards in
[CURSOR-HANDOFF-2026-11-20.md](CURSOR-HANDOFF-2026-11-20.md). The project rule
`.cursor/rules/quest-hard-rules.mdc` is always on.

- **U-01 (P0):** PR #16 (stickers) adds `041_stickers.sql`, which collides with
  `041_push_outbox_draining.sql`. Stickers are renumbered to **044** and duo quests to **045**.
- PR #16 conflicts with the current base and overlaps card C's files. It is ported as card S, with
  sprite removal (old E6) folded in, before card C. Old E3 is folded into C.
- The local branch is 8 commits ahead of `origin`, so PR #15's green CI is for a stale head. 10
  admin files are uncommitted (in-flight polish). Card H commits them and pushes.
- `expo-updates` is missing and Android requests an unused `RECORD_AUDIO` permission. Card R fixes
  both before the first TestFlight build.
- Next: card H, then S and R in parallel, then C and E4. The owner track (O1–O12 in the ultra
  plan) runs alongside: verify 039, then apply 041 → 042 → 043. No code was changed in this
  session; only docs and the Cursor rule were written.

### Continuation — November 20, 2026, card H

- Card H landed the in-flight admin polish on `cursor/cutouts-this-week-quests` at `5364735`
  (Victoria dates, removal confirms, aria-live loading). Completions and moderation still show
  `xp_awarded`. Local checks and CI on that head are green. No SQL was written or executed.
- Wave 1 is free: S (stickers / 044) and R (release readiness) can start on their own branches.
- Owner track unchanged: verify 039, apply 041 → 042 → 043; merge PR #15 when ready (O6).

### Continuation — November 20, 2026, big build plan

[CURSOR-BIG-BUILD-2026-11-20.md](CURSOR-BIG-BUILD-2026-11-20.md) turns the remaining cards into one
Cursor run on the integration branch `cursor/big-build`. The run order is R, Q, S, V, C, E4, P, F,
E1, E2, E5, then D on its own branch, held. It adds four cards:

- Q: a Deno check of the edge functions in CI;
- V: the per-migration verify SQL files and an owner run sheet;
- P: the admin `/pilot` dashboard;
- F: in-app feedback through Sentry.

No new migrations beyond 044 and 045. Progress is logged in `docs/design/BIG-BUILD-LOG.md`, which
the run creates. The Cursor rule now allows merging card branches into `cursor/big-build` only.

### Continuation — November 20, 2026, build 2 plan

Build 1 had merged R through E2 into `cursor/big-build` (log: [BIG-BUILD-LOG.md](BIG-BUILD-LOG.md)).
E5 was in progress in the working tree and D had not started. The owner run sheet has nothing
ticked, so **041–044 have never been executed anywhere**.

### Continuation — November 20, 2026, big build finished

- `cursor/big-build` tip `f215015` (plus Finish docs): cards R, Q, S, V, C, E4, P, F, E1, E2, E5
  are merged and **locally tested**. Raw tokens **0**. Migration **044** is in checkout, **not applied**.
- Card D (duo, migration **045**) is on `cursor/d-duo` tip `66ac0b3`, **PR open, held** — not merged
  into big-build. SQL for 045 was not executed.
- Owner track still: verify 039; apply 041 → 042 → 043 → 044; then TestFlight #1 from the
  big-build PR after review. No hosted services were touched by this run.

[CURSOR-BUILD-2-2026-11-20.md](CURSOR-BUILD-2-2026-11-20.md) plans "prove the backend". It starts
after build 1 finishes and has six cards:

- M1: a throwaway local Supabase stack in GitHub Actions, using the DB-01 clean-install order and
  running the verify files;
- M2: pgTAP tests for 038–044;
- M3: generated database types with a CI drift check;
- M4: Deno tests for the edge functions;
- Z: an independent security review;

### Continuation — November 20, 2026, build 2 / card M1

- Integration branch `cursor/build-2` cut from `cursor/big-build` @ `e3c8f42` (PR #15 still open to
  `main`, so base is big-build, not main). Log: [BUILD-2-LOG.md](BUILD-2-LOG.md).
- Card M1 adds `scripts/db-local/*` and `.github/workflows/db-local.yml`. Clean-install order is
  the executed CI recipe. **F-005 / DB-01 resolved for local stacks** once that workflow is green;
  041–044 remain **not applied** on production. No hosted SQL was run. Docker was not running on
  the agent machine — CI is the evidence.
- M5: the same proof for 045, on the duo line.

Owner recommendation: hold applying 041–044 to production until M2 is green, so any bug is fixed
in place. O1, O7 and O8 can go ahead. The Cursor rule now allows in-place fixes to 041–045 only
while unapplied, and SQL only on the CI local stack.

### Continuation — November 25, 2026, build 3 plan

- Build 2 status: M1–M4 merged on `cursor/build-2` with green CI ([BUILD-2-LOG.md](BUILD-2-LOG.md)).
  Z and M5 are not started, and the build-2 PR is not open. `main` is still at `7f76a69`.
- New plan: [BUILD-3-PLAN-2026-11-25.md](BUILD-3-PLAN-2026-11-25.md). It runs in four waves:
  - Wave 0 closes build 2, and M5 gains a duo dark-launch guard.
  - Wave 1 is the launch pack: doc truth sweep, App Review pack, one device checklist, map tab
    audit, admin preview.
  - Wave 2 is the R1 retention features: flash quests, save for later, streak freeze, photo
    pre-screen.
  - Wave 3 is the data-gated work: chains at 35 live quests, leagues at WAU > 100, the quest-log
    map, TanStack Query, universal links, Android, search and leaderboard scopes.
- Roles: Claude Code coordinates and runs the SQL-heavy cards through the feature pipeline in
  worktrees. Cursor builds the UI cards. Reviews run as a Workflow or a fresh chat.
- Migration numbers reserved: 046 for Z forward fixes, 047 flash, 048 saved quests, 049 streak
  freeze, 050 photo pre-screen, 051 chains, 052 leagues, 053 leaderboard scopes. 054 feed captions
  and reactions (city feed).
- The hard-rules file is not updated yet. The coordinator points it at build 3 when Wave 1
  starts, because Z and M5 still run under the build-2 rules.
- Next concrete action: Wave 0. Run Z and M5 under the build-2 doc, then open the build-2 PR.
  The owner answers DB3-1 to DB3-8 in plan §10.

### Continuation — November 25, 2026, Wave 0/1 progress and owner decisions

- Card Z review is published: [SECURITY-REVIEW-2026-11.md](SECURITY-REVIEW-2026-11.md), 32
  findings. The P0s and P1s are C-1 (selfies), A-1 (proof-photo listing), C-2 (deep-link session
  swap) and C-3 (shared push token). D-1, account deletion through direct `storage.objects`
  deletes, is a P0 candidate that a pgTAP test will settle.
- **Owner decisions, Nov 25, 2026:**
  - DZ-1: selfies are owner only for R1.
  - DZ-2: migration 046 is approved for storage and token hardening. It is applied before 045,
    as a one-time order exception.
  - DZ-3: the owner will confirm "Confirm email" is on and pre-create the allowlisted admin
    accounts. Not yet confirmed done.
- Wave 1 doc cards are done and pushed, not merged: K1 `claude/b3-k1-docs`, K2
  `claude/b3-k2-review`, K3 `claude/b3-k3-devices`.
- K2's App Review blockers became card K6 (build-3 plan §12).
- Owner checks from K2:
  - the starter quest is on production with no zone (the read-only query is in K2's report);
  - the dev demo account doesn't exist on production;
  - deletion has been tried on production before App Review.
- Cursor is running M5 on `cursor/m5-duo-proof`, then K4, K5 and the Z fixes on
  `cursor/z-security`.
- Next concrete action: Cursor finishes the Z fixes and M5. Then the coordinator merges them,
  opens the build-2 PR (B2), and cuts `cursor/build-3`.

### Continuation — December 1, 2026, production migrations 041–054

- **Owner-confirmed remote state, Dec 1, 2026.** The owner ran
  `npx supabase db push --remote --include-all` against production (`xuviwarpgvxzpouqesrv`).
  It applied, in one push: `041_push_outbox_draining`, `042_proof_photo_owner_policies`,
  `043_xp_events`, `044_stickers`, `046_storage_and_token_hardening`,
  `054_feed_captions_reactions`. **045 (duo) is still not applied.** This supersedes the
  "041–044 not applied" lines above. Production now has 002–044, 046 and 054 (plus the
  baseline `20260619010246`).
- The runsheet planned these one at a time with a dry run and a check each. The checks have
  **not** been recorded as run on production. Still to do, from
  [OWNER-RUNSHEET.md](OWNER-RUNSHEET.md):
  - Verify: paste `supabase/verify/041.sql`, `042.sql`, `043.sql`, `044.sql` and `046.sql` into
    the SQL Editor, and run the two 054 checks in O9c (caption SELECT grant returns 2 rows;
    `to_regclass('public.completion_reactions')` is not null). Paste the results here.
  - O2: the two Vault secrets (`push_outbox_function_url`, `push_outbox_webhook_secret`) and
    `pg_net` enabled.
  - O4: push secrets, deploy `send-push-outbox` and `send-social-push`, the database webhooks,
    and the drain test.
  - O5: the admin deploy that includes `/xp-events`.
- 054 went live before the City feed PR (#25) merged. That order is safe: the shipped app does
  not read captions or reactions, and the new build also works without 054 (it drops the
  caption and fails the three new reactions with a message).
- When 045 ships (O13), `db push --remote --include-all` is needed again because 045 sorts
  before 046; its dry run must list only `045_duo_quests.sql`.
- Code state: PRs #22 (This week), #23 (Quests explore), #24 (quest page) and #25 (City feed)
  are stacked and open, not merged. CI's `scripts/db-local/apply.sh` now applies through 054.
- Next concrete action: owner runs the verify checks above and pastes the results here; then
  O2, O4 and O5.

The sections below preserve the Nov 10 campaign record and may contain facts that were true
only for that session; use the continuation above and linked current docs for present status.

## 1. Baseline (recorded Nov 10, 2026, 15:12 PT)

| Fact | Value |
|---|---|
| Branch | `cursor/cutouts-this-week-quests`, tracking `origin/cursor/cutouts-this-week-quests` |
| HEAD | `6d6c458` feat: implement starter quest feature and update roadmap |
| vs `main` | 13 commits ahead, 0 behind. `main` == `origin/main` at `7f76a69` |
| Dirty tree at start | **Not clean.** Modified: `apps/mobile/app/(auth)/{forgot-password,reset-password,sign-in,sign-up}.tsx`, `apps/mobile/app/(tabs)/feed.tsx`, `apps/mobile/app/(tabs)/leaderboard.tsx`. Untracked: `apps/mobile/components/auth/AuthKit.tsx`, `docs/design/CLAUDE-FABLE-MASTER-ORCHESTRATION-PROMPT.md`. File mtimes advanced between two consecutive `git` calls (15:07 → 15:10), so **another editor is active on this checkout**. These files are excluded from campaign edits; they are preserved, not reviewed as campaign work. |
| Auxiliary worktrees | `.claude/worktrees/redesign-demo` (`claude/redesign-demo`, 28 behind / 0 ahead), `sleepy-fermat-6a44f5` (45 behind / 0 ahead), `whats-next-e00154` (42 behind / 1 ahead: `bac8b0f`, screenshots + small sign-in/feed tweaks). All historical; HEAD is the most advanced source. |
| Agent instructions | No `CLAUDE.md`, `AGENTS.md`, or `CLAUDE.local.md`. `.claude/settings.json` allows planner/coder/tester/reviewer tasks, git, npm test; denies `rm -r*`. `.agents/rules/claude-mem-context.md` is an empty memory stub. `.agents/skills/*` are design-taste skills (not project policy). |

### Orchestration capability (verified)

"Fable" is the coordinator model (Claude Fable 5.1). The installed orchestration mechanism is the
Claude Code **Workflow** tool (ultracode enabled) plus the **Agent** tool. Confirmed controls:
model identifiers `sonnet`, `opus`, `haiku`, `fable`; effort `low`–`max`; `isolation: 'worktree'`;
per-workflow concurrency cap min(16, CPUs−2). There is **no `/fable` command**; none was invented.
Routing used: Sonnet for read-only scouts and builders, Opus for independent review/verification,
Fable for synthesis, security judgments and acceptance.

### Command matrix (read from scripts, then run)

| Check | Command | Baseline result (Nov 10) |
|---|---|---|
| Geofence tests | `node packages/geofence/src/__tests__/geofence.test.js` | 50 passed, 0 failed |
| Redemption tests | `node packages/geofence/src/__tests__/redemption.test.js` | passed |
| Mobile logic tests | `node apps/mobile/__tests__/logic.test.js` | 159 passed, 0 failed |
| Quest window tests | `node apps/mobile/__tests__/questWindow.test.js` | 9 passed |
| Mobile typecheck | `cd apps/mobile && npx tsc --noEmit` | exit 0 |
| Admin typecheck | `cd apps/admin && npx tsc --noEmit` | exit 0 |
| Token lint (informational) | `cd apps/mobile && node scripts/check-tokens.js` | 218 raw tokens in 28 files |
| CI (`.github/workflows/ci.yml`) | geofence tests, logic tests, tsc mobile, tsc admin, `npm audit --omit=dev --audit-level=critical` | runs on push/PR to `main` only. **CI does not run** `redemption.test.js` or `questWindow.test.js`. |

Not run (external/credentialed): EAS builds, `supabase db push`, edge function deploy, Vercel deploy,
any Supabase MCP call (read or write). Remote migration state is **unknown** to this campaign.

## 1b. Resume (Nov 10, 2026, after the credit stop)

| Fact | Value |
|---|---|
| Orchestration | Claude Code Workflow `wf_d4216b6f-7de` died when the Claude credit balance hit zero. Scouts that returned: mobile design/a11y (partial) and SQL 001–017. Spec matrices, design matrices, verifiers and the critic did not return. **This checkout is now Cursor, not Claude Fable.** There is no Fable tool here. Work continues in this session directly. Cursor subagents are not Fable. |
| HEAD now | `18b57e2` feat: enhance quest detail loading state and add skeleton UI. Includes the previously dirty auth screens, AuthKit, feed, leaderboard, and this ledger. |
| Dirty again | Another editor is active. Do not touch `apps/mobile/app/settings.tsx`, `components/Avatar.tsx`, `components/EmptyState.tsx`, `components/ErrorBoundary.tsx`, `components/FollowButton.tsx`, `components/ui/Screen.tsx`. `tsc --noEmit` currently fails only because `EmptyState` no longer accepts `icon` while six callers still pass it. That failure is the in-flight edit, not this campaign. |
| Remote state | Nov 10, 2026: production Quest (`xuviwarpgvxzpouqesrv`) has 002–038 and `20260619010246`. History row `20261109032058` was reverted, then 032 applied under version `032`. Column grants on `completions` confirmed: no table SELECT for anon/authenticated; secret columns are not granted. |

## 2. Conflict register

| Conflict | Evidence | Current resolution |
|---|---|---|
| README/roadmap say 001–030 are the live set and 031 is the next push | `LAUNCH-RUNBOOK.md` Step 0 and the Done-when list, updated Nov 10 after the push | Hosted database has **002–038**. `ROADMAP.md` tables were not rewritten. |
| Specs README says Phase 2 is next (Nov 10 snapshot) | Historical conflict row | Addressed Nov 11: top status table is current; original rollout plan is labelled historical. |
| Roadmap older tables say Harbour Electric and 44 tests (Nov 10 snapshot) | Historical conflict row | Addressed Nov 11: current status is at the top; legacy phase/status tables are labelled historical. |
| Streak week was UTC; leaderboard week is Vancouver | `017` lines 46–47 vs `031` leaderboard `America/Vancouver` | **038** moves streak week to Vancouver. One-time streak discontinuity for rows already labelled with a UTC week. |
| `settings.tsx` “Weekly digest” writes both AsyncStorage and `push_drops` | `apps/mobile/app/settings.tsx` (in-flight, not edited here) | The database flag is what `enqueue_weekly_drop` reads. AsyncStorage can disagree until the in-flight edit settles. |

## 3. Phase plan and state

| Phase | Scope | State | Notes |
|---|---|---|---|
| Audit | Repo-wide read-only audit | in progress | Two slices returned. P0/P1 claims from SQL part A were re-checked by hand against 026–037. Remaining slices were not rerun. |
| 0 | Baseline, security and launch truth | in progress | `038` is applied on production. Column grants confirmed Nov 10. Other Phase 0 items remain (F-004, F-005). |
| 1 | Spec and documentation reconciliation | in progress | Runbook step 0, migration README, and the specs README design paragraph are updated. `ROADMAP.md` “fully implemented” tables are still stale. |
| 2 | Cutouts design completion and accessibility | queued | In-flight editor owns EmptyState, settings, Avatar, ErrorBoundary, FollowButton. |
| 3 | Spec 06 §2 Sunday recap | queued | Not started. Needs its own week query, not the live `leaderboard` view. |
| 4 | Spec 06 §3 XP economy events | queued | |
| 5 | Spec 06 §5 offline submission queue | queued | |
| 6 | Spec 06 §1 duo quests | queued | |
| 7 | Spec 05 chains | queued | Stay deferred. Catalog is the seed (~25 quests), under the ~35 note. Owner has not overridden that. |
| 8 | Spec 05/07 hardening | queued | `send-push-outbox` sends at most 100 rows per invoke and does not loop. Local only. |
| 9 | Final report | queued | |

### Phase 0 slice — completion secrets

**Acceptance:** anon and authenticated cannot read `completions.redemption_code`, `lat`, `lng`, or `gps_accuracy`. The signed-in owner can still see their own sponsor code. A client cannot store a redemption code on a non-sponsored completion. Streak week uses America/Vancouver.

**Applied Nov 10, 2026** on production. Read-only check: anon and authenticated have no table-level SELECT on `completions`. Granted columns are `id`, `user_id`, `quest_id`, `photo_url`, `selfie_url`, `completed_at`, `status`, `reviewed_at`, `created_at`, `redeemed_at`, `open_report_count`, `hidden_pending_review`. `redemption_code`, `lat`, `lng`, `gps_accuracy`, and `reviewed_by` are absent. App reads go through `own_completion_reward` / `own_reward_codes`.

**Not verified:** a device submission on a build from this working tree, and merchant redeem after the revoke. Admin reads use the service role, which keeps the columns.

## 4. Findings

| ID | Sev | Status | Evidence | Impact |
|---|---|---|---|---|
| F-001 | P0 | closed on production Nov 10 | `038` revokes table SELECT and grants the non-secret columns. Confirmed against `pg_class` / `pg_attribute` on Quest production. | Sponsor codes and proof coordinates are no longer readable with the anon key. |
| F-002 | P0 | closed by 026/029 | `026` revokes profile UPDATE and grants named columns. `protect_profile_insert` zeroes XP. `029` re-grants the list plus `push_social`. `034` adds `push_drops` only. | Client XP/level writes do not survive once 026 is applied. The SQL-A scout’s P0 was the pre-026 state. |
| F-003 | P1 | closed by 026 | `026` `normalize_completion_on_insert` sets `NEW.completed_at := now()` before the rate-limit counts. | Backdated `completed_at` does not bypass the cap once 026 is applied. |
| F-004 | P1 | open, blocked by in-flight file | `profiles` SELECT policy is `using (true)` (`20260619010246_initial_schema.sql` line 16). `push_token` has no column revoke. | Any client can read every player’s Expo push token. Fix needs `settings.tsx`, which another editor has open. |
| F-005 | P2 | open | Fresh filename order applies `002` before `20260619010246_initial_schema.sql`. README says both “filename order” and “`--include-all`”. | A brand-new database fails at migration 002. Do not rename the initial file: hosted history uses that version name. |
| F-006 | P2 | fixed in 038, applied | `038` streak week uses `America/Vancouver`. Existing `last_completion_week` UTC labels can still reset a streak once. | Sunday evening Pacific now matches the leaderboard week. |
| F-007 | P2 | open | `send-push-outbox/index.ts` limits 100 rows and tells the caller to invoke again. The webhook does not. | A Monday drop to more than 100 opted-in players would leave the rest unsent. Function is not deployed. |
| F-008 | P3 | open | `node scripts/check-tokens.js` on Nov 10: 218 raw tokens in 28 files. | Token debt. Do not mass-rewrite files the other editor has open. |
| F-009 | P2 | addressed Nov 11 | Current status tables in `ROADMAP.md` and `docs/specs/README.md` were reconciled and prior rollout content labelled historical. | Historical notes remain but are identified as such. |

## 5. Unresolved questions for the owner

1. Chains stay deferred. Say so if that should change.
2. Update any phone used for testing to a build from this working tree. Older builds fail quest submission now that `038` is live.
3. Deploy `send-push-outbox` and `send-social-push` before those pushes can reach a phone. The database rows exist; the functions are still not deployed.

## 6. Next concrete action

Phase 1: correct the stale “current status” paragraphs in `docs/specs/README.md` and the older tables in `ROADMAP.md`, without rewriting product intent. Leave the in-flight mobile files alone. F-004 (push token column) waits until `settings.tsx` is free. Sunday recap stays queued. Production migrations through 038 are applied; do not push them again.

- Parked for post-launch (2026-11-30, This week Cutouts rebuild): notifications bell on This week (still on City feed), starter quest card, XP boost banner. Code kept; not rendered on This week.
