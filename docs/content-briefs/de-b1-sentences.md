# Brief: German B1 word sentences (1 Dec 2026)

Repository `/home/claude/polyra`, branch `claude/project-thread-is3x2r` (already checked out; never switch branch,
never touch `main`). Owner: psydia (non-technical, Persian). You are one of two writers working at the same time
in the same folder; write only the files of your ranges.

## Read first
- `CLAUDE.md`, `content/README.md` (the spec, section «Sentences»), `prompts/v2/common.md` and `prompts/v2/P-S.md`
  (the rules a teacher's chatbot follows: they apply to you), and in `DECISIONS.md` the rows of 23 Nov 2026 about
  the German lists (da-/wo- words and dessen/deren have no card, `mastery:recognize`), 28 Nov (the culture of the
  country: Bier, Wein, Weihnachten, Kirche where natural), 29 Nov (imperative options, no religious word as a wrong
  option) and every row of 1 Dec 2026.
- The quality bar: the German A2 sentences in `content/de/sentences/A2/` (German style, how `d:`, `ok:` and
  `{code}` are used) and the French B1 sentences after their review, `content/fr/sentences/B1/05-385-480.txt` and
  `15-1345-1440.txt` (B1 depth: real situations, longer sentences, Persian that reads like Persian).
- The cards: `docs/content-briefs/de-b1-cards.tsv`, one line per German B1 card word in teaching order:
  number, code (the `# code` of its block), part of speech, gender, Persian meaning, mastery, topic.

## Your files
`content/de/sentences/B1/NN-<from>-<to>.txt` with the numbers of the card list, three digits:
01-001-097, 02-098-195, 03-196-292, 04-293-390, 05-391-487, 06-488-585, 07-586-682, 08-683-780, 09-781-877,
10-878-975, 11-976-1072, 12-1073-1170, 13-1171-1267, 14-1268-1365, 15-1366-1462, 16-1463-1560, 17-1561-1657.
Start each file with two comment lines: `// German B1, card words X–Y: <the themes>.` and
`// Grammar: <the B1 units arrived by word X, and the one or two that arrive inside the range, with their word>.`

## Each card word
- Every number of your range gets its block `# code`, in the list's order: **5 to 8 sentences, 6 is the norm**.
  A `recognize` word gets them too: sentences where its meaning is plain, since the learner only picks it.
- Teach the meaning of the list (its Persian column). A code with `-2`, `-3` is a second sense: show only that
  sense. A phrase stands whole in its gap.
- Natural B1 German, **6 to 15 words** (most 8 to 12), each sentence a different everyday situation: work, the
  flat and the landlord, the Bürgeramt and forms, the doctor and the pharmacy, trains and the Deutsche Bahn,
  shopping, study, friends and family, neighbours, holidays, the news and the weather, German customs
  (Mülltrennung, Feierabend, Vereine, Weihnachtsmarkt) where natural. No politics, religion debates, violence,
  sex, insults, people shown by a cliché. Numbers in digits; phone numbers and addresses fictional.
- Vary the form in the gap: cases and plural of nouns, adjective endings, verb persons and tenses (Präsens,
  Perfekt, Präteritum of sein/haben/the modal verbs and of common verbs in telling). A separable verb in a gap
  stands whole: the infinitive (after a modal, werden, zu) or the participle; never the split present.
- One right answer: the gap must be clear from the sentence and its Persian; when another form or word is
  also right there, list it in `ok:`.
- Persian: natural, the sense and not word by word, «ی» and «ک», half-spaces (می‌خواهم، خانه‌ها), «» quotes,
  تو for du and شما for Sie and ihr.

## Words and grammar
- **Known words only.** Every other word of the sentence must come before the block's word: A1, A2, an earlier
  number of the card list, or a no-card word. Names only from `content/de/names.txt`. The checker names any word
  that comes too late: rewrite the sentence. Never edit the word lists or names.txt (the other writer runs the
  same check); if a word is truly missing, use another and write it in your final report.
- **Grammar before its unit.** A sentence uses only grammar the learner has met by its word. B1 units arrive at
  about these card numbers: 1 relative clause 20, 2 Konjunktiv II 69, 3 zu-infinitive 117, 4 um … zu / damit 166,
  5 relative Dativ 215, 6 advice with Konjunktiv II 264, 7 unreal condition 312, 8 obwohl/trotzdem 361,
  9 passive present 410, 10 Futur I 459, 11 Plusquamperfekt 507, 12 nachdem/bevor 556, 13 während/seit/bis/sobald
  605, 14 relative with a preposition 654, 15 passive past 702, 16 guesses (dürfte, wird wohl) 751, 17 wishes 800,
  18 verbs with prepositions 849, 19 darauf/worauf 897, 20 Genitiv 946, 21 wegen/trotz + Genitiv 995,
  22 sowohl … als auch, weder … noch 1043, 23 lassen 1092, 24 alles, was / wo 1141, 25 passive with a modal 1190,
  26 n-declension 1238, 27 je … desto 1287, 28 sodass 1336, 29 falls/sonst 1385, 30 indem/ohne zu/statt zu 1433,
  31 dessen/deren 1482, 32 adjectives as nouns 1531, 33 comparative before a noun 1580, 34 brauchen/scheinen zu
  1628. A2 grammar (weil, dass, wenn, Präteritum, adjective endings, the polite «Könnten Sie …», «Ich hätte gern»,
  «Ich würde gern») is free everywhere. `--timing` finds the marked points; for the rest use judgment (no Genitiv
  «wegen des …» before 946, no unreal wish before 800).

## Reading marks the grammar writers needed
The checker reads most forms alone; these needed a mark in the sentence text (never inside `d:` or `ok:`):
`scheint{scheinen-2}` for «seem» (unmarked scheinen is «shine»), `trägt{tragen-2}` for «carry» (unmarked is «wear»),
`bis{bis-conj}` and `während{während-prep}` by their use, `weiß{wissen}` at the end of a sentence (else the
colour), `getrennt{trennen}`, dative `ihr{sie}`, `ihre{ihr-det}`, `früher{früh}` for «earlier», `Platz{Platz-2}`,
`Stelle{Stelle-2}` (An deiner Stelle), `zu{zu-adv}` before an adjective, `Beamter{Beamte}`, `neuesten{neu}`,
`fühle{sich fühlen} … mich`, the inflected forms of irgendein, solche and derselbe (`irgendeinen{irgendein}`, `solchen{solche}`, `denselben{derselbe}`), `Danke` at a sentence start (else Dank), `verstehen{verstehen}` beside dich/mich (else sich verstehen), `zu{zu-adv}` in «zu teuer», and both parts of a separable verb far apart: `komme{vorbeikommen} … vorbei{vorbeikommen}`.
B1 has no-card words a sentence may use freely: the da-/wo- words (darauf, worüber, wovor …), dessen/deren,
Französisch, Spanisch, Italienisch, Deutschkurs, Sprachschule, Hausarzt, Weltreise, Computerspiel, Fußballspiel,
Arbeitszimmer, Passfoto (the list's top). Their own `# code` never gets a block.

A gap never stands inside a phrase of the list (Recht haben, den Tisch decken): the reader cannot find the phrase then.

## Checking and saving
- Check a file: `npm run content:check -- de --only=sentences/B1/NN --options > <your scratch log> 2>&1`
  (about 40 s; it also builds every grammar unit, so errors in other people's files may show: ignore them).
  Fix every error that names your file. `--notes` shows readings the checker was unsure of; mark a wrong reading
  with `word{code}`.
- **Read every wrong option** of your file in that `--options` output. Write `d:` when an option could also be
  right, gives the answer away (only one fits the article or the ending), is a word of the same meaning, is odd
  or could offend. Wrong options are of the same kind and form as the answer, surely wrong in this sentence.
- Then `npm run content:check -- de --only=sentences/B1/NN --timing`: no line of your file, or only set chunks.
- Save it to GitHub at once (the owner wants every finished part safe if the usage limit stops work):
  `git add <your file> && git commit -m "German B1 word sentences X-Y" -- <your file> && git push`
  (if git says index.lock exists or the push is rejected, wait a few seconds and run it again; never force,
  never commit anyone else's file; end the message with the two lines below).
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_011jynhSvvBnH65aoCm7crG5
  ```
- Final report (short, English): the files written, the words you missed, anything the checker could not read,
  any rule you decided.

## Lessons from files 02–05 (5 Dec 2026)
- New no-card words a sentence may use: Weihnachtsmarkt, Treppenhaus, Sportverein, Arbeitstag, Zugticket, Autofahrt,
  Nachtbus, Samstagabend, Hochzeitsfoto, Gartenarbeit, persisch, iranisch, Rückenschmerzen, Zahnschmerzen, Hotelzimmer,
  Sonnenbrille, Kochbuch, Deutschunterricht, Kaffeemaschine, Sonntagmorgen, Monatsmiete. New names: Frankreich, Spanien,
  Italien, Europa, Afrika, Asien, Amerika, Bayern, Alpen, Ostsee, Nordsee.
- No crime, weapon, war or death word as a wrong option (Waffe, Gewalt, Krieg, Gefängnis, tot, Tod): write `d:`.
  No nationality or «Ausländer» word as a wrong option either.
- For a profession or a person word, other professions often fit the sentence: give non-person nouns of the same
  gender and case (Vertrag, Lohn, Feierabend) or person words that surely cannot fit.
- n-declension nouns (Architekt, Kollege, Student, Präsident …) only in the nominative singular or the plural before 1238.
- No genitive attribute («die Ergebnisse der Untersuchung») before 946; use «von».
- The checker raises a few false grammar alarms («ohne Erfahrung einzustellen» as ohne … zu, «eins davon» as a da-word,
  «Erwachsen zu werden» as the passive): rewrite the sentence rather than argue.
- «Na ja», «vor allem» (card 1320), nouns made from language names (das Persische) are not readable: avoid them.

## Lessons from files 06–09 (5 Dec 2026)
- No wrong option is a word from a later card (the builder sometimes offers one): replace it with `d:`.
- «online» never goes into `d:`; the builder makes non-words from it.
- A separable verb in a gap often gets options without its prefix, which gives the answer away: write `d:` with
  other separable verbs in the same form. A zu-infinitive of a separable verb (abzuschicken) always needs `d:`.
- Participles used as adjectives (bezahlter, gebrochenes, recyceltem), «gar» alone, «linken», «erschrak» and some
  dative plurals (Granatäpfeln, Abgasen) are not readable: avoid them.
- Reading marks that were needed: `Pass{aufpassen} auf{aufpassen}`, `Mach{zumachen} … zu{zumachen}`, `fest{festhalten}`,
  `sicher{sicher-2}`, `Deutsch{Deutsch}` at a sentence start, `Junge{jung} Leute`, `Liebe{lieb} Zuschauer`.
- A list phrase with its own noun (Polizei rufen, Schlange stehen, Fortschritte machen) is found only when it stands
  whole; the single word's own block never uses that phrase.
- The checker's card numbers run about 55 higher than `de-b1-cards.tsv` because it counts the no-card words; the
  arrival numbers in this brief follow the card list.

## Lessons from files 10–13 (5 Dec 2026)
- Wrong options never: a malformed form («den Gedanke», «zuberitten»), a singular in a plural slot, an adjective used as
  a noun (Erwachsene, Fremde), «gesandt» for «gesendet», or a war, crime, punishment or flight word (Kampf, Strafe,
  Flucht, fliehen, stehlen, betrügen, bestrafen, jagen).
- `Vertrauen{Vertrauen}` at a sentence start (else the verb). «spazieren zu gehen» and «Autofahren» are not readable.
- Comparatives and superlatives before a noun («der schwerste Test») only from 1580; use «am schwersten» before that.
