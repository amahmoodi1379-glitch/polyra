# Content packs

Everything a learner studies, written by Claude for every level of both languages (owner, 18 Nov 2026:
DECISIONS.md). The files here are the source; the server loads them at start, through the panel's own
importers and checks, and publishes them. Since 3 Dec 2026 the panel makes and edits no content (owner):
everything about content, including which levels are open, is set here, and problems come back to Claude
from «خطاها», «گزارش‌های اشکال» and «سلامت محتوا» as text to fix in these files.

```
content/
  fr/                     one folder per language (fr, de)
    words/A1.tsv          the word list of a level, in teaching order
    words/A2.tsv …
    names.txt             proper names sentences may use, one per line (Marie, Paris)
    grammar/A1/01-etre.txt …   one grammar unit per file, in teaching order by file name
    sentences/A1/*.txt    the fill-the-gap sentences of the level's words
    texts/A1/01-im-cafe.txt …  listening and reading texts with their questions
    dialogues/A1/01-cafe.txt …  situational dialogues (PRD §8b.4)
    errorfix/B1/01-….txt …  find-the-mistake items, B1 and B2 (PRD §8b.5)
    writing/B1/01-….txt …   guided writing tasks, B1 and B2 (PRD §8b.6)
    phonics/01-….txt …    phonics lessons of the teacher's list (PRD §8), not tied to a level
    release.json          which levels learners can reach, and whether the language shows in the app
  reports.json            the learners' reports Claude settled, closed at the next start
```

## What a start does with a change (owner, 3 Dec 2026)

The server remembers what each item was loaded as (`content_pack_item`), so at every start:

- **A new item** comes in and is published when it is ready.
- **A changed item** is written onto what is already there: a word's meaning, a sentence's translation or wrong
  options, a unit's lesson or targets, a text's sentences or questions, a dialogue's turns. It keeps its row, so
  learners keep their progress, and the change log names it (`batch`). A changed sentence makes its audio again.
- **An item taken out of the files** is retired: a word with its targets, a unit with its targets, transforms and
  short translations, a table, a text, a dialogue, a find-the-mistake item, a writing task, a phonics lesson. A
  sentence of the sentence files loses its targets, and is retired too when no text, dialogue or unit uses it. A
  target, transform or short translation taken out of a unit's file is retired with the unit's next load. Put it
  back and the next start brings it back, with its row.
- Nothing is retired while the pack has an error (an item with an error is only left out of the pack), nor when more
  than a quarter of a language's items are missing at once (likely a broken file: «خطاها» says so).

An item is known by its key, so a change to the key is a new item and the old one is retired, and learners
start it again: a word's **code**, a unit's **code**, a text's or dialogue's **code**, a sentence's **text**, a
find-the-mistake item's **corrected sentence**, a writing task's **Persian prompt**, a phonics lesson's **label**.
Fix a word's spelling in its lemma and keep its code; give a renamed item a new key only when it is a new item.
The same sentence written in two levels is one sentence with the targets of both, loaded with the later level.

## Learners' reports: `content/reports.json`

«کپی همه تازه‌ها» on «گزارش‌های اشکال» gives each report with its `Report` number and `Reported` time. Once a
report is settled, list it here in the same change as the fix:

```json
{ "reports": [{ "id": 12, "reported": "2026-12-03T10:15:02.123Z", "outcome": "right", "note": "accepted «grande»" }] }
```

