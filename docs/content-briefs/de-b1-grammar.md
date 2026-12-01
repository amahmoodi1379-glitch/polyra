# Brief: German B1 grammar units (1 Dec 2026)

Repository `/home/user/polyra`, branch `claude/project-thread-hja2d7` (already checked out; never switch branch,
never touch `main`). Owner: psydia (non-technical, Persian). You are one of two writers working at the same time
in the same folder; write only the files of your units.

## Read first
- `CLAUDE.md`, `content/README.md` (the spec, section «Grammar units»), `prompts/v2/common.md` and `prompts/v2/P-G.md`
  (the rules a teacher's chatbot follows: they apply to you), and in `DECISIONS.md` the rows of 23 Nov 2026 about
  German grammar (wrong options must be wrong without the translation, `full:` for other word orders) and the
  three rows of 1 Dec 2026 (the B1 syllabus below).
- The quality bar: `content/fr/grammar/B1/01-plus-que-parfait.txt` and `03-conditionnel.txt` (French B1, same
  shape), and the German A2 units in `content/de/grammar/A2/` (German style: `26-konjunktiv-hoeflich.txt`,
  `21-verben-mit-praepositionen.txt`, `16-praeteritum-regelmaessig.txt`). Match them: the same depth of lesson,
  the same care with options, `ok:`, `full:` and translations.

## Each unit (`content/de/grammar/B1/NN-name.txt`, the code and name from the list below)
- Headers `code`, `title` (Persian with a German example), `scope` (what is in, and what a later unit or level
  takes), `can_do`, `rule`, `mistake` (the real mistake of Persian speakers, with the right form), `tables:` only
  where the list says so, a Persian `lesson` (short paragraphs; say what differs from Persian), a `table:` and
  `sets:` where they help, 5 `examples` (no gap).
- **40 targets** (`prompt.grammar_counts`), each testing the unit's point, one or two `[gaps]`, three wrong options
  per gap that a learner who has not learned the rule would pick (wrong case, wrong verb place, wrong auxiliary,
  the made-up participle like `gegesst`), never a form that is right in another reading. `hint:` (the infinitive)
  where a verb gap needs it, `ok:` for every other right answer, `full:` for every other right word order of the
  whole sentence (the subordinate clause first or second, time or place first, bitte moved).
  Konjunktiv II: the one-word form and the würde form are both right for most verbs (`käme` / `würde kommen`):
  list the other in `ok:` or choose gaps where only one is right (wäre, hätte, modal verbs).
- **8 transforms** («source => output ; other right output | Persian instruction») and **8 short translations**
  («Persian => answer ; other right answer», at most 14 words, every answer a learner may type: du/ihr/Sie only
  when the Persian shows it, otherwise each, both word orders where German allows them). No «;» inside an answer.
- Sentences natural, B1, 6 to 15 words, varied everyday situations (work, flat, travel, health, friends, shopping,
  study, everyday German life where it is natural). No politics, religion debates, violence, sex.
- Persian: «ی» and «ک», half-spaces, «» quotes, tone of du «تو» and Sie «شما».

## Words
Only words of `content/de/words/` at B1 or lower, and names of `content/de/names.txt`. Never edit the word
lists or names.txt yourself (the other writer runs the same check): if a unit truly needs a missing word, write
it in your final report and use another word meanwhile.
A unit reaches the learner at about B1 card word (k − 1) × 48 for unit k. So use A1/A2 words freely and B1 words
that come before that point; `npm run content:check -- de --units` prints each unit's deepest B1 word and lists
those «later than» its arrival + 60: keep that list empty or very short.

## Checking and saving
- After each unit: `npm run content:check -- de --units` (about 40 s; it builds everything). No error may name
  your file. Ignore errors in the other writer's files.
- Then save it to GitHub at once (the owner wants every finished part safe if the usage limit stops work):
  `git add <your file> && git commit -m "German B1 grammar unit NN: <topic>" -- <your file> && git push`
  (if git says index.lock exists or the push is rejected, wait a few seconds and run it again; never force, never
  commit anyone else's file, end the message with the two lines below).
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01FD54yQBNoSxMx1kLxwizKa
  ```
- Final report (short, English): the units written, anything you had to work around (a form the checker could
  not read, a `{code}` mark you needed, a word you missed), and any rule you decided.

## The 34 units (file `NN-name.txt`, code `de-b1-<name>`)
1. `01-relativsatz` — relative clauses in Nominativ and Akkusativ: der Mann, der …; die Frau, die ich kenne; das
   Buch, das …; den Film, den …; verb at the end, comma.
2. `02-konjunktiv-ii` — Konjunktiv II as a mood: wäre, hätte, würde + infinitive, the modal verbs (könnte, müsste,
   dürfte, sollte), the common one-word forms (käme, ginge, wüsste, gäbe); unreal present. `tables: Konjunktiv II`.
3. `03-zu-infinitiv` — Infinitiv mit zu: Es ist wichtig, … zu …; Ich habe vergessen, … anzurufen; Lust/Zeit
   haben, … zu; versuchen, anfangen, aufhören; zu inside separable verbs (anzurufen).
4. `04-um-zu-damit` — purpose: um … zu (same subject) and damit (other subject).
5. `05-relativsatz-dativ` — relative pronoun in the Dativ: dem, der, denen (der Freund, dem ich helfe).
6. `06-ratschlaege` — advice and suggestions with Konjunktiv II beyond the A2 chunks: An deiner Stelle würde ich …;
   Es wäre besser, wenn …; Du müsstest/könntest …; Wir könnten …
7. `07-irreale-bedingung` — Wenn ich Zeit hätte, würde ich …; Hätte ich Zeit, …(recognize only); clause order.
8. `08-obwohl-trotzdem` — obwohl (verb last) and trotzdem (verb second); the difference.
9. `09-passiv-praesens` — Vorgangspassiv in the present: wird gemacht, werden repariert, von + Dativ; when German
   uses it.
10. `10-futur` — Futur I: werden + infinitive for plans, promises and predictions (Ich werde dich anrufen);
    the present for the future is still normal. `tables: Futur I`.
11. `11-plusquamperfekt` — hatte gemacht, war gegangen: one past before another. `tables: Plusquamperfekt`.
12. `12-nachdem-bevor` — nachdem (with the tense one step back: Perfekt/Präsens, Plusquamperfekt/Präteritum) and bevor.
13. `13-temporale-nebensaetze` — während, seitdem/seit, bis, sobald, solange (verb last).
14. `14-relativsatz-praeposition` — preposition + relative pronoun: die Stadt, in der ich wohne; der Freund, mit
    dem …; die Leute, über die …
15. `15-passiv-vergangenheit` — wurde gemacht; ist gemacht worden (recognize the Perfekt; produce the Präteritum).
16. `16-vermutung` — guesses: wird wohl, könnte, dürfte, müsste, vielleicht/wahrscheinlich.
17. `17-wuensche` — unreal wishes: Ich wünschte, ich hätte …; Wenn ich doch … hätte!; Hätte ich nur …!
18. `18-verben-praepositionen` — B1 verbs with fixed prepositions: sich bewerben um, sich beschweren über, sich
    gewöhnen an, sich verlassen auf, abhängen von, sich beschäftigen mit, achten auf, sich entscheiden für, sich
    sorgen um, sich erkundigen nach (A2 had warten auf, denken an, sich freuen auf/über …).
19. `19-da-wo-woerter` — darauf, daran, dafür, davon, dazu, darüber, damit (adverb) and worauf, woran …:
    Ich freue mich darauf. Worauf wartest du? and darauf, dass … / darauf, … zu …; with people: auf wen?
20. `20-genitiv` — the Genitiv: des Mannes, des Kindes, der Frau, eines Freundes, meiner Eltern; von + Dativ in speech.
21. `21-genitiv-praepositionen` — wegen, trotz, während, statt, innerhalb, außerhalb + Genitiv.
22. `22-zweiteilige-konnektoren` — sowohl … als auch, weder … noch, entweder … oder, nicht nur … sondern auch,
    zwar … aber.
23. `23-lassen` — lassen + infinitive: das Auto reparieren lassen, sich die Haare schneiden lassen, Lass mich …
24. `24-relativsatz-wo-was` — was after alles, nichts, etwas, das Beste; wo after places (die Stadt, wo …).
25. `25-passiv-modal` — passive with a modal verb: muss repariert werden, kann bezahlt werden, darf nicht … werden.
26. `26-n-deklination` — der Kollege → den/dem/des Kollegen; Herr → Herrn; der Name → des Namens; Mensch,
    Junge, Nachbar, Kunde, Student, Präsident.
27. `27-je-desto` — je … desto (+ comparative), verb places.
28. `28-folge` — sodass and so … dass (result).
29. `29-falls-sonst` — falls (= wenn, a possibility) and sonst (otherwise).
30. `30-indem-ohne-statt` — indem (how), ohne … zu / ohne dass, statt … zu.
31. `31-relativsatz-genitiv` — dessen, deren (der Mann, dessen Auto …; die Frau, deren Sohn …).
32. `32-adjektiv-nomen` — adjectives as nouns: der/die Deutsche, ein Deutscher, die Bekannten, ein Erwachsener,
    die Verwandten, der/die Angestellte; etwas Neues, nichts Besonderes, viel Gutes.
33. `33-komparativ-superlativ-attribut` — comparative and superlative before a noun in every case: mit dem
    schnellsten Zug, in einer größeren Stadt, den besten Freund (A2 had only the Nominativ superlative).
34. `34-brauchen-scheinen` — nicht/nur brauchen … zu, scheinen … zu.

Writer A: units 1–9 first. Writer B: units 10–17 first. Later rounds take 18–26 and 27–34.
