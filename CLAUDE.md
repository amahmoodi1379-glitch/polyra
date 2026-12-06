# Polyra

Persian-language PWA for learning French and German (A1 to B2). The product owner is non-technical:
all coding, testing and deployment is done by Claude Code (PRD §15.9).

## Source of truth
- `docs/PRD.md` — the only reference for product behavior (Persian). Section numbers are cited as §x.y.
- `docs/PLAN.md` — the agreed phase plan.
- `DECISIONS.md` — every decision not covered by the PRD, with date and reason.
- `PROGRESS.md` — current phase, done, in progress, next step, open problems. Read at the start of
  every session, update at the end.

## Rules (PRD §15.8, summarized)
1. Build in the order of `docs/PLAN.md`; a phase starts only after the previous one's exit condition.
2. Table and field names follow PRD §4 exactly, except where `DECISIONS.md` records a change.
3. Every rule in PRD §9–11 has a unit test; tests T01–T110 keep their codes.
4. If the PRD is silent or contradicts itself: do not guess. Ask the owner in simple Persian with
   closed options and a recommendation, then record the answer in `DECISIONS.md`.
5. No AI calls inside the app or in any project script. The only exception is TTS in `scripts/audio`.
6. All engine numbers come from `engine_setting` (PRD §9.8). No magic numbers in `src/engine`.
7. Add a library only when truly needed, and only well-known maintained ones. TypeScript only.
8. Every database migration is versioned.
9. No runtime dependency on services outside Iran (fonts, CDNs, analytics are self-hosted).

## Talking to the owner
Simple Persian, no jargon. Ask whenever less than 95% sure, always with a recommendation.
Visual quality and UX are top priority; avoid generic "AI-looking" design. When a custom image
would help, ask the owner to generate it and give a ready-made prompt.

## Design
- Direction: "Jelly". The owner rejected Geometry, Certificate and Tehran modernism and fixed the brand palette
  to six colors: #D81E5B, #A8134A, #F0527F, #FDE7EF, #2B1020, #1FB5A8 (roles in `DECISIONS.md`; wrong answer
  #A8134A, correct #1FB5A8). Since 30 Nov 2026 the owner's pink octopus in round glasses is the brand, with the
  round Polyra logo: Start is a WebGL jelly with the octopus face and no "شروع" label, the only playful element and
  the only action on home; the octopus appears elsewhere only at its set moments, never in an exercise or the
  panel (DECISIONS.md, `DESIGN.md`). First built in `design/prototypes/polyra-jelly.html`. The design system (tokens, components, motion, rules) is `DESIGN.md`
  with `.impeccable/design.json`; the prototype's contract lives in `.impeccable/surfaces/`. Older prototypes in
  `design/prototypes/` are history. Prototypes load Motion from a CDN and fonts from Google Fonts only because
  they are hosted previews; the app self-hosts everything (rule 9).
- Design skills in `.claude/skills`: `impeccable` (Apache 2.0, from pbakaus/impeccable) for UI craft,
  critique and polish; `motion-design` (MIT, from LottieFiles/motion-design-skill) for timing and easing.
  Use them for every UI task. Build both light and dark themes, RTL and LTR, and respect reduced motion.

## Commands
Local setup: PostgreSQL running, `cp .env.example .env`, `npm install` (also generates the Prisma client),
`npm run db:migrate`, `npm run seed`.

