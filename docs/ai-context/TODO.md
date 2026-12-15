# TODO - Proactive AI Coach (Bubble + Push) 

## Phase 1 - Push infra
[x] BE: PushDevice + PushTicket models + Users notif prefs (Prisma) — schema updated
[x] BE: expo-server-sdk dependency
[x] BE: push device register/unregister + notification preferences endpoints
[x] BE: pushSender service + receipt job (DeviceNotRegistered disables token)
[x] BE: tests (pushDevice, pushSender, notificationPreferences) + tsc
[x] FE: expo-notifications plugin + push service/registration/foreground handler
[x] FE: heartbeat wiring + logout unregister + i18n channel names
[x] FE: tsc pass
[ ] Commit/docs note (worktree dirty; jangan commit perubahan non-fitur)

## Phase 2 - Nudge engine
[x] BE: AiCoachReminder extended (channel/category/priority/expiry/events/deepLink/dateKey/dedupeKey) + NudgeChannel enum
[x] BE: nudge catalog + nudgeEngine service (evaluate/createDirect/getNextInApp/recordEvent/relevance/backoff)
[x] BE: nudge validation/controller/routes (GET /ai-coach/nudges/next, POST /ai-coach/nudges/:id/events)
[x] BE: aiCoachReminder job rewired to batch evaluate (max 200 verified users)
[x] BE: NEW_PR_CELEBRATE direct in-app trigger after workout PR
[x] BE: nudgeEngine tests + tsc pass
[ ] BE: Prisma client regenerate (BLOCKED: EPERM DLL lock by running node process)
[ ] BE: enforce DB unique dedupe (migrate: backfill dedupeKey then keep @unique) — see migration steps

## Phase 3 - Push FE (izin/deeplink/settings)
[x] FE: permission priming (Account toggle) + no auto-prompt; register only when granted
[x] FE: deep-link routing from push payload (allowlist) cold/background/tap
[x] FE: Account notification settings UI + BE prefs wiring + i18n EN/ID

## Phase 4 - Coach Bubble
[x] FE: refactor bubble widget (idle/attention/expanded), Reduce Motion, flat token UI
[x] FE: nudge card + CTA/later/reduce + shown/opened/dismissed/acted
[x] FE: useCoachNudge hook (TanStack Query) + foreground push -> refetch
[x] FE: NEW_PR_CELEBRATE banner on workout summary (not floating bubble)
[x] FE: tsc pass

## Phase 5 - Measure & QA
[x] BE: nudge metrics script (by code shown/opened/acted/dismissed + opt-out)
[x] Docs: QA checklist (`docs/ai-context/NUDGE_QA.md`)
[x] Docs: `docs/feature.md` updated (push implemented)
[ ] Manual QA execution (needs device/EAS/Apple Dev account status)

## Migration / Backfill (dedupeKey unique)
1. Deploy code that writes `dedupeKey` on all new reminders (done in code).
2. `cd bofitxp-be && npx prisma generate` (stop node processes if DLL locked).
3. Backfill (loads .env): `npx ts-node -r tsconfig-paths/register -r dotenv/config src/scripts/backfill-nudge-dedupe.ts`
4. Verify no null/duplicate: `db.AiCoachReminder.aggregate([{$group:{_id:"$dedupeKey",c:{$sum:1}}},{$match:{$or:[{_id:null},{c:{$gt:1}}]}}])` must be empty.
5. `npm run db:push` (applies `@unique`) then `npx prisma generate`.
6. (Recommended) change schema to `dedupeKey String @unique` (non-nullable) after backfill is clean, then push+generate again.
7. Re-run `npx tsc --noEmit` and nudge tests.
Note: db push FAILED earlier because many rows still had `dedupeKey: null` (Mongo unique treats null as a value) — run step 3 before step 5.

## Assumptions / open
- `coachUseActivityData=false` => suppresses activity-based nudges (including direct PR) by design; confirm.
- In-app limits enforced BE-side (per-day/backoff) but "1 per app session" enforced FE-side.
- Foreground push: OS banner suppressed; recent PUSH nudge surfaced via /nudges/next for in-app handling.
- Batching: evaluates up to 200 verified users per 15-min tick (not window-targeted yet).