`outcome` is `right` (the learner was right: the fix also takes the answer they gave, and the app tells them
«حق با تو بود», takes the mistake out of their notebook and gives the step back), `fixed` (the content was
wrong, but the learner's answer was not right) or `rejected` (nothing to fix). The next start closes each open
report listed, after the content load; `reported` keeps another database's report with the same number from
being closed. Keep the entries: a report already closed is left as it is. `npm run content:check` checks the file.

## Open levels: `content/<language>/release.json`

```json
{ "open": ["A1", "A2", "B1"], "live": true }
```

`open` runs from the first level without a gap; `live` shows the language in the app (it needs the first level
open). The loader applies it at every server start (`src/server/content/packs/release.ts`): a level opens only when
its release checklist (PRD §13.5) has nothing blocking, and a level left out is closed. What stops a level goes to
«خطاها» under «پس‌زمینه» (`job content-release`), as do loaded items that could not be published
(`job content-publish`). Add a level here only in the PR that finishes it.

Conjugation tables are not written: the loader builds them from the open data (Lefff for French,
Morphy for German) for every verb and every tense of `conjugation.tenses.<language>`.

`npm run content:check` builds everything the way the server does and lists every error with its file and
line; a content PR needs it clean. `npm run content:load` loads it into a local database through the
panel's importers (what the server does at start; CONTENT_PACKS=off on the server turns that off).

## The A1 path: `content/<language>/path/` (PRD §8ج)

A learner from zero learns A1 as a path of short lessons. Folders and files give the order and the numbers:
`NN-unit/` is unit NN, `MM-lesson.txt` inside it is lesson MM, and a lesson's `code` must be
`<language>-uNN-lMM`. Beside the units:

- `release.json`: `{"testers": true, "live": false}` opens the path to testers and admins only, `live` to everyone;
  `"complete": true` once the path holds the whole of A1 (a learner who finished it then moves to the usual engine).
- `characters.txt`: `style: …` (the start of every picture prompt, so the scenes look like one book), then one person a
  line: `label | f or m | Persian name | how they look (English, for the prompt) | how the voice says the name`
  (the last cell only when the machine voice would misread it, e.g. German `Vanda`).
- `NN-unit/unit.txt`: `title:` and `can_do:` (Persian; «حالا می‌توانی …» is put before `can_do`).

A lesson file (`//` starts a comment):

```text
code: fr-u01-l01
title: یک قهوه، لطفاً!
can_do: سلام کنی، تشکر کنی و یک قهوه سفارش بدهی.

known:                                   // optional: words Persian has too, each «form | Persian»
taxi | تاکسی

scene: اولین صبح سارا در لیون. …          // where we are, in Persian
image: Morning inside a tiny cosy café …  // the picture's scene, in English
Serveur: Bonjour ! | سلام!                // «Label: line | Persian», 2 to 6 lines
Sara: Bonjour ! Un café, s'il vous plaît. | سلام! یک قهوه، لطفاً.
- Bonjour ! Un taxi, s'il vous plaît. | سلام! یک تاکسی، لطفاً.   // two wrong choices for the role play
- Merci ! Un hôtel, s'il vous plaît. | ممنون! یک هتل، لطفاً.
why: سارا در کافه است و قهوه می‌خواهد.    // why, after the wrong choices
role: Sara                               // the speaker the learner plays

new:                                     // 1 to 6 chunks: «word code | its sentence | Persian | use: … | tip: …»
bonjour | Bonjour ! | سلام! | use: bonjour یعنی «سلام». هر وقت به جایی می‌رسی … | tip: n آخرِ bon تقریباً شنیده نمی‌شود …

teaches:                                 // optional: small words without a card, «form | Persian | example | its Persian | note: …»
un | یک | Un café, s'il vous plaît. | یک قهوه، لطفاً. | note: un یعنی «یک». پیش از اسم چیزها می‌آید …

pattern: من هستم، تو هستی                 // optional: one small pattern, found by looking first
ask: این دو را بشنو. کدام «من» است و کدام «تو»؟
see: Je suis Sara. | من سارا هستم.
note: در فارسی می‌گوییم «من هستم» و «تو هستی». …   // one to five plain Persian lines, one idea each
row: je | suis | من ... هستم              // forms | Persian; the last form is coloured and asked, or star one: *une* | clé

practice:                                // 3 to 10 sentences the lesson's exercises are made from
Bonjour ! Un café, s'il vous plaît. | سلام! یک قهوه، لطفاً.
```

Nothing is asked before it is explained (owner, 6 Dec 2026). Every chunk has `use:`: what it means and when we say it, in
one or two plain, warm Persian sentences (the card shows it above the listening tip `tip:`). Every small word has an example
that writes it whole and a `note:` that says what it is and when it comes; the lesson shows it on its own card and asks a
gap question about it at once (M10), and the pattern is followed by up to two gap questions on its coloured part.

The 100% rule: every form a lesson writes was taught in it or before it (its chunks with their display, `known`,
`teaches`, the pattern's rows); names from `names.txt` and digits aside. A chunk is a word of the A1 list with a review
card. `npm run content:check` refuses a lesson that breaks a rule and names the form. The scene's picture is uploaded on
the panel's «تصویرها» with the prompt built from `style:`, `image:` and the people in the scene.

## Word lists: `content/<language>/words/<LEVEL>.tsv`

One word per line, **in teaching order** (the first line is taught first). UTF-8, cells separated by a
single tab. A first line starting with `lemma<TAB>` is a header; lines starting with `#` are notes (use
them for section headings such as `# family`); empty lines are skipped.

Seven fixed cells, always present (an empty cell is two tabs side by side):

| # | Cell | What it holds |
| --- | --- | --- |
| 1 | `lemma` | Dictionary form. French nouns without article; German nouns capitalised, without article; verbs in the infinitive; adjectives in the masculine singular. A phrase is written in full (`il y a`, `es gibt`). |
| 2 | `pos` | `noun verb adj adv prep pron det conj num interj phrase` |
| 3 | `gender` | Nouns only. French `m`, `f`, `mf` (both, *un/une élève*); German `der`, `die`, `das`. Empty for other parts of speech. |
| 4 | `plural` | Nouns. German: required for every noun that has a plural (`Tische`). French: only when irregular (`yeux`, `chevaux`), else empty. |
| 5 | `meaning_fa` | Up to three simple Persian equivalents of the **one** sense taught at this level, separated by «، ». Persian letters (ی and ک), half-spaces where Persian needs them. |
| 6 | `concept_fa` | One short Persian concept label. Words that mean the same (*voiture*, *bagnole*) share it exactly; otherwise unique within the language. A label may name the word to tell senses apart («nous: ما»). |
| 7 | `topic` | One of the topics below. Wrong options of fill-the-gap sentences are taken from words of the same topic and part of speech, so choose the topic a learner would file the word under. |

Then any of these optional `key:value` cells, in any order:

| Key | Value |
| --- | --- |
| `code` | Only when two words share a lemma: `livre-m` / `livre-f`, `des-contr`, a second sense `glace-2`. Default: the lemma. |
| `sense_of` | For a second sense: the code of the first (`glace-2` … `sense_of:glace`). It may not be of a higher level. |
| `number` | Nouns: `pl_only` (*les gens*, *die Leute*) or `sg_only` (no plural in use: *die Milch*, *le courage*; the plural cell stays empty). |
| `register` | `familier`, `argot` or `formal` (default `standard`). A colloquial word needs a standard word with the same `concept_fa`. |
| `mastery` | `recognize` for a B1/B2 word a learner only needs to understand; default `produce` (always produce at A1 and A2). |
| `no_card:1` | Function words taught in grammar lessons only (articles, *de*, *et*, *à*, *zu* …). They never get a word card. |
| `family` | A closed set, one target-language word shared by all members: `couleur`, `jour`, `mois`, `Farbe`, `Zahl` … |
| `parts` | Phrases: the codes of the content words that build it, space-separated (`parts:avoir faim`). Each must be in the lists at this level or lower. |
| `homophones` | Common words of this level or lower pronounced exactly the same, comma-separated (`homophones:vert,verre,vers`). |
| `note` | Persian note, only for a false friend, a mistake Persian speakers typically make, or a real link with Persian (a loanword Persian uses, a word that came from Persian, a well-known cognate: owner, 27 Nov 2026), never a guessed one. |
| `coll` | Up to three common collocations: `coll:en voiture → با ماشین ; prendre la voiture → ماشین برداشتن`. Every word in them must be of this level or lower. |
| `checked` | A checker warning you looked at and the word is right anyway: `checked:gender`, `checked:plural`, `checked:level` (comma-separated). |

Examples (tabs shown as `⇥`):

```
lemma⇥pos⇥gender⇥plural⇥meaning_fa⇥concept_fa⇥topic
# family
mère⇥noun⇥f⇥⇥مادر⇥مادر⇥family⇥family:famille
œil⇥noun⇥m⇥yeux⇥چشم⇥چشم⇥body
manger⇥verb⇥⇥⇥خوردن⇥خوردن⇥food⇥coll:manger au restaurant → در رستوران غذا خوردن
avoir faim⇥phrase⇥⇥⇥گرسنه بودن⇥گرسنگی⇥food⇥parts:avoir faim
le⇥det⇥⇥⇥حرف تعریف معین (مذکر)⇥حرف تعریف معین⇥function⇥no_card:1
Milch⇥noun⇥die⇥⇥شیر (نوشیدنی)⇥شیر⇥drink⇥number:sg_only
```

### Topics

`function people family body health food drink home city transport travel shopping clothes work
education time numbers colors weather nature animals leisure media feelings character actions qualities
space abstract society economy science culture` (definitions in `src/server/content/packs/words.ts`).

### Levels and order (how the lists are built)

- **Level** combines three signals: the frequency rank (`data/frequency`; vocabulary-size studies put A1
  inside the first 1,000–1,500 words and A2 inside 2,500: Milton 2010), the CEFR themes and can-do
  statements of the level (Council of Europe 2001, 2020), and need: a word the level's grammar lessons,
  texts and dialogues cannot do without belongs there. The checker warns when a word is far rarer than its
  level or too common for B1 and above; mark `checked:level` only with a reason.
- **No word twice**: a word is taught at its lowest level; a later level may add a *new sense* (`code`,
  `sense_of`).
- **Teaching order** inside a level: the words needed to make sentences come first (pronouns, *être/sein*,
  *avoir/haben*, articles as `no_card`, the commonest verbs and nouns), then topic by topic, frequent words
  before rare ones. Sentences for a word may use only words taught before it (and `no_card` words), so a
  word that early sentences need must come early.
- **Meanings** are the sense used at this level, checked against a dictionary; gender and plural are checked
  against the open lexicons in `data/lexicon` (every disagreement is a warning to resolve).

### Checking

```
npm run content:words -- fr            # or de; both when left out
npm run content:words -- de --warnings --missing=300
```

It runs every rule of the panel's word import, reports errors (a word with an error is not loaded) and
warnings, the size of each level against its target (`targets.<language>` in the general settings),
parts of speech, topics, frequency ranks, the coverage of the most frequent words, and the most frequent
lemmas the lists leave out (for German the frequency list holds word forms, so inflected forms show up
there too).

## Sentences: `content/<language>/sentences/<LEVEL>/*.txt`

The fill-the-gap sentences of the level's words (PRD §5.5, §14.4). Write only the sentence, its gap and the
Persian translation; the builder finds the word of every token (with the open lexicons and Morphy), writes
the Persian meanings from the word lists, and makes three wrong options.

```
// a comment
# voiture
La [voiture] est petite. | ماشین کوچک است.
J'ai une [voiture]. | من یک ماشین دارم.
Il lave sa [voiture] le samedi. | او شنبه‌ها ماشینش را می‌شوید. | d: maison, table, chaise | ok: auto
# manger
Je [mange] une pomme. | من یک سیب می‌خورم.
```

- `# code` starts a word's block (the word's code: its lemma unless the list gives `code:`). Each line is one
  sentence with exactly one `[gap]` holding a form of that word, a bar, the Persian translation, and optional
  cells: `d: a, b, c` three wrong options (else made automatically), `ok: x, y` other right answers,
  `tts: …` the text the machine voice reads instead.
- **Known words only (the usable-sentence rule, PRD §13.11).** Every other word must be taught before the
  block's word: a lower level, earlier in the list, or a function word with `no_card`. The first 30 card
  words of a language count as known among themselves. The checker names any word that comes too late.
- **Wrong options.** For a conjugated verb: other forms of the same verb, with the infinitive as hint (a form
  that is also a participle, «fait», is read as finite unless avoir/être or haben/sein comes before it). For a
  conjugated verb phrase: the phrase with other forms of its verb (`Je [suis d'accord].` gets «es d'accord,
  est d'accord, sommes d'accord», hint «(être d'accord)»). For anything else: other words of the same part of speech and topic in the same form (gender and number of a
  noun, agreement of an adjective), never a synonym, a homophone, a word already in the sentence, or a form
  the word before rules out (`l'` + consonant). When the checker says it cannot find three, write `d:`.
- **Reading the words.** A form that could be two words is read from its neighbours (French «la» before a
  verb is the pronoun; German capitals are nouns). When the reading is still wrong, name the word:
  `Il [ferme]{fermer} la porte.` or `word{code}` anywhere in the sentence. A separable German verb is found
  whole (`Ich [stehe] um sieben Uhr auf.`).
- **Phrases.** A phrase of the lists is found with its verb in any form and an elided word for its full form
  (`J'[ai besoin d']eau.`, `Il [fait froid].`), German also with the verb first (`Ich [habe Hunger].`,
  `Gibt es …`), and a noun of several words in its plural (`les [pommes de terre]`). Outside the gap it may
  be split by other words of its clause (`Je n'ai pas faim.`, `Hast du morgen Zeit?`); a gap holds it whole.
- **A word's meaning in the sentence.** A learner who touches a word sees its meaning in this sentence (owner, 5 Dec
  2026): of the word's meanings in the list (`à` «به، در»), the app shows the one the Persian translation uses
  («Montréal est au Canada. | مونترال در کاناداست.» shows «در»), and all of them when the translation has none or two
  words claim the same one. When that is not the meaning here, name it after the word: `au{=در}`, `[au]{=در}`, with a
  code `{à=در}`. The meaning is Persian; it is the one place a function word with no Persian twin can say so
  (`de{=ـِ}`, `de{=(بعد از مقدار، ترجمه نمی‌شود)}`). Writing the word's first meaning is the same as no mark.
- Names come from `names.txt`; numbers in digits are numbers. A sentence written for two words (the same text
  in two blocks, same translation) becomes one sentence with two targets.
- **Grammar before its lesson.** A sentence may use only grammar the learner has met by then, apart from
  set chunks (*Wie geht es dir?*, *je m'appelle*). `npm run content:check -- --timing` lists the word sentences
  that use a marked grammar point (war/hatte, mir/dir, modal verbs, mit dem, du pain, passé composé …) before the
  unit that teaches it, estimated from the engine's pace (`src/server/content/packs/timing.ts`). Keep the list short.
- 5 to 8 sentences per card word (`publish.word_min_targets` is 5), each a different situation, short at A1
  (4 to 8 words), natural, with the Persian a learner would say.

## Grammar units: `content/<language>/grammar/<LEVEL>/NN-name.txt`

One unit per file (PRD §6, §14.6); file names give the teaching order within a level, and the unit code is
unique across the language.

```
code: fr-a1-etre-present
title: فعل être در زمان حال
scope: je suis، tu es، il est، nous sommes، vous êtes، ils sont
can_do: می‌توانی بگویی کی هستی و حالت چطور است.
rule: être یعنی «بودن» و بی‌قاعده است: je suis، tu es، il est …
mistake: فارسی‌زبان‌ها گاهی می‌گویند «je es»؛ درست: je suis.
tables: présent | être
lesson:
… the Persian lesson, any number of lines (blank lines are kept) …
table:
ضمیر | être
je | suis
sets:
مذکر: le père, le livre
examples:
Je suis étudiant. | من دانشجو هستم.
targets:
Je [suis] content. | من خوشحالم. | d: es, est, sommes | hint: (être)
Nous [sommes] à Paris et vous [êtes] à Lyon. | ما در پاریس هستیم و شما در لیون. | d: sont, êtes, suis / sommes, es, sont
transforms:
Je suis content. => Nous sommes contents. ; Nous sommes contentes. | جمله را با nous بنویس.
translations:
من خسته‌ام. => Je suis fatigué. ; Je suis fatiguée.
```

- Headers `code`, `title`, `scope`, `rule`, `mistake` and a `lesson` are required; `can_do` is shown at the
  end of the unit. `table` and `sets` are optional.
- `examples` (at least 3) have no gap. `targets` have one or two `[gaps]`: `d:` three wrong options per gap
  (the gaps apart with « / »), `ok:` other right answers per gap, `hint:`, and `full:` other right word
  orders of the whole sentence (« ; »). A unit needs 30 targets to be published (`publish.unit_min_targets`).
- `transforms`: «source => output ; other right output | Persian instruction». `translations`: «Persian
  sentence => right answer ; other right answer». Eight translations per unit (`prompt.grammar_counts`, PRD §8b.7),
  each with **every** right answer a learner may type, since a typed answer must match one: nous and on, both
  genders where the Persian does not say, the question forms, the other right German word orders. Every « ; »
  starts another answer, so a sentence with a « ; » inside is written with a comma, and no answer is written twice.
- A unit loads whole: a change anywhere in its file (a new short translation, a fixed answer) loads the unit again at
  the next start, and what its file no longer has is retired.
- Every word of the unit must be of its level or lower and in the word lists.
- `tables: <tense>` makes this unit the home of that tense's conjugation tables (the tense as written in
  `conjugation.tenses.<language>`). `tables: <tense> | <class>` claims one class of verbs: a verb's lemma
  (`être`), or `irregular`, `reflexive`, `aux-etre` (French: also `er`, `ir`) and `regular`, `irregular`,
  `modal`, `separable`, `reflexive`, `aux-sein` (German). The most specific unit at or below the table's
  level wins. Once a level has grammar, every tense of that level needs a unit.
- Review cards (`review_card`) go to a verb whose forms in that tense leave its group's pattern and to the
  first verb of each regular group as its sample.

## Texts: `content/<language>/texts/<LEVEL>/NN-name.txt`

One listening and reading text per file (PRD §7.1–§7.4, P-T); file names give the order. Band and length come
from `prompt.text_level_bands` and `prompt.text_bands` (A1: band 1, 30 to 60 words; A2: bands 1 and 2, the second
60 to 120 words, named with a `band: 2` header; without it a text takes its level's first band); the kind is one of
the band's `prompt.text_kinds`. Every word must be of the text's level or lower. Format and an example: the comment at the
top of `src/server/content/packs/texts.ts` and `content/de/texts/A1/01-im-cafe.txt`. Questions are one JSON object
per line in the P-T shape, two to eight per set; the loader imports them through the panel's text importer.

- **Spread along the teaching order.** A learner gets a new text only once `text.known_share` (95%) of its words
  are known, so a text built from late words waits until those words are taught. Follow `prompt.first_texts`:
  the first three A1 texts are short dialogues from the first 40 card words, the next seven from the first 100,
  the next ten from the first 200, and the rest use the whole level, spread over it rather than all at its end.
  `npm run content:check -- fr --texts` lists each text's length and its deepest card word (its position in the
  teaching order). Numbers in digits cost nothing; give the machine voice a `tts:` with them written out.
- **Dialogues** have two speakers, `A` and `B` (the machine voice gives the second one the second voice).
- **Voices fit the people.** French's first machine voice is a woman's and its second a man's; German's first is a
  man's and its second a woman's (`src/lib/audio/voices.ts`). The person who speaks first in a dialogue or phone
  call gets the first voice, so make that person of the first voice's sex whenever the text shows it (a name,
  Madame or Herr, a gendered form). A text without speakers is read in the first voice: a voice message comes from
  a person of that sex. Emails, schedules, menus, ads and announcements are read by a narrator: any writer.