| Command | What it does |
| --- | --- |
| `npm run dev` | App on http://localhost:3000 (learner app at `/`, panel at `/admin`) |
| `npm run lint` / `npm run typecheck` | ESLint (includes the engine-isolation rule) / route types + `tsc` |
| `npm test` | Vitest unit and integration tests (`tests/unit`, `tests/integration`) |
| `npm run test:e2e` | Playwright on phone and desktop sizes; needs `npm run build` first. Starts its own server on the test database (`E2E_DATABASE_URL`, else `TEST_DATABASE_URL`), wiped and seeded each run, and a second server for `learner.spec.ts` on `<that database>_learner` with the French demo. Set `PW_CHROMIUM_PATH` to use a preinstalled Chromium |
| `npm run db:migrate` | New versioned migration from `prisma/schema.prisma` (development only) |
| `npm run db:deploy` | Apply migrations on a server |
| `npm run seed` | Languages, engine and general settings, one admin and one tester (`SEED_ADMIN_PHONE`, `SEED_TESTER_PHONE`) |
| `npm run make-admin -- 09121234567 fr` | Make a phone an admin (first admin; later ones from the panel) |
| `npm run demo -- load` | French demo content for the tester account (`remove` takes it and testers' progress on it out, `status`) |
| `npm run audio` | The machine-voice generator on a developer's machine (`-- --once` stops when nothing is left; `PIPER_BIN` and `PIPER_VOICES` point at a local Piper). On the server `docker-entrypoint.sh` starts it beside the app (`AUDIO_GENERATOR=off` stops that) |
| `npm run content:words` | Checks the word lists in `content/<language>/words` and reports size, topics and coverage per level (`-- fr --warnings`) |
| `npm run content:check` | Builds the whole content pack of each language without a database and lists every error with file and line (`-- fr --notes`) |
| `npm run content:load` | Loads what is new in the content packs into the database (the server does this at every start with `--skip-unchanged` and a 448 MB heap, then starts the voice generator; `CONTENT_PACKS=off` skips it) |
| `npm run simulate` | PRD §16.3 simulator: synthetic learners through the real engine, checked against the pass marks (`-- --quick` for a fast look, `--seed=x`). Long random test: `RANDOM_USERS=400 RANDOM_DAYS=30 npx vitest run tests/unit/engine/random.test.ts` |

Deploy: Runflare builds `main` (`docs/deploy-runflare.md`). `docker-entrypoint.sh` puts the app, the content load and the machine
voice on one processor when the service's share is below two (`scripts/server/processors.ts`, `src/server/processor-plan.ts`;
`PIN_PROCESSORS=off` leaves them free). The image starts as root only to give the mounted storage disk to `node`, then runs
everything as `node` (`setpriv`). Work on the session branch and move `main` forward
(fast-forward) only when unit, database and browser tests are all green.

## Code map
- `prisma/schema.prisma`: PRD §4. Models are PascalCase, tables and columns keep the PRD names.
- `src/engine`: pure functions (PRD §15.3). `src/server`: database, auth, SMS, storage, settings.
- Engine checks (PRD §16.3): `src/engine/invariants.ts` (`checkInvariants`, the rules that never break). Synthetic content
  and learners in `fixtures/synthetic` (`index.ts` content, `drive.ts` plays a session, `human.ts` the simulator's learner,
  `learner.ts` state helpers); `tests/unit/engine/random.test.ts` the random test; `scripts/simulate.ts` the simulator.
- `src/server/settings/engine-catalog.ts`: every §9.8 key with default, range and Persian description.
  `engine-rules.ts` checks a value and the rules between keys (shared by page and server), `engine.ts` saves and
  reverts. `general-fields.ts` lists the «تنظیمات عمومی» fields and their checks, `general.ts` stores them,
  `history.ts` writes their log lines. Pages: `src/app/admin/settings/{engine,general}`.
- `src/server/auth`: SMS codes (§15.5 limits), devices and the session cookie; `requireAdmin()` guards `/admin`.
- `src/app/login`, `src/app/admin`: login flow and the teacher panel shell (`admin-nav.tsx` holds the menu). Since 3 Dec 2026
  the panel only watches (DECISIONS.md): content lives in the code, so no content making, editing, voicing, publishing or
  reviewing; old addresses open «خانه» (`src/app/admin/[...section]` and `redirects()` in `next.config.ts`). What the panel still
  changes: users, sales, engine settings, the app's texts in «تنظیمات عمومی» (`panelSections`), and the backup. «خانه»
  (`src/app/admin/page.tsx`) lists what waits (`src/server/insights/attention.ts`: errors, reports to copy, a language without
  content, a stopped machine voice) above the numbers (`overview.tsx`). Shared form controls: `src/components/admin/form-kit.tsx`.
