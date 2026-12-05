# Handoff: German B1 content (1 Dec 2026)

Read this first if you continue German B1. The briefs it names are in `docs/content-briefs/`. Repository `amahmoodi1379-glitch/polyra`, branch
`claude/project-thread-is3x2r` since 5 Dec 2026 (it holds `claude/project-thread-hja2d7` with `main` merged in; `main` does not have it yet). Owner: psydia (non-technical,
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
1. ~~Independent review of the grammar units~~: done for all 34 units (1 Dec 2026).
2. ~~Word sentences~~: all 17 files done (5 Dec 2026), 9942 sentences for the 1657 cards, 6 per card; `content:check`
   passes and `--timing` lists no B1 line. The writers read every wrong option. Paused here by the owner on 5 Dec 2026
   (A1 comes first); continue only when the owner says so.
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
(added as no-card), laden. Spanien is not in names.txt. «da» meaning «because» (conjunction) is not in the lists; worth adding to B1.
Reader gaps with a mark instead: Beamter{Beamte}, neuesten{neu}, fitter{fit}. darum/danach/nach/doch have one card
sense only.

## Found while writing the sentences (5 Dec 2026)
- Code gap: `addGermanVerb` in `src/server/content/packs/morph.ts` treats any two-string Morphy entry of a separable verb
  as [form, particle], so a verb with two participles loses one (aufhängen: «aufgehängt» is unreadable). Fix before B2.
- The reader cannot read participles used as adjectives (bezahlter, gebrochenes), some dative plurals (Granatäpfeln,
  Verkehrsmitteln), «Auszubildender» after «ein», nouns from language names (das Persische), «Na ja».
- A list phrase is found only when its words stand together and with its own article: «einen guten Eindruck machen» and
  «die Bedingungen erfüllen» are not found.
- No-card words and names added for the writers: DECISIONS.md, 5 Dec 2026. Words still missing that writers asked for
  often: streiken, zurückbekommen, zurückschicken, zurückzahlen, Glühwein, Geige, Album, Spielzeug/Spielsachen, Techniker,
  Webseite, Marktplatz, Baustelle and Schlaf (B2), «da» as «because».