- **Placement.** Four texts of each level have `placement: yes` (`prompt.placement_texts`, PRD §11.2), taken from
  the later half of the level, with at least four questions in `reading A` and `listening A`.
- **Questions.** In band 1: `mcq`, `tf`, `order` (four or five items, `correct_order` lists the item indexes in the
  right order), `match` and `find` for reading; `mcq`, `tf`, `order`, `num` and `dict` for listening. A dictated
  sentence has no digits. `explanation_fa` quotes the text, with enough Persian around the quote to pass the
  Persian-field check.

## Situational dialogues: `content/<language>/dialogues/<LEVEL>/NN-name.txt`

One dialogue per file (PRD §8b.4, P-D); file names give the order. The other person's line (speaker `B`), then the
learner's three choices: `+` the one right in this situation, `-` the two that are surely wrong, then `why:`.

```
code: fr-a1-d001
title: سفارش در کافه
situation: در یک کافه هستی. گارسون سفارشت را می‌پرسد.
turns:
B: Bonjour ! Vous voulez quelque chose ? | سلام! چیزی میل دارید؟
+ Oui, un café, s'il vous plaît. | بله، یک قهوه، لطفاً.
- Oui, je suis un café. | بله، من یک قهوه هستم.
- Salut ! Tu as un café ? | سلام! قهوه داری؟
why: «Oui, un café, s'il vous plaît» سفارش مؤدبانه است …
```

