# Handoff: German B1 content (1 Dec 2026)

Read this first if you continue German B1. The briefs it names are in `docs/content-briefs/` (and `/mnt/project-files/polyra/briefs/`). Repository `amahmoodi1379-glitch/polyra`, branch
`claude/project-thread-hja2d7` (all work is pushed there; `main` does not have it yet). Owner: psydia (non-technical,
Persian; answer in simple Persian). The owner asked for few helpers at a time (two at most) because of usage limits,
and for every finished part to be committed and pushed at once.

## Done (all on the branch)
- Builder: imperative gaps get wrong options no imperative takes; words of faith are never wrong options (made or
  written); the German B1 grammar-timing marks (`packs/timing.ts`); the reader knows denen, manche, einige, beide.
- The 34 German B1 grammar units in `content/de/grammar/B1/` (syllabus in DECISIONS.md, 1 Dec 2026), each with
  40 targets, 8 transforms and 8 translations. `npm run content:check -- de --units` passes with an empty «later than» list.
- The B1 word list gained 21 card words, Stelle-2 moved to card 181, and some no-card words (DECISIONS.md, last row).
  German B1 now has 1657 cards.

## Still to do, in this order
1. **Finish the independent review of the grammar units.**
   - Units 01–11 and 18 are fully reviewed and fixed.
   - Units 19 and 20 got only some fixes.
   - Units 12–17 were read, but the fixes were not applied yet. Apply this list, then check the rest of each unit:
     - **12:** ok: dann, nachher for the danach gap; ok: davor for the vorher gap; full: «Lena fand schnell eine neue
       Stelle, nachdem sie nach Berlin umgezogen war.»
     - **13:**
       - Target 12: the wrong option «arbeitete» is right in one reading, so use «arbeitest».
       - The `mistake` example «Seit ich hier wohne, habe ich Rad gefahren» has two errors, and its Persian claim is
         doubtful. Use the real Persian-speaker mistake «bis er nicht kommt».
       - Target 26: ok: verstehe.
       - Targets 1, 18, 32, 35 and 37: ok: wenn or als where the Persian says «وقتی».
     - **14:** ok: von dem (target 20), ok: über das (target 31), full: orders for target 38.
     - **15:**
       - ok: von dem (target 12), ok: geschlossen wurde (target 24), ok: gebaut worden ist (target 39).
       - Translation 4 also accepts «Das Auto ist repariert.»
       - Three targets have only 5 words.
     - **16:**
       - With a singular subject, «müsst/könnt/dürft» are the spoken short forms of müsste/könnte/dürfte, so they are
         right. Use müsstet, könntet, dürftet in targets 1, 3, 4, 5, 10, 14, 17, 18, 20, 21, 24, 25, 26, 35, 36, 37
         and 40.
       - The Konjunktiv I options «komme» (target 28) and «habe» (target 29) are right in reported speech: replace them.
       - Target 22 has 4 words.
       - ok: müsstet (target 12), ok: regnen kann (target 15).
     - **17:** no problem found.
   - Review 19–34 whole. The writers' brief is `de-b1-grammar.md`. Check every wrong option:
     - It is wrong in every reading: Konjunktiv I, sie/Sie, other word orders, colloquial and spoken short forms.
     - Every right answer is in `ok:`, and every right word order is in `full:`.
     - No `{code}` appears inside ok:, full:, d: or hint:.
     - The Persian is right.
   - Commit each unit as «German B1 grammar unit NN: fixes from the independent review».
2. **Word sentences.**
   - Follow `de-b1-sentences.md` exactly. It holds the 17 file ranges, the unit arrival numbers and the reading marks.
   - The card list is `de-b1-cards.tsv`, regenerated after the list change.
   - Use two writers at a time, about two files per writer run.
   - Commit and push each file.
3. **Independent review of 10% of the sentences.** Read the wrong options too (`--options`), then fix, commit and push.
4. **Second half of B1.** Do it like French B1 (see its files and DECISIONS.md 28–29 Nov):
   - texts (`content/de/texts/B1`, 100 like French);
   - dialogues (25);
   - find-the-mistake (60);
   - guided writing (20);
   - an independent review of every text and dialogue.
5. **Release.**
   - Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run content:check` (both languages) and the browser tests.
   - Update PROGRESS.md.
   - Fast-forward `main` only with the owner's «yes».

## Words the grammar writers still missed (not added: decide while writing sentences)
Lotto, Pool, Passfoto (added as no-card), kürzen, Einzug, Biologe, kühlen, beglaubigen, Studienplatz, wiedersehen,
zurückschicken, mitgehen, bellen, Autorin, notieren, Schultasche, iranisch, sauber machen, ausverkauft, Sprachschule
(added as no-card), laden. Spanien is not in names.txt.
Reader gaps with a mark instead: Beamter{Beamte}, neuesten{neu}, fitter{fit}. darum/danach/nach/doch have one card
sense only.