- `src/server/content/library`: lists, status changes, edit forms (`edit/`) and delete (their pages left the panel on 3 Dec
  2026; the importers and tests still use them), and the change log (`log.ts` writes, `history.ts` shows, `revert.ts` puts back;
  the panel's «تاریخچه تغییرها» shows and reverts only `panelLogKinds`: settings, users, sales). `src/server/content/order.ts`: list orders.
- `src/server/content/publish` (PRD §13.5; no page since 3 Dec 2026): `checks.ts` holds every type's publish conditions,
  `run.ts` publishes the ready ones with their child rows and says what it held back, `levels.ts` the level checklist.
- Review rules (PRD §13.4; no page since 3 Dec 2026, the content loader approves): `src/server/content/review` — `queue.ts`,
  `decide.ts` approve, reject and what blocks approval, `list.ts`, `preview.ts` the learner's screens built with the engine's own
  builders, `findings.ts`. Phone frame `src/components/admin/review/learner-preview.tsx` (used by a report's page).
- Audio (PRD §13.8; the phone's voice reads anything without a file). `src/lib/audio`: the file format, loudness and
  mp3 (shared by browser and server). `src/server/content/audio`: `slots.ts` (keys like `word:12`, `phonics:3:pair-a:0`),
  `store.ts` (save, remove, heard, text sync and join), `view.ts`, `lists.ts`, `match.ts` (the «صدا» page and teacher recordings
  left the panel on 3 Dec 2026). `src/components/admin/audio/player.ts` plays in the panel. Files are stored on disk by
  `src/server/storage.ts` and served from `/media`.
- Machine voice (DECISIONS.md 19 Nov 2026): every approved or published item gets a file from our own Piper voices; a teacher's
  file plays first. `src/lib/audio/voices.ts` (the four voices, their credits, `spokenLine`), `wav.ts`, `resample.ts`.
  `src/server/content/audio/machine.ts` (`planMachineAudio`: what to make and in which order, `sentenceRoles`: the second
  speaker's voice, `loadPlanSlots`, the lease and the state row `audio_generator`, `machineProgress` for the page),
  `generate.ts` (`MachineGenerator.pass`, `makeMachineFile`), `store.ts` (`storeMachineAudio` keeps a file only if the slot still
  says `made_from`, `joinMachineText`, `removeMachineAudio`/`allowMachineAudio` with `audio_declined`). Piper itself:
  `scripts/audio/piper.ts` (one process per voice; `scripts/audio/python/sitecustomize.py` keeps its onnxruntime on one thread), `scripts/audio/worker.ts` (the loop; `waitForQuiet` in `src/server/app-busy.ts` holds each
  file and each look at the list up to 20 s while the app is busy, and `nextHold` there stops Piper itself (SIGSTOP) while the app works,
  letting it run 5 s after 10 s held; the list is kept between looks until `content_version` moves or 15 min pass, `listFreshMs`; at start
  `checkSoundFiles` in `src/server/content/audio/disk-check.ts` marks stale the sounds whose file the disk lacks), `scripts/audio/voices` (the models,
  in the repository), `scripts/audio/requirements.txt` (pinned for the Dockerfile). Panel: a line on «خانه» while it works,
  a row when it stopped; credits on «درباره». Tests use a tone in place of Piper.
- Errors (PRD §15.9): `src/server/errors.ts` `logError()` stores a row and returns its short code (`src/lib/error-code.ts`;
  repeats share the code). The kind is the start of `where` (`KIND_PREFIX` in `src/server/error-report.ts`): `browser `, `sound `,
  `slow `, `job `, anything else is the server. `src/instrumentation.ts` sends uncaught server errors there through
  `src/server/request-error.ts` (render errors are coded from their digest) and, at start, `src/server/process-errors.ts`; slow queries
  of the running app come from `src/server/db.ts` (pool settings; a burst of slow queries becomes one `slow server` row with its cause
  from `src/server/slow-queries.ts`: an event loop that stood still, connections waited for, or the database; a stall without a slow query
  too; `factLines` adds who used the processor, in how many periods the service used up its share, and memory from
  `src/server/server-facts.ts` (the service's own cgroup, v2 or v1, and /proc), the content reads of that
  moment and `pg_stat_activity`, where the app, `polyra-content-load` and `polyra-voice` name their connections); `scripts/content/load.ts` and `scripts/audio/worker.ts` write `job` rows.
  `src/instrumentation-client.ts`, `src/lib/report-error.ts` (`reportError`, `reportProblem`) and `src/lib/watch-browser.ts` (files that did
  not load, 500 answers, slow calls and pages, console errors) send browser problems to `/api/errors`; the player
  (`src/components/admin/audio/player.ts`, `src/components/learn/speak.ts`) reports sounds; `/api/errors` has the server look at its own
  copy of a reported file (`src/server/content/audio/check-file.ts`) and marks a missing or broken one stale. Error screens:
  `src/components/error-screen.tsx` from `src/app/{error,global-error}.tsx` and `src/app/admin/error.tsx`. The «خطاها» page
  reads `src/server/errors-list.ts` (`pendingErrors`, `markErrorsCopied`: `error_log.copied_at` drives «کپی همه تازه‌ها» and
  «دوباره رخ داد»); `src/server/error-report.ts` builds the texts copied for Claude Code.
- Content checks on import and edit: `src/schemas/common.ts` (`persian`, `persianMeaning`, `target`: a Persian field holds
  Persian, target-language text has no Persian letter), `src/server/content/distractor-check.ts` (W3b wrong options: a synonym
  is refused, a grammar cue warned), `src/server/content/lexicon.ts` (gender, plural and level against `data/lexicon` and the
  frequency rank, warnings only; the files are built by `scripts/data/build-lexicon.ts`).
- Content packs (Claude writes all content, owner 18 Nov 2026): sources in `content/<language>/` (format and method in
  `content/README.md`); `src/server/content/packs/words.ts` reads and checks the word lists with the panel's own rules
  (`wordRecord`, `checkWord` in `src/server/content/word-rules.ts`, the lexicons, the frequency rank); `npm run content:words`.
  The rest of a pack is built without a database in `packs/build.ts`: `morph.ts` (forms → words, from `data/lexicon/*-forms.tsv`
  made by `scripts/data/build-forms.ts`, Morphy, `closed.ts`), `analyze.ts` (tokens of a sentence, the usable-sentence rule),
  `distractors.ts` (automatic wrong options), `sentences.ts`, `grammar.ts`, `timing.ts` (`--timing`: word sentences that use grammar before its unit), `tables.ts` (tables from `standardTable` in
  `conjugation-check.ts`), `texts.ts`, `dialogues.ts` and `phonics.ts` (lesson checks shared with the panel in `src/server/content/phonics-check.ts`);
  `--texts` lists how deep into the teaching order each text and dialogue reaches. `packs/load.ts` loads through the importers at every start (skipped when `packFingerprint`, from the loader's own code in
  `packs/code-files.ts`, the data and the pack's files, is unchanged; it waits for a quiet app before each part) what is new
  or changed (ledger `content_pack_item` with each item's `hashOf`; a changed item goes through its importer as a sync, `ImportMode` in
  `kinds/types.ts`: written onto the row whatever its status, hand edits ignored, what it no longer has set aside, `storeSentence`/`addTargets`
  in `kinds/sentence-store.ts` write onto a stored sentence and target), approves it and publishes it (`publishReady` with `only`), a level
  in parts that are each kept in their own transaction (`STEPS`); one sentence written in two levels loads with the later one
  (`sentenceGroups`). `setAsideMissing` retires what the files no longer have (not while the pack has errors, nor a quarter of a language
  at once) and `bringBack` approves it again when it returns; `sentence-change.ts` is what a changed sentence does to its audio and texts. A
  language that stops never keeps the other from loading and its error goes to «خطاها». Then `release.ts` makes level release and
  language live match `content/<language>/release.json` (`release-file.ts` reads and checks it without a database, also in
  `content:check`), at every start; a level opens only when `levelChecklist` has nothing blocking. What did not publish or open goes
  to «خطاها» as `job content-publish` / `job content-release`. Fixture pack: `tests/fixtures/packs`.
- «سلامت محتوا» (PRD §13.11): the page shows learners' answers only (`health/suspects.ts`, `healthReport` the text «کپی برای
  Claude Code» copies). `src/server/content/health/usable.ts`
  is the pure usable-sentence count, `sentences.ts` loads it per level (no page since 3 Dec 2026).
- «راهنمای پنل»: `src/app/admin/guide` (texts in `admin.guide` of fa.json, written in the small markup of
  `src/lib/guide-markup.ts`; `links.ts` maps `{{page}}` names to panel pages). Public «درباره»: `src/app/about`.
- «پشتیبان» (`src/app/admin/transfer`): the full backup. `src/server/content/transfer/export.ts` (lists as CSV or JSON, `src/lib/csv.ts`)
  and `words-csv.ts` (the PRD §14.7 word file import) have no page since 3 Dec 2026.
- «کاربران» (`src/app/admin/users`): `src/server/accounts.ts` searches by phone, lists teachers and testers, sets
  `is_admin`/`is_tester` and adds accounts; its log rows (entity `user`) show in the change log under «کاربران».
- Sentence listening (PRD §7.6): `src/engine/drill.ts` (suitable sentences, L1–L3, the gate and the home counts),
  `src/engine/dictation.ts` (word-by-word dictation scoring for L3 and later Q-dict); plan items `l:<sentence id>`,
  written to `sentence_drill_state` by `answer.ts`.
- Texts (PRD §7.3–7.5, §7.9, §10.11): `src/engine/texts.ts` (attempts and their stages, the next text, cost, track score,
  level, `afterStage`), `src/engine/questions.ts` (grading the nine question kinds). Server: `answer.ts` writes `text_state`
  and a `review_log` row per question; `src/server/learn/text-progress.ts` keeps a stage left half-way (route
  `api/learn/text-progress`). Browser: `src/components/learn/session/text.tsx` (one stage on one screen, the review
  page), `text-questions.tsx` (each kind's control and review), `text-body.tsx` (the sentences), `text-sound.ts` (plays,
  pause, slow, sentence by sentence), `text-reader.tsx` («متن‌های من», pages `learn/[lang]/texts`). Demo texts:
  `fixtures/demo-fr/texts.ts` (new ones are added to a loaded demo on the next load). Without sound (PRD §10.12):
  `needsSound`/`onlySoundLeft` in `src/engine/session/play.ts`; the player drops such cards with `{skip:"drop"}` or asks
  for a silent session (`replace: true` on `/api/learn/session`). «آزمایش مثل زبان‌آموز»'s texts: `textsOverview` in `rehearse.ts`.
- Phonics (PRD §8): `src/engine/phonics.ts` (the next round, each kind's questions P1–P5 as the panel's switches allow,
  the lesson after a round, «بعداً»); plan key `p:<lesson id>`, a lead card `phonics` and its `phonicsq` questions in one
  block (`{skip:"drop"}` takes the rest out unscored without sound). Server: `answer.ts` writes `phonics_state`,
  `lists.ts` `myPhonics`/`myPhonicsLesson`. Pages `learn/[lang]/phonics` and `phonics/[id]`; the P2–P5 controls are in
  `exercise.tsx`, the lesson face `PhonicsFace` in `cards.tsx`. Demo lessons: `fixtures/demo-fr/phonics.ts`.
- Speaking and writing (PRD §8b): `src/engine/production.ts` («بگو، بعد بشنو» S1 order and gaps, dialogues S3, find the
  mistake S4 and its grading, the weekly writing card). Plan keys `s:`/`d:`/`e:`, cards `speak`/`dialogue`/`errorfix` with
  `card.prod` (step 6 and 8 of `build.ts`; production yields when due reviews did not fit). Server: `answer.ts` writes
  `speak_state`/`dialogue_state`/`errorfix_state`; `src/server/learn/writing.ts` the writing card, page, save (week, streak) and
  «نوشته‌های من» (route `api/learn/writing`). Browser: `src/components/learn/session/speaking.tsx` (the three screens, also in
  the panel's preview), `src/components/learn/writing.tsx`, pages `learn/[lang]/writing` (`?task=` for a tester's try, not kept)
  and `writings`. The week's writing is also the last step of a mixed session: `src/server/learn/after.ts` (after the last
  answer: `dayDone`, `extra` and `writing`, merged into the stored end) and `session/writing-step.tsx`. Demo: `fixtures/demo-fr/speaking.ts`. «آزمایش مثل زبان‌آموز»: `productionOverview` in `rehearse.ts`.
- Placement (PRD §11): `src/engine/placement.ts` (the blocks, grammar, texts, «ادامه نمی‌دهم», the result, `placementOutcome`,
  the sample after it with `applySampleAnswer`, `typoForms`, and `placementReadiness` for the panel). The sample's words are
  probation `sample` cards (W5a with `typo`); its grammar sentences are plan key `g:<target id>` (G5b, `review_log.kind =
  placement`, no card). Server: `src/server/learn/placement.ts` (the run in `placement_run`, graded on the server,
  `recordSample` from `answer.ts`, `takeSampleNotice` from `finish.ts`). Pages `learn/[lang]/placement` and the paused home
  (`placement/paused.tsx`). «آزمایش مثل زبان‌آموز»: `placementOverview`/`rehearsePlacement` in `rehearse.ts`, card `admin/try/placement.tsx`.
- Level tools (PRD §11.5–§11.7, §3.13): `src/engine/pretest.ts` (the pretest mode from the new-word timeline; «این را بلدم» is
  `{iknow:true}` on an intro or lesson card with `probationStep`, checked in `answer.ts`), `src/engine/exam.ts` (the skip exam:
  offer, items, early end, result; state in `level_exam.state`), `src/server/learn/exam.ts` and pages `learn/[lang]/exam/[skill]`,
  `src/engine/leveldown.ts` (the lower-level offer; «بله» in `src/server/learn/leveldown.ts`), `src/engine/path.ts` (end of the
  path, shown once by `finish.ts`). End messages are picked in `finish.ts` by `src/engine/messages.ts`.
- Sales (PRD §12): `src/server/billing` — `gateway.ts` (`PAYMENT_GATEWAY`: the test bank `mock`, `zarinpal`), `subscriptions.ts`
  (`extendAccess` with the validity rule, `shortenAccess`, `unlockedModules`), `discounts.ts` (`checkCode`), `orders.ts` (`quote`,
  `startOrder`, `returnFromGateway`, `followUpOrder`, `sweepOrders`), `admin.ts` (plans, codes, orders, grants; log entity `sales`),
  `learner.ts`. Free period and lock: `src/server/learn/access.ts`, `home.ts` (`lockSummary`). Pages: learner `learn/[lang]/plans`
  (lock page, `plan-picker.tsx`) and `subscription` («اشتراک من»), `/pay/return` (verify), `/pay/mock` (test bank), cron
  `/api/cron/orders` (`CRON_SECRET`); panel `/admin/sales`, `/admin/orders`, and the «اشتراک و خریدها» section of `/admin/users/[id]`
  (`subscription-tools.tsx`). Separate modules filter content in `learnerContent` (`moduleFilter`).
- Insights (PRD §13.2, §13.11): `src/server/insights/learning.ts` («یادگیری واقعی»: step × interval, first review, codes,
  learners, production, funnel; page `src/app/admin/learning`), `dashboard.ts` (the numbers on «خانه», `src/app/admin/overview.tsx`),
  `src/server/content/health/suspects.ts` (items learners fail, texts out of place, on «سلامت محتوا»). Testers and teachers
  are left out unless `testers=1`.
- Install (PRD §3.11 row 7, §15.6): `src/app/manifest.ts`, `public/icons` (placeholders), the service worker `src/app/sw.js/route.ts`
  (static files and session sound, range answers for Safari), `src/components/learn/install.ts` (install state sent as `device`
  with each answer, Chrome's window, `keepSessionSound`); the offer is picked in `finish.ts` and drawn by `InstallNote` in `end.tsx`.
- Account (PRD §15.5): `src/server/learn/account.ts` (`phoneFree`, `changePhone` for the app and «کاربران», `deleteAccount`,
  `deletionNotes`); app actions `src/app/(learner)/account-actions.ts` (the code goes to the new number, purpose `change_phone`),
  pages `learn/[lang]/{phone,delete,support}` and the public `/terms`; the panel form is `admin/users/[id]/phone-change.tsx`.
  A teacher's text from «تنظیمات عمومی» is drawn by `src/components/plain-text.tsx`.
- «گزارش اشکال» (PRD §13.10, T72): `src/engine/report.ts` («حق با تو بود»: the notebook entry, step and `fail_count`).
  `src/server/reports`: `file.ts` (`fileReport` from the feedback sheet, by the answer's `review_log` id; `takeReportNotices`),
  `admin.ts` (accept the answer, fixed, suspend, reject, priority; no panel button since 3 Dec 2026), `close-file.ts` (closes the reports
  `content/reports.json` lists after the content load at every start: `right`, `fixed`, `rejected`; `report-file.ts` reads and checks the
  file without a database, also in `content:check`), `list.ts` (queue, one report,
  open counts), `copy.ts` (`pendingReports`, `markReportsCopied`, `reportsText`: `content_report.copied_at` drives «کپی همه تازه‌ها»
  and «دوباره گزارش شد», like errors), `preview.ts` (the exercise rebuilt for the panel), `slugs.ts`. Browser:
  `src/components/learn/session/report.tsx` (the sheet), route `api/learn/report`, home notice bar in `home.tsx`. Panel:
  `src/app/admin/reports` (list with «کپی همه تازه‌ها», `[id]` page, `copy-reports.tsx`); the panel decides nothing.
- The A1 path (PRD §8ج, owner 5 Dec 2026): lessons in `content/<lang>/path/` (format in `content/README.md`), checked and
  built by `src/server/content/packs/path.ts` (the 100% rule with `src/engine/pathforms.ts`), stored in `path_lesson`,
  progress in `path_state`, opened by `content/<lang>/path/release.json` (app_setting `path.release.<lang>`). Engine:
  `src/engine/session/lesson-path.ts` (`pathInfo` who follows it, `pathReader` what they can read, `pathPractice` M1–M9,
  `pathRole`, `pathSay`, `pathLessonView`), wired into `build.ts` (warm-up reviews then lessons) and `play.ts` (the end card
  returns `path`). Browser: `src/components/learn/session/path.tsx` (known, scene, small words, pattern, M8, role play,
  end), tap banks in `exercise.tsx`, the strip on home and the view-only map `learn/[lang]/path` (`myPath` in `lists.ts`).
  Panel «تصویرها» (`src/app/admin/images`, `src/server/content/images.ts`): the only place the panel takes content in.
- Learner sessions (PRD §10, §15.4): `src/engine/session` builds and plays a plan (`build.ts`, `play.ts`, `advance.ts`);
  the browser and the server run the same functions. `src/server/learn`: `content.ts` (what a learner or tester may
  see: built once per process on `globalThis`, warmed at start by `src/instrumentation.ts`, rebuilt in the background when
  `content_version` goes up (row triggers raise it on every content row that changed except the machine voice's audio ids; not in the
  backup; `reloadDue` holds it while the start-up content load is connected), while new sound files are put into the kept content in
  place every minute by `patchAudio`; each read is noted for the slow-server rows and one of 3 s or more is a `slow content read` row; `content-changes.ts` marks a teacher's edit), `learner.ts` (the snapshot the engine needs), `session.ts` (start, resume, close, preview),
  `answer.ts` (one answer: checked, graded again, written), `finish.ts` (end screen, with the one PRD §3.11 message picked by
  `src/engine/messages.ts`), `home.ts`, `enroll.ts`. Routes:
  `src/app/api/learn/*` (`tap` queues a touched word, PRD §5.9, via `tap.ts`). `lists.ts` feeds the reading pages.
  Demo content: `fixtures/demo-fr` (data and `build.ts`), loaded by `src/server/content/demo.ts`.
- Learner app (`src/app/(learner)`, styles in `learner.css` under `.lx`): `/start` and `/start/[lang]` (onboarding),
  `/learn/[lang]` (home: `home.tsx` with the WebGL octopus jelly `src/components/learn/jelly.tsx`, the plan line from
  `planHighlights` in `src/engine/session/highlights.ts`, the «پیشرفت من» card and sheets), `/learn/[lang]/library`
  («کتابخانه من», the way into every reading page),
  `/learn/[lang]/session` (`src/components/learn/session/player.tsx`: the browser runs `playCard`, answers go through
  `outbox.ts`, a localStorage queue that survives a lost connection; `exercise.tsx` draws every answer kind,
  `cards.tsx` the word card, lesson and tables, `feedback.tsx`, `end.tsx`, `keyboard.tsx` the in-app keyboard),
  and the reading pages `notebook`, `words`, `words/[id]`, `lessons`, `lessons/[id]`, `texts`, `texts/[id]`, `phonics`, `phonics/[id]`. Sounds, haptics and motion:
  `src/components/learn/{sfx,motion,speak}.ts` (`sound-unlock.tsx` opens the browser's sound at the first touch; the player in
  `src/components/admin/audio/player.ts` falls back to the phone's own voice); Latin words inside Persian text: `mixed.tsx`. A tapped word (PRD §5.9) shows its meaning in that sentence, chosen from the Persian translation or a `{=…}`
  mark in the pack (`src/engine/gloss.ts`, also the glossaries that make Latin words inside Persian text tappable), in the bubble
  of `src/components/learn/gloss.tsx`. Brand: `src/components/brand/`
  (`wordmark.tsx` the round logo as an SVG path, `octo.tsx` with `OctoArt` for the owner's drawings in `public/brand` and
  `OctoMini`/`OctoFace` with moods, `octo.css`); learner icons are round duotone in `src/components/learn/icons.tsx`.
- `src/i18n/fa.json`: every Persian interface string; `t("key", vars)` from `@/i18n`.
- `src/components/ui`: shadcn/ui sources, converted to logical (start/end) classes for RTL.
- Next.js 16 differs from older versions; read `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`).