- 5 to 8 turns. The code is `<language>-<level>-dNNN`, unique in the language.
- The other person's lines are read in the second voice (French a man's, German a woman's) and the learner's
  choices in the first: when the text shows the other person's sex (la boulangère, der Kellner), it should fit.
- A wrong choice is wrong by grammar, meaning or tone (tu/du with a stranger, a goodbye as a greeting) and never
  right in another reading. Every choice is also heard, so a wrong one must **sound** different from the right one:
  «je vient» or «deux croissant» are not wrong choices, «je va», «la lait» or «un glace» are.
- Choices are shown in the order written: move the right one between turns (the checker refuses a dialogue that
  keeps it in one place). A wrong form that is no form of any word names its word: `gegesst{essen}`.
- Words: a learner meets a new dialogue once `known.threshold` (90%) of its words are known, after
  `gate.dialogue_words` words. The first A1 dialogues use the first 200 words or so (PRD §14.9); the A1 situations
  that need their own words (shop, bus, hotel, restaurant) use the whole level (DECISIONS.md, 26 Nov 2026).
  `--texts` lists each dialogue's deepest card word too.

## Find the mistake: `content/<language>/errorfix/<LEVEL>/NN-name.txt`

Short texts with two or three real mistakes of Persian speakers (PRD §8b.5, P-E), for B1 and B2
(`targets.<language>`: 60 per level). Several items per file, a blank line between them:

```
units: fr-a1-passe-compose-avoir, fr-a1-possessifs-2
text: Hier, nous {{sommes|avons}} mangé au restaurant avec {{notre|nos}} amis.
fa: دیروز با دوستانمان در رستوران غذا خوردیم.
why: manger در گذشته با avoir می‌آید، نه être.
why: amis جمع است، پس صفت ملکی nos است، نه notre.
```

- Two to five natural sentences on one everyday subject; two or three mistakes, each one word, `{{wrong|right}}`,
  each with exactly one right correction, and one `why:` per mistake in their order. Apart from the marks the
  text is flawless. A mark never changes the word before it (no `je {{suis|ai}}`, which needs `j'ai`).
- `units`: the grammar units the mistakes belong to, of this level or below. The corrected text uses words of its
  level or lower; `{code}` after a word (also right after a mark) names a word read wrongly.

## Guided writing: `content/<language>/writing/<LEVEL>/NN-name.txt`

One task per file (PRD §8b.6, P-WR), for B1 and B2 (20 per level):

```
prompt: برای دوستت ایمیل بنویس و آخر هفته‌ات را تعریف کن.
words: 60-120
checklist:
- دست‌کم دو فعل در passé composé
- یک جمله با parce que
- یک سؤال از دوستت در آخر
phrases:
Ce week-end, je suis allé(e)… | این آخر هفته رفتم…
C'était très agréable. | خیلی خوشایند بود.
Et toi, qu'est-ce que tu as fait ? | تو چه کار کردی؟
Bises | می‌بوسمت (پایان نامه دوستانه)
model:
Salut Léa ! Ce week-end, je suis allée à la campagne …
model_fa:
سلام لئا! این آخر هفته به روستا رفتم …
```

- `words` lies inside `prompt.writing_words` of the level (B1 60–120, B2 150–250); 3 to 5 checklist items a learner
  can check alone («دست‌کم دو فعل در گذشته», not «متن خوب بنویس»); 4 to 6 useful phrases; the model answer has a
  word count inside `words`, ticks every checklist item and uses only words of its level or lower.

## Phonics lessons: `content/<language>/phonics/NN-name.txt`

One lesson per file (PRD §8, P-H). `label` and `kind` are exactly an entry of `phonics.lessons.<language>`, which
gives the lesson its place; the language's lessons load with its first level.

```
label: u و ou
kind: contrast
graphemes: u, û, ou, où
tip:
u فرانسوی در فارسی نیست: لب‌ها را برای «او» گرد کن، ولی زبان را جای «ای» نگه دار …
words:
tu | تو | tou, teu
pairs:
tu | tout | تو | همه
sentences:
Les enfants jouent. | 0
```

- `contrast`: 6 to 10 words and at least 5 pairs, the lesson's sound first (`a`) and the sound Persian speakers
  confuse it with second (`b`). `rule`: 8 to 12 words. `liaison`: at least 8 sentences, each with the indexes
  (from 0, words split at spaces) of the words a liaison follows; obligatory liaisons only.
- Every word has two wrong spellings in the language's own letters. P1 plays the word and offers its spelling and
  the two wrong ones, so a wrong spelling is never another real word said the same way (vert/verre); in a
  contrast lesson it shows the confused sound (tu → tou).
- The tip says in at most three sentences where tongue and lips go, against the nearest Persian sound, or the
  reading rule with an example; it never spells a pronunciation in Persian letters.
