# French A1 path: plan for units 2 to 20

Status: plan for writers (6 Dec 2026). Unit 1 (`content/fr/path/01-salut-lyon/`) is written and approved in direction; this file plans
units 2 to 20. One writer turns one unit into lesson files (`content/README.md`, «The A1 path»). Source: PRD §8ج, the A1 word list
`content/fr/words/A1.tsv`, the old grammar units `content/fr/grammar/A1/` and the A1 texts and dialogues. Nothing here is final French text:
the quoted lines in the scenes are a starting point, and `npm run content:check` is the judge of the 100% rule.

**In numbers:** 20 units (unit 1 + 19 new), 156 lessons (148 new), 654 chunks (632 new), 4.3 new chunks per lesson on average (never more than 6). Of the 657 card words of A1.tsv, 654 become chunks; 3 are left to the usual engine with a reason (section 4a). All 36 old grammar units are covered (section 4b).

## 1. Principles

- **One new idea per lesson.** A lesson has 1 to 6 chunks (3 to 5 in almost all of them) and at most one pattern. The pattern is the lesson's one grammar idea; when a lesson has no pattern, its idea is carried by its chunks and small words. Grammar-heavy lessons get fewer chunks (unit 20 has 1 to 3), vocabulary lessons more (numbers, months, colours: 5 or 6, because they come as a closed set and are easy to picture).
- **Explain first, then ask; build only on what is known.** Every lesson is written for someone who knows only the lessons before it. The plan never uses a form before the lesson that teaches it; I checked every French line quoted in the scenes below against the forms taught so far (chunks, small words, pattern rows, unit 1) with a script, and fixed every gap.
- **What a chunk teaches, and what it does not.** A chunk teaches exactly its dictionary form: a verb chunk teaches the infinitive (`habiter`), not `habite`; a noun chunk teaches the singular (`livre`) and is shown with `un`/`une` (or `les` for plural-only nouns), so `une` (fr-u02-l02) and `les` (fr-u02-l06) come before any feminine or plural-only noun chunk. Every other form a lesson writes (a verb's person forms, a plural, a feminine adjective, `l'`, `d'`, `au`…) must be a row of a pattern table or a small word. So for every verb the plan gives the person forms as pattern rows, and where a lesson's pattern is about something else, it lists the extra forms under «small words» as «forms of …». A writer who needs one more form adds it under `teaches:` (one card and one gap question each, so keep them few) or rewrites the line.
- **A chunk's sentence holds the chunk as written.** `à côté de` needs a sentence with «à côté de la poste», not «à côté du cinéma»; `faire les courses` needs «Je vais faire les courses» or «Je fais les courses».
- **One story: Sara's first year in Lyon,** from the September morning of unit 1 to the end-of-year party in June. Each unit is one situation of that year and teaches what she needs in it: her room, the first class, a phone number, the café and the bakery, her quarter, the city, the timetable, a call with her family, weekends, the seasons, an ordinary day, shopping, a restaurant, the second term, a new flat, a part-time job, a flu, a trip, and finally telling the past. The situations of the old A1 texts and dialogues (café, bakery, supermarket, bus stop, market, hotel, restaurant, phone, time, doctor, station, airport, flat, clothes, weekend) all appear.
- **Spiral, not blocks.** A grammar point arrives first as a fixed chunk or one small step and later as a full table, and each later lesson re-uses earlier ones in its scene and practice sentences: `je suis` (unit 1) → `il/elle est` (fr-u02-l03) → the full table of `être` (fr-u03-l02); `je voudrais` (fr-u05-l01) → `vouloir` (fr-u14-l01); `je ne comprends pas` (fr-u07-l08) → `prendre` (fr-u12-l02) → `apprendre` (fr-u15-l05); `enchantée` (spelling only, unit 1) → `petite` (fr-u02-l05) → nationalities → the special feminines → colours. Exercises M3 and M5 bring back earlier scenes on their own.
- **Numbers, time and days early and spread out:** 0–16 in unit 4, 20–60 in unit 5, the clock and the days in unit 8, the months and dates in unit 11, 70–1000 in unit 13, ordinals in units 11 and 16. Until a number is taught, writers write it in digits (digits are exempt from the 100% rule).
- **Verbs as they are needed.** Survival chunks first (`je voudrais`, `s'il te plaît`, `je ne comprends pas`), then each verb's table in the lesson where Sara needs it, in the order of the old grammar units where it makes sense. The futur proche (`je vais` + infinitive, unit 10) comes before most irregular verb tables on purpose: it lets learners use every infinitive they know without new forms.
- **No grammar words.** Patterns are written as PRD §8ج.9 asks: Persian first, a discovery question, one to five short lines, a table whose every row has sound. Terms like «مصدر» appear only underlined with their one-line explanation.
- **People.** The friends of unit 1 stay: Léo, Hugo, Inès, Nathan, Chloé, Madame Roux and the Serveur. I propose seven new recurring people (decision D4): **Monsieur Dubois** (Sara's French teacher, units 3 and 15), **Emma** (an English classmate from London, Sara's partner in class), **Maryam** (Sara's mother, on video calls from Tehran), **Reza** (her younger brother, visits in unit 19), and three service people as labels like `Serveur`: **Boulangère** (the baker on Sara's street), **Vendeur** (phone shop, market stall and clothes shop), **Médecin** (the doctor in unit 18). All their names are already in `names.txt`; they need a line in `characters.txt` with a look for the image prompts.
- **Unit size.** 6 to 10 lessons (here 6 to 9). The last lesson of a unit pulls the unit together; it still teaches something new so it is never a pure test.

How to read section 3: **chunks** are word codes of A1.tsv (the code column where a word has one, e.g. `café-2`, `temps-2`, `un-num`, `orange-adj`, `français-noun`); **small words** go under `teaches:`; **pattern** gives the Persian title and the rows as `forms | forms` (the Persian of each row is the writer's); **grammar** names the old units (`content/fr/grammar/A1/NN-…`) the lesson covers in whole or in part. The file name of each lesson is given after its code.

## 2. Units

| # | Folder | Title | حالا می‌توانی … | Situation | Lessons | Chunks |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `01-salut-lyon` | سلام، لیون! | سلام و خداحافظی کنی، خودت را معرفی کنی، اسم و حال کسی را بپرسی و یک قهوه سفارش بدهی. | Sara's first days: café, residence, neighbours (written) | 8 | 22 |
| 2 | `02-ma-chambre` | اتاق من | چیزهای دور و برت را نام ببری، بگویی کجا هستند و بپرسی «این ... است؟». | Sara's first days in her room at the student residence; Léo, Hugo, Inès, Chloé and Madame Roux drop by. | 8 | 34 |
| 3 | `03-premier-cours` | کلاس اول | بگویی اهل کجایی و چه زبانی حرف می‌زنی، و هم‌کلاسی‌ها و استادت را بشناسی. | Sara's first week at the French course of the university: Monsieur Dubois the teacher, Emma her English classmate, Léo and Inès after class. | 8 | 35 |
| 4 | `04-les-nombres` | عددها و سن | تا شانزده بشمری، شماره تلفنت و سنت را بگویی و بگویی چه داری و چه نداری. | Sara gets a French phone number, swaps numbers with friends, learns everyone's age and shows the residence to Emma. | 8 | 38 |
| 5 | `05-au-cafe` | کافه و نانوایی | در کافه و نانوایی مؤدبانه چیزی بخواهی، قیمت را بپرسی و بپردازی، و بگویی چه می‌خوری و می‌نوشی. | Sara's café by the river, the bakery on her street and breakfast in the residence kitchen. | 8 | 39 |
| 6 | `06-ma-vie` | زندگی‌ام در لیون | بگویی کجا زندگی می‌کنی، چه دوست داری و چه کار می‌کنی، و از دیگران سؤال کنی. | Sara's everyday life in Lyon: her street and quarter, likes and dislikes, studies, and an evening invitation. | 8 | 33 |
| 7 | `07-en-ville` | در شهر | در شهر راهت را پیدا کنی، بپرسی جایی کجاست، راه را بفهمی و بگویی کجا می‌روی. | Sara explores Lyon: the bank, the post office, the market, the metro, and gets lost once. | 8 | 37 |
| 8 | `08-quelle-heure` | ساعت و روزها | ساعت را بپرسی و بگویی، از روزهای هفته حرف بزنی، قرار بگذاری و بگویی چقدر وقت‌ها کاری را می‌کنی. | Sara's timetable: classes, a doctor's appointment, being late, and the rhythm of the week. | 8 | 39 |
| 9 | `09-ma-famille` | خانواده‌ام | خانواده‌ات را معرفی کنی، بگویی چه کسی مال کیست، آدم‌ها را توصیف کنی و دو نفر را مقایسه کنی. | A video call with Sara's family in Tehran (Maryam her mother, Reza her brother), then Sara shows family photos to Inès. | 8 | 40 |
| 10 | `10-ce-week-end` | برنامهٔ آخر هفته | بگویی می‌خواهی چه کار کنی، کسی را دعوت کنی، پیشنهاد را قبول یا رد کنی و از سرگرمی‌هایت بگویی. | Weekends with the residence friends: sport, a film, music, a music night in old Lyon and the first holiday plans. | 8 | 32 |
| 11 | `11-quel-temps` | هوا و فصل‌ها | از هوا حرف بزنی، فصل‌ها و ماه‌ها را بگویی و بگویی تولدت کی است. | Lyon through the seasons: sun, rain, the first snow, a walk in the park and Sara's birthday. | 8 | 40 |
| 12 | `12-ma-journee` | روز من | روز معمولی‌ات را از صبح تا شب، به ترتیب، تعریف کنی. | One ordinary day of Sara, from the alarm clock to bed, told to Emma and to her mother. | 8 | 36 |
| 13 | `13-les-courses` | خرید | در بازار و مغازه خرید کنی، لباس انتخاب کنی، رنگ‌ها را بگویی و بپرسی «کدام؟». | Sara shops for food at the Saint-Antoine market and the supermarket, then buys warm clothes for her first winter with Chloé. | 9 | 46 |
| 14 | `14-au-restaurant` | رستوران و مهمانی | در رستوران میز رزرو کنی، غذا سفارش بدهی و صورت‌حساب بخواهی، و بگویی چه می‌خواهی، چه می‌توانی و چه باید بکنی. | Sara's first French restaurant with Chloé and Emma, then an Iranian dinner Sara cooks for the residence friends. | 7 | 29 |
| 15 | `15-en-classe` | سر کلاس | در کلاس سؤال کنی و جواب بدهی، بگویی چه بلدی و چه کسی را می‌شناسی، و دستور ساده بدهی و بفهمی. | The second term of Sara's French course with Monsieur Dubois and Emma: reading, writing, a test and helping each other. | 8 | 31 |
| 16 | `16-nouvel-appartement` | خانهٔ تازه | خانه و اتاق‌هایش را توصیف کنی، بگویی چه چیزی کجاست و از همسایه‌ها و کارهای خانه بگویی. | Chloé needs a flatmate; Sara visits the flat, moves in, meets the neighbours and shows the new home to her family. | 7 | 27 |
| 17 | `17-telephone-travail` | تلفن و کار | تلفن بزنی و جواب بدهی، پیام و ایمیل بفرستی، از شغل‌ها بگویی و برای یک کار پاره‌وقت درخواست بدهی. | Sara looks for a part-time job: calls, e-mails, job ads, and a trial day as a waitress in the café of unit 1. | 8 | 30 |
| 18 | `18-chez-le-medecin` | پیش دکتر | بگویی کجایت درد می‌کند، وقت دکتر بگیری، توصیه‌ها را بفهمی و دارو بخری. | Sara catches a winter flu: the doctor, the pharmacy, staying in bed, and friends who look after her. | 6 | 24 |
| 19 | `19-en-voyage` | سفر | بلیت بخری، در ایستگاه و فرودگاه راهت را پیدا کنی و از شهرها و کشورها بگویی. | Spring holidays: Sara travels by train to Paris and the sea with Emma, and plans a trip to the mountains; her brother Reza flies in. | 6 | 25 |
| 20 | `20-souvenirs` | آن روزها | بگویی دیروز، آخر هفته و در سفر چه کردی، کجا رفتی و کی برگشتی. | June, the end of Sara's first year: on Monday mornings the friends tell their weekends, Sara writes to her mother about Reza's visit, and the year ends with a party. | 9 | 17 |

## 3. Units and lessons

### Unit 2: اتاق من (`02-ma-chambre`)

- `unit.txt`: `title: اتاق من` · `can_do: چیزهای دور و برت را نام ببری، بگویی کجا هستند و بپرسی «این ... است؟».`
- Situation: Sara's first days in her room at the student residence; Léo, Hugo, Inès, Chloé and Madame Roux drop by.

**fr-u02-l01 · این یک کتاب است؟** (`01-c-est-un-livre.txt`)
- Scene: Hugo carries in a box the last student left; Sara holds things up: «C'est un livre ?» «Oui, c'est ça !»
- Chunks (4): `livre`, `stylo`, `sac`, `c'est ça`
- Small words: `c'est` (این ... است / این ... است؟)
- Pattern: none
- Grammar: 31 `c-est-il-est`, 02 `un-une`

**fr-u02-l02 · un یا une؟** (`02-un-ou-une.txt`)
- Scene: Léo helps Sara unpack a second box: «Une clé ! Une lampe ! Un stylo !» Sara: «Une chaise ? Non, une table !»
- Chunks (4): `clé`, `lampe`, `chaise`, `table`
- Small words: `une` (یک، پیش از اسم مؤنث)
- Pattern: هر اسم یا مذکر است یا مؤنث — rows: `un | livre` · `un | sac` · `une | clé` · `une | lampe`
- Grammar: 02 `un-une`

**fr-u02-l03 · لئو کجاست؟** (`03-il-est-ou.txt`)
- Scene: Sara knocks on Léo's door; Inès, in the corridor: «Léo ? Il est là !» Sara: «Chloé ?» «Elle est ici !» Sara: «Où ?» «Ici !»
- Chunks (4): `où`, `ici`, `là`, `ami`
- Small words: none
- Pattern: او: il و elle — rows: `il | est` · `elle | est`
- Grammar: 01 `etre`

**fr-u02-l04 · کلید روی میز است** (`04-sur-la-table.txt`)
- Scene: Sara cannot find her key; Hugo laughs: «La clé ? Elle est sur la table !»
- Chunks (4): `sur`, `sous`, `dans`, `porte`
- Small words: none
- Pattern: un و le: «یک کلید» و «همان کلید» — rows: `un | livre` · `le | livre` · `une | clé` · `la | clé`
- Grammar: 03 `le-la`, 35 `prepositions-lieu`

**fr-u02-l05 · کوچک یا بزرگ؟** (`05-petit-ou-grand.txt`)
- Scene: Chloé visits the room: «La chambre est petite !» Sara: «Oui. Et le lit ? Le lit est grand !» Chloé looks at the fenêtre: «Et la fenêtre est grande !»
- Chunks (5): `chambre`, `lit`, `fenêtre`, `grand`, `petit`
- Small words: `et` (و)
- Pattern: صفت برای اسم مؤنث یک e می‌گیرد — rows: `le | lit | est | petit` · `la | chambre | est | petite` · `le | lit | est | grand` · `la | fenêtre | est | grande`
- Grammar: 29 `adjectifs-accord`

**fr-u02-l06 · این همه کتاب!** (`06-des-livres.txt`)
- Scene: Hugo drops a heavy box on the floor: «Des livres et des cahiers pour Sara !» Sara: «Et des crayons ! Merci !»
- Chunks (4): `pour`, `cahier`, `crayon`, `chose`
- Small words: none
- Pattern: جمع: les و des، و یک s که خوانده نمی‌شود — rows: `un | livre | des | livres` · `une | clé | des | clés` · `un | cahier | des | cahiers` · `le | crayon | les | crayons` · `la | chaise | les | chaises`
- Grammar: 04 `pluriel`

**fr-u02-l07 · خیلی ممنون!** (`07-merci-beaucoup.txt`)
- Scene: Madame Roux knocks with a small lamp as a welcome gift: «Bienvenue ! Voici une lampe pour vous.» «Merci beaucoup, madame !» «De rien !»
- Chunks (5): `voici`, `voilà`, `beaucoup`, `de rien`, `bienvenue`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u02-l08 · دانشگاه کجاست؟** (`08-l-universite.txt`)
- Scene: Evening; Sara asks Léo: «L'université, c'est où ?» «C'est là ! Et l'école est ici.»
- Chunks (4): `université`, `école`, `hôtel`, `ville`
- Small words: none
- Pattern: le و la پیش از صدادار: l' — rows: `le | livre` · `l' | hôtel` · `la | chambre` · `l' | université` · `l' | école`
- Grammar: 03 `le-la`

### Unit 3: کلاس اول (`03-premier-cours`)

- `unit.txt`: `title: کلاس اول` · `can_do: بگویی اهل کجایی و چه زبانی حرف می‌زنی، و هم‌کلاسی‌ها و استادت را بشناسی.`
- Situation: Sara's first week at the French course of the university: Monsieur Dubois the teacher, Emma her English classmate, Léo and Inès after class.

**fr-u03-l01 · من ایرانی‌ام** (`01-iranienne.txt`)
- Scene: First class; Monsieur Dubois: «Vous êtes française ?» Sara: «Non, je suis iranienne. Je suis étudiante.»
- Chunks (4): `iranien`, `français`, `étudiant`, `professeur`
- Small words: none
- Pattern: زن‌ها: iranienne، française، étudiante — rows: `il | est | iranien` · `elle | est | iranienne` · `il | est | français` · `elle | est | française` · `il | est | étudiant` · `elle | est | étudiante`
- Grammar: 29 `adjectifs-accord`, 01 `etre`

**fr-u03-l02 · ما دانشجوییم** (`02-nous-sommes.txt`)
- Scene: Break between classes; Emma: «Tu es étudiante ?» Sara: «Oui ! Nous sommes dans la classe !» Monsieur Dubois comes in: «Bonjour ! Vous êtes ici ? Et Léo et Hugo ? Ils sont là ?»
- Chunks (5): `être`, `classe`, `homme`, `femme`, `monsieur`
- Small words: none
- Pattern: جدول être: ما هستیم، آن‌ها هستند — rows: `je | suis` · `tu | es` · `il | est` · `elle | est` · `nous | sommes` · `vous | êtes` · `ils | sont` · `elles | sont`
- Grammar: 01 `etre`

**fr-u03-l03 · فرانسه حرف می‌زنی؟** (`03-tu-parles-francais.txt`)
- Scene: Emma and Sara compare languages: «Tu parles français ?» «Un peu ! Je parle persan et anglais.»
- Chunks (5): `parler`, `français-noun`, `persan`, `anglais-noun`, `un peu` — see D1
- Small words: none
- Pattern: فعل‌های -er: je parle، tu parles — rows: `je | parle` · `tu | parles` · `il | parle` · `vous | parlez`
- Grammar: 06 `verbes-er`

**fr-u03-l04 · آلمانی حرف نمی‌زنم** (`04-ne-pas.txt`)
- Scene: Monsieur Dubois asks the class who speaks German; Sara: «Je ne parle pas allemand, mais je parle anglais.»
- Chunks (4): `allemand`, `anglais`, `langue`, `mais`
- Small words: none
- Pattern: منفی: ne ... pas دور فعل — rows: `je | ne | parle | pas` · `je | ne | suis | pas` · `tu | n' | es | pas` · `il | n' | est | pas`
- Grammar: 07 `ne-pas`

**fr-u03-l05 · اهل کجایی؟** (`05-tu-viens-d-ou.txt`)
- Scene: In the canteen queue Emma asks: «Tu viens d'où ?» «Je viens de Téhéran. Et toi ?» «Je viens de Londres.»
- Chunks (3): `venir`, `pays`, `nationalité`
- Small words: `de` (از، اهلِ); `d'` (de پیش از صدادار)
- Pattern: venir: من می‌آیم، تو می‌آیی — rows: `je | viens` · `tu | viens` · `il | vient` · `vous | venez`
- Grammar: 11 `venir`, 36 `villes-pays`

**fr-u03-l06 · این کیست؟** (`06-c-est-qui.txt`)
- Scene: Sara shows Emma a photo from the residence: «C'est qui ?» «C'est Léo. Il est très gentil. Et c'est Inès, elle est sympathique.»
- Chunks (5): `qui`, `garçon`, `fille`, `gentil`, `sympathique`
- Small words: none
- Pattern: c'est برای اسم، il est برای صفت — rows: `c'est | Léo` · `c'est | un | ami` · `il | est | gentil` · `elle | est | gentille`
- Grammar: 31 `c-est-il-est`

**fr-u03-l07 · من هم!** (`07-moi-aussi.txt`)
- Scene: After class Léo meets Sara and Emma: «Moi, je suis étudiant ici.» Emma: «Moi aussi !» Léo: «Tu es avec Hugo ?» Sara: «Oui, je suis chez lui, avec Inès. Nous sommes ensemble !»
- Chunks (4): `aussi`, `avec`, `ensemble`, `chez`
- Small words: `moi` (من، تنها); `lui` (او، تنها)
- Pattern: ضمیر تنها: moi، toi، lui، elle — rows: `je | moi` · `tu | toi` · `il | lui` · `elle | elle`
- Grammar: 14 `pronoms-toniques`

**fr-u03-l08 · اسم و فامیل** (`08-nom-prenom.txt`)
- Scene: Monsieur Dubois takes the register: «Excusez-moi, vous vous appelez comment ? Le nom et le prénom ?» Sara: «Je m'appelle Sara. Le nom, c'est Karimi.» «Et elle ? Elle s'appelle Emma.»
- Chunks (5): `nom`, `prénom`, `s'appeler`, `excusez-moi`, `comment`
- Small words: none
- Pattern: s'appeler: اسمش ... است — rows: `je | m'appelle` · `tu | t'appelles` · `il | s'appelle` · `elle | s'appelle` · `vous | vous | appelez`
- Grammar: 25 `verbes-pronominaux`

### Unit 4: عددها و سن (`04-les-nombres`)

- `unit.txt`: `title: عددها و سن` · `can_do: تا شانزده بشمری، شماره تلفنت و سنت را بگویی و بگویی چه داری و چه نداری.`
- Situation: Sara gets a French phone number, swaps numbers with friends, learns everyone's age and shows the residence to Emma.

**fr-u04-l01 · یک، دو، سه** (`01-un-deux-trois.txt`)
- Scene: In the old lift of the building Madame Roux asks: «Quatre ?» Sara: «Non, trois, s'il vous plaît.»
- Chunks (6): `zéro`, `un-num`, `deux`, `trois`, `quatre`, `cinq`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u04-l02 · تا ده** (`02-six-a-dix.txt`)
- Scene: Hugo saves Sara's new number: «Le numéro ? Zéro six, huit, neuf...» Sara: «Non ! Zéro six, sept, dix...»
- Chunks (6): `six`, `sept`, `huit`, `neuf`, `dix`, `numéro`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u04-l03 · یک موبایل دارم** (`03-j-ai-un-portable.txt`)
- Scene: At the phone shop the Vendeur asks: «Vous avez un portable ?» Sara: «Oui, j'ai un téléphone. Il est petit.» He shows a bigger one: «Il est grand !»
- Chunks (4): `avoir`, `téléphone`, `portable`, `voiture`
- Small words: `j'` (je پیش از صدادار)
- Pattern: avoir: دارم، داری، دارد — rows: `j' | ai` · `tu | as` · `il | a` · `elle | a` · `vous | avez`
- Grammar: 05 `avoir`

**fr-u04-l04 · چند سالته؟** (`04-quel-age.txt`)
- Scene: Inès asks Sara in the kitchen: «Tu as quel âge ?» «J'ai 22 ans. Et toi ?» «J'ai 21 ans. Hugo a 21 ans aussi !» (numbers above 16 are written as digits until unit 05)
- Chunks (5): `âge`, `an`, `quel`, `onze`, `douze`
- Small words: none
- Pattern: سن را «دارند»: j'ai 22 ans — rows: `j'ai | 22 | ans` · `tu | as | quel | âge` · `il | a | 12 | ans` · `un | an`
- Grammar: 05 `avoir`, 34 `quel`

**fr-u04-l05 · چندتا؟** (`05-combien.txt`)
- Scene: Inès counts chairs for a little party in the kitchen: «Treize, quatorze... Combien ?» «Quinze ! Et seize avec Sara.»
- Chunks (5): `treize`, `quatorze`, `quinze`, `seize`, `combien`
- Small words: none
- Pattern: none
- Grammar: 09 `mots-interrogatifs`

**fr-u04-l06 · اینجا ... هست** (`06-il-y-a.txt`)
- Scene: Sara shows Emma the residence: «Ici, il y a la chambre de Léo. Et là, il y a un grand escalier !» Emma: «Il y a combien de chambres ?»
- Chunks (4): `il y a`, `étage`, `escalier`, `immeuble`
- Small words: none
- Pattern: il y a: «... هست» برای یکی و چندتا — rows: `il | y | a | un | lit` · `il | y | a | une | chaise` · `il | y | a | des | livres` · `il | y | a | combien | de | chambres`
- Grammar: 16 `il-y-a`

**fr-u04-l07 · سگ ندارم** (`07-pas-de-chien.txt`)
- Scene: Madame Roux's dog sniffs Sara: «Vous avez un chien ?» «Non, je n'ai pas de chien.» «Pas de problème !»
- Chunks (4): `chien`, `chat`, `problème`, `pas de problème`
- Small words: none
- Pattern: بعد از ne ... pas: un و une می‌شوند de — rows: `j'ai | un | chien` · `je | n'ai | pas | de | chien` · `il | y | a | une | chaise` · `il | n'y | a | pas | de | chaise`
- Grammar: 17 `pas-de`

**fr-u04-l08 · گرسنه‌ام!** (`08-j-ai-faim.txt`)
- Scene: Sara and Hugo come back from a long walk: «J'ai froid !» «Moi, j'ai faim et j'ai soif !»
- Chunks (4): `avoir faim`, `avoir soif`, `avoir froid`, `avoir chaud`
- Small words: none
- Pattern: گرسنه‌ام = «گرسنگی دارم» — rows: `j'ai | faim` · `tu | as | soif` · `il | a | froid` · `nous | avons | chaud`
- Grammar: 05 `avoir`

### Unit 5: کافه و نانوایی (`05-au-cafe`)

- `unit.txt`: `title: کافه و نانوایی` · `can_do: در کافه و نانوایی مؤدبانه چیزی بخواهی، قیمت را بپرسی و بپردازی، و بگویی چه می‌خوری و می‌نوشی.`
- Situation: Sara's café by the river, the bakery on her street and breakfast in the residence kitchen.

**fr-u05-l01 · یک چای می‌خواستم** (`01-je-voudrais.txt`)
- Scene: Back at the café of unit 1; Sara now orders like a local: «Bonjour ! Je voudrais un thé et un croissant, s'il vous plaît.»
- Chunks (5): `je voudrais`, `thé`, `jus`, `croissant`, `sandwich`
- Small words: none
- Pattern: none
- Grammar: 20 `vouloir-pouvoir-devoir`

**fr-u05-l02 · در نانوایی** (`02-boulangerie.txt`)
- Scene: The bakery on Sara's street; the Boulangère: «Bonjour ! Une baguette ?» Sara: «Deux baguettes et un gâteau, s'il vous plaît.» «Voilà ! Et un croissant ?»
- Chunks (4): `boulangerie`, `baguette`, `pain`, `gâteau`
- Small words: none
- Pattern: یکی و دوتا: s جمع — rows: `une | baguette` · `deux | baguettes` · `un | croissant` · `trois | croissants`
- Grammar: 04 `pluriel`

**fr-u05-l03 · چند است؟** (`03-c-est-combien.txt`)
- Scene: At the bakery till: «C'est combien ?» Boulangère: «Ça coûte deux euros.» Sara: «Vingt euros ?!» «Non, non: deux euros !» «Ah ! Merci !»
- Chunks (5): `euro`, `coûter`, `prix`, `cher`, `vingt`
- Small words: `ça` (این، آن)
- Pattern: پرسیدن قیمت — rows: `ça | coûte | combien` · `ça | coûte | un | euro` · `ça | coûte | deux | euros` · `c'est | cher`
- Grammar: 09 `mots-interrogatifs`

**fr-u05-l04 · سی، چهل، پنجاه** (`04-trente-quarante.txt`)
- Scene: Sara pays the week's coffee card at the café: «Trente-deux euros ?» «Non, quarante-deux.»
- Chunks (5): `trente`, `quarante`, `cinquante`, `soixante`, `payer`
- Small words: none
- Pattern: عدد دورقمی: vingt et un، vingt-deux — rows: `vingt | et | un` · `vingt | deux` · `trente | et | un` · `quarante | cinq`
- Grammar: none (vocabulary lesson)

**fr-u05-l05 · کمی نان، کمی آب** (`05-du-pain.txt`)
- Scene: Breakfast in the residence kitchen; Inès: «Du pain ? Du fromage ?» Sara: «Oui, merci ! Et de l'eau !» Hugo: «Et de la viande ?» «Non, merci !»
- Chunks (5): `eau`, `lait`, `sucre`, `fromage`, `viande`
- Small words: none
- Pattern: کمی از چیزی: du، de la، de l' — rows: `du | pain` · `du | lait` · `de | la | viande` · `de | l' | eau`
- Grammar: 18 `partitif`

**fr-u05-l06 · چی می‌نوشی؟** (`06-tu-bois-quoi.txt`)
- Scene: Hugo at the kitchen fridge: «Tu bois quoi ? Un thé ou un jus ?» Sara: «Un thé, s'il te plaît !» Hugo: «Je bois de l'eau, moi.»
- Chunks (5): `boire`, `boisson`, `quoi`, `ou`, `s'il te plaît`
- Small words: none
- Pattern: boire: می‌نوشم، می‌نوشی — rows: `je | bois` · `tu | bois` · `il | boit` · `vous | buvez`
- Grammar: 09 `mots-interrogatifs`

**fr-u05-l07 · چی می‌خوری؟** (`07-je-mange.txt`)
- Scene: Léo eats an apple in the corridor: «Tu manges une pomme ?» Sara: «Non, moi, je mange une banane.» Léo: «Et l'orange ? C'est pour Hugo !»
- Chunks (5): `manger`, `fruit`, `pomme`, `banane`, `orange`
- Small words: none
- Pattern: manger مثل parler (با nous mangeons) — rows: `je | mange` · `tu | manges` · `il | mange` · `nous | mangeons`
- Grammar: 06 `verbes-er`

**fr-u05-l08 · بدون شکر، لطفاً** (`08-sans-sucre.txt`)
- Scene: At the café again; the Serveur: «Du sucre ?» «Non, merci, sans sucre. Et pas de dessert.» Chloé takes une glace.
- Chunks (5): `sans`, `sel`, `glace`, `dessert`, `bon`
- Small words: none
- Pattern: بعد از منفی: du و de la می‌شوند de — rows: `je | bois | du | lait` · `je | ne | bois | pas | de | lait` · `je | mange | de | la | viande` · `je | ne | mange | pas | de | viande`
- Grammar: 17 `pas-de`, 18 `partitif`

### Unit 6: زندگی‌ام در لیون (`06-ma-vie`)

- `unit.txt`: `title: زندگی‌ام در لیون` · `can_do: بگویی کجا زندگی می‌کنی، چه دوست داری و چه کار می‌کنی، و از دیگران سؤال کنی.`
- Situation: Sara's everyday life in Lyon: her street and quarter, likes and dislikes, studies, and an evening invitation.

**fr-u06-l01 · در لیون زندگی می‌کنم** (`01-j-habite.txt`)
- Scene: Emma asks: «Tu habites où ?» Sara: «J'habite à Lyon, dans le centre. La rue est petite, mais le quartier est grand.»
- Chunks (4): `habiter`, `rue`, `quartier`, `centre`
- Small words: `à` (در، به: پیش از اسم شهر)
- Pattern: j' پیش از صدادار: j'habite — rows: `j' | habite` · `tu | habites` · `il | habite` · `vous | habitez`
- Grammar: 06 `verbes-er`, 36 `villes-pays`

**fr-u06-l02 · قهوه دوست دارم** (`02-j-aime.txt`)
- Scene: In the kitchen Hugo and Sara compare: «J'aime le café.» «Moi, je déteste le café ! J'adore le chocolat.»
- Chunks (5): `aimer`, `adorer`, `détester`, `musique`, `chocolat`
- Small words: none
- Pattern: دوست داشتن: j'aime، و بعدش le و la — rows: `j' | aime` · `tu | aimes` · `il | aime` · `j' | adore` · `je | déteste`
- Grammar: 06 `verbes-er`, 18 `partitif`

**fr-u06-l03 · کار می‌کنی؟** (`03-est-ce-que.txt`)
- Scene: Monsieur Dubois asks the class about their life: «Est-ce que vous travaillez ?» Emma: «Oui, je travaille dans un café.» Sara: «Non, j'étudie.»
- Chunks (4): `travailler`, `travail`, `étudier`, `cours`
- Small words: `est-ce que` (آیا); `travaille، j'étudie` (forms)
- Pattern: سؤال بله/نه: با صدا یا با est-ce que — rows: `est-ce | que | tu | travailles` · `est-ce | que | vous | travaillez` · `est-ce | qu' | il | étudie`
- Grammar: 08 `questions-oui-non`

**fr-u06-l04 · ما حرف می‌زنیم، آن‌ها حرف می‌زنند** (`04-nous-parlons.txt`)
- Scene: A party in the kitchen: «Nous écoutons de la musique. Léo et Inès dansent. Hugo chante !» Sara: «Vous regardez Hugo ?»
- Chunks (4): `écouter`, `regarder`, `chanter`, `danser`
- Small words: none
- Pattern: جدول کامل فعل‌های -er — rows: `j' | écoute` · `tu | regardes` · `il | chante` · `nous | écoutons` · `vous | regardez` · `ils | dansent`
- Grammar: 06 `verbes-er`

**fr-u06-l05 · چرا؟ چون...** (`05-pourquoi.txt`)
- Scene: Chloé: «Pourquoi tu parles français ?» Sara: «Parce que j'aime la France... et le chocolat !» «Vraiment ?» «Alors... oui !»
- Chunks (4): `pourquoi`, `parce que`, `alors`, `vraiment`
- Small words: none
- Pattern: none
- Grammar: 09 `mots-interrogatifs`

**fr-u06-l06 · کجا؟ کی؟ چه چیزی؟** (`06-ou-quand-comment.txt`)
- Scene: Sara turns her room upside down; Léo at the door: «Tu cherches quoi ?» «Une clé ! Je ne trouve pas la clé !» «Comment ?» «La clé... Ah, voilà !» Then: «Tu travailles quand ?»
- Chunks (3): `quand`, `chercher`, `trouver`
- Small words: `trouve` (form of trouver)
- Pattern: کلمهٔ پرسشی آخر جمله — rows: `tu | habites | où` · `tu | travailles | quand` · `tu | cherches | quoi` · `où | est-ce | que | tu | habites`
- Grammar: 09 `mots-interrogatifs`

**fr-u06-l07 · چه کار می‌کنی؟** (`07-qu-est-ce-que-tu-fais.txt`)
- Scene: Saturday morning in the corridor: «Qu'est-ce que tu fais ?» «Je fais les courses. Et toi ?» «Je fais la cuisine !»
- Chunks (5): `faire`, `cuisine`, `faire la cuisine`, `courses`, `faire les courses`
- Small words: `qu'est-ce que` (چه چیزی)
- Pattern: faire: می‌کنم، می‌کنی... — rows: `je | fais` · `tu | fais` · `il | fait` · `nous | faisons` · `vous | faites` · `ils | font`
- Grammar: 12 `faire`, 09 `mots-interrogatifs`

**fr-u06-l08 · امشب با هم؟** (`08-on-dine.txt`)
- Scene: Inès in the corridor: «On fait un dîner ce soir ? J'invite Léo et Hugo.» Sara: «D'accord ! On est cinq !»
- Chunks (4): `ce soir`, `dîner`, `inviter`, `d'accord`
- Small words: `on` (ما، خودمانی); `invite` (form of inviter)
- Pattern: on یعنی «ما»، ولی فعلش مثل il — rows: `nous | mangeons` · `on | mange` · `nous | sommes` · `on | est`
- Grammar: 01 `etre`, 06 `verbes-er`

### Unit 7: در شهر (`07-en-ville`)

- `unit.txt`: `title: در شهر` · `can_do: در شهر راهت را پیدا کنی، بپرسی جایی کجاست، راه را بفهمی و بگویی کجا می‌روی.`
- Situation: Sara explores Lyon: the bank, the post office, the market, the metro, and gets lost once.

**fr-u07-l01 · به بانک می‌روم** (`01-je-vais.txt`)
- Scene: Sara meets Hugo on the stairs: «Tu vas où ?» «Je vais à la banque. Et toi ?» «Je vais à la poste, et Léo va à la pharmacie.»
- Chunks (4): `aller`, `banque`, `poste`, `pharmacie`
- Small words: none
- Pattern: aller: می‌روم، می‌روی... — rows: `je | vais` · `tu | vas` · `il | va` · `nous | allons` · `vous | allez` · `ils | vont`
- Grammar: 10 `aller`

**fr-u07-l02 · au cinéma** (`02-au-cinema.txt`)
- Scene: Saturday plans on the kitchen board: «Léo va au cinéma, Inès va au marché, Sara va au musée.»
- Chunks (5): `café-2`, `cinéma`, `parc`, `musée`, `marché`
- Small words: `au` (à + le); `aux` (à + les)
- Pattern: à + le می‌شود au — rows: `à | la | banque` · `à | l' | université` · `au | cinéma` · `au | parc` · `aux | toilettes`
- Grammar: 24 `au-aux`

**fr-u07-l03 · دور است؟** (`03-c-est-loin.txt`)
- Scene: Sara asks Madame Roux: «La pharmacie, c'est loin ?» «Non, c'est près, là-bas ! Vous allez à pied.»
- Chunks (5): `loin`, `près`, `là-bas`, `pied`, `aller à pied`
- Small words: `du` (de + le)
- Pattern: près de و loin de؛ de + le = du — rows: `près | de | la | banque` · `près | de | l'école` · `près | du | parc` · `loin | du | centre`
- Grammar: 35 `prepositions-lieu`

**fr-u07-l04 · به چپ، به راست** (`04-a-gauche.txt`)
- Scene: Madame Roux explains the way to the market: «Allez tout droit, tournez à gauche, traversez la rue... et c'est à droite !»
- Chunks (5): `gauche`, `droite`, `tout droit`, `tourner`, `traverser`
- Small words: none
- Pattern: راه را گفتن: tournez، allez — rows: `vous | tournez | tournez` · `vous | allez | allez` · `vous | traversez | traversez`
- Grammar: 33 `imperatif`

**fr-u07-l05 · روبه‌روی پست** (`05-en-face-de.txt`)
- Scene: Sara describes her street to Emma on the phone: «La boulangerie est en face de la poste, à côté du cinéma.»
- Chunks (5): `devant`, `derrière`, `entre`, `à côté de`, `en face de`
- Small words: none
- Pattern: à côté de و en face de — rows: `à | côté | de | la | poste` · `à | côté | du | cinéma` · `en | face | de | la | banque` · `en | face | du | musée`
- Grammar: 35 `prepositions-lieu`

**fr-u07-l06 · اینجا کتابخانه هست؟** (`06-il-y-a-une-bibliotheque.txt`)
- Scene: Sara asks Madame Roux in the courtyard: «Il y a une bibliothèque dans le quartier ?» «Oui, sur la place. Mais il n'y a pas de piscine.»
- Chunks (4): `bibliothèque`, `piscine`, `place`, `magasin`
- Small words: none
- Pattern: il y a و il n'y a pas de — rows: `il | y | a | une | piscine` · `il | n'y | a | pas | de | piscine` · `il | y | a | des | magasins` · `il | n'y | a | pas | de | magasins`
- Grammar: 16 `il-y-a`, 17 `pas-de`

**fr-u07-l07 · با اتوبوس یا مترو؟** (`07-en-bus.txt`)
- Scene: At the bus stop Sara waits with Nathan: «Tu vas à l'université en bus ?» «Non, en métro. J'attends Léo.»
- Chunks (5): `bus`, `métro`, `taxi`, `ticket`, `attendre`
- Small words: `en` (با: en bus، en métro); `attends` (form of attendre)
- Pattern: en bus و en métro، ولی à pied — rows: `en | bus` · `en | métro` · `en | taxi` · `à | pied`
- Grammar: none (vocabulary lesson)

**fr-u07-l08 · نمی‌فهمم!** (`08-je-ne-comprends-pas.txt`)
- Scene: At the café the new Serveur talks very fast; Sara: «Pardon, je ne comprends pas. Encore une fois, s'il vous plaît !» He says it again, slowly; «Ah ! Je comprends !»
- Chunks (4): `comprendre`, `répéter`, `fois`, `encore`
- Small words: none
- Pattern: comprendre: می‌فهمم، نمی‌فهمم — rows: `je | comprends` · `tu | comprends` · `vous | comprenez` · `je | ne | comprends | pas`
- Grammar: 19 `prendre`

### Unit 8: ساعت و روزها (`08-quelle-heure`)

- `unit.txt`: `title: ساعت و روزها` · `can_do: ساعت را بپرسی و بگویی، از روزهای هفته حرف بزنی، قرار بگذاری و بگویی چقدر وقت‌ها کاری را می‌کنی.`
- Situation: Sara's timetable: classes, a doctor's appointment, being late, and the rhythm of the week.

**fr-u08-l01 · ساعت چند است؟** (`01-quelle-heure.txt`)
- Scene: In class Sara whispers to Emma: «Il est quelle heure ?» «Il est midi et quart !»
- Chunks (5): `heure`, `midi`, `minute`, `demi`, `quart`
- Small words: `quelle` (چه، کدام؛ برای اسم مؤنث)
- Pattern: ساعت: il est ... heures — rows: `il | est | une | heure` · `il | est | deux | heures` · `il | est | midi` · `il | est | deux | heures | et | demie` · `il | est | trois | heures | et | quart`
- Grammar: 34 `quel`

**fr-u08-l02 · صبح، بعدازظهر، شب** (`02-le-matin.txt`)
- Scene: Sara tells Emma her day: «Le matin, je suis à l'université. L'après-midi, je suis à la bibliothèque. Le soir, je suis avec Léo et Hugo. Et maintenant ? Maintenant, je suis avec toi !»
- Chunks (5): `matin`, `après-midi`, `soir`, `nuit`, `maintenant`
- Small words: none
- Pattern: le matin = صبح‌ها — rows: `le | matin | صبح‌ها` · `l'après-midi | بعدازظهرها` · `le | soir | عصرها`
- Grammar: none (vocabulary lesson)

**fr-u08-l03 · دوشنبه، سه‌شنبه...** (`03-lundi-mardi.txt`)
- Scene: Sara copies her class timetable: «Lundi, mardi et jeudi: cours de français. Mercredi: bibliothèque.»
- Chunks (5): `lundi`, `mardi`, `mercredi`, `jeudi`, `vendredi`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u08-l04 · آخر هفته** (`04-le-week-end.txt`)
- Scene: Friday evening; Chloé: «Aujourd'hui, c'est vendredi ! Samedi et dimanche, c'est le week-end !»
- Chunks (5): `samedi`, `dimanche`, `week-end`, `semaine`, `aujourd'hui`
- Small words: none
- Pattern: lundi = «دوشنبه»، le lundi = «دوشنبه‌ها» — rows: `c'est | lundi` · `le | lundi`
- Grammar: none (vocabulary lesson)

**fr-u08-l05 · ساعت چند؟** (`05-a-quelle-heure.txt`)
- Scene: At the university desk: «Le cours commence à quelle heure ?» «À neuf heures.» Sara: «Et j'ai rendez-vous à dix heures... vers dix heures et quart !»
- Chunks (5): `commencer`, `rendez-vous`, `avoir rendez-vous`, `vers`, `à l'heure`
- Small words: `commence` (form of commencer)
- Pattern: à + ساعت: سرِ ساعت — rows: `à | neuf | heures` · `vers | neuf | heures` · `à | midi`
- Grammar: none (vocabulary lesson)

**fr-u08-l06 · دیر کردم!** (`06-en-retard.txt`)
- Scene: Sara runs into class at 9:20: «Pardon, je suis en retard !» Monsieur Dubois: «Vite, vite !»
- Chunks (5): `retard`, `être en retard`, `tôt`, `tard`, `vite`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u08-l07 · تا بعد!** (`07-a-plus-tard.txt`)
- Scene: Different goodbyes through one day: «À tout à l'heure !» (Léo, lunch), «À plus tard !» (Emma), «À bientôt !» (Madame Roux).
- Chunks (5): `demain`, `à plus tard`, `à tout à l'heure`, `bientôt`, `à bientôt`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u08-l08 · همیشه، گاهی، هیچ‌وقت** (`08-toujours-jamais.txt`)
- Scene: Hugo teases Sara: «Tu es toujours en retard !» «Non ! Je ne suis jamais en retard... parfois.»
- Chunks (4): `toujours`, `souvent`, `parfois`, `jamais`
- Small words: none
- Pattern: هیچ‌وقت: ne ... jamais — rows: `je | ne | suis | jamais | en | retard` · `je | ne | mange | jamais | de | viande` · `il | n' | est | jamais | là`
- Grammar: 07 `ne-pas`

### Unit 9: خانواده‌ام (`09-ma-famille`)

- `unit.txt`: `title: خانواده‌ام` · `can_do: خانواده‌ات را معرفی کنی، بگویی چه کسی مال کیست، آدم‌ها را توصیف کنی و دو نفر را مقایسه کنی.`
- Situation: A video call with Sara's family in Tehran (Maryam her mother, Reza her brother), then Sara shows family photos to Inès.

**fr-u09-l01 · پدرم، مادرم** (`01-mon-pere.txt`)
- Scene: Video call: Sara shows Inès the screen: «C'est ma mère, Maryam. Et c'est mon frère, Reza.»
- Chunks (5): `famille`, `père`, `mère`, `frère`, `sœur`
- Small words: none
- Pattern: «ـَم»: mon، ma، mes — rows: `mon | père` · `mon | frère` · `ma | mère` · `ma | sœur` · `mes | amis`
- Grammar: 21 `possessifs-1`

**fr-u09-l02 · برادر داری؟** (`02-ton-frere.txt`)
- Scene: Inès asks Sara: «Tu as un frère ? Ton frère a quel âge ?» «Il a 19 ans. Il n'a pas d'enfant, il est étudiant.» Inès: «Et tes parents ?»
- Chunks (4): `parent`, `enfant`, `fils`, `bébé`
- Small words: none
- Pattern: «ـَت»: ton، ta، tes — rows: `ton | frère` · `ta | sœur` · `tes | parents`
- Grammar: 21 `possessifs-1`

**fr-u09-l03 · پدربزرگش** (`03-son-grand-pere.txt`)
- Scene: Sara explains the photo: «Reza est avec son grand-père et sa grand-mère. Ses grands-parents sont à Ispahan.»
- Chunks (5): `grand-père`, `grand-mère`, `grands-parents`, `oncle`, `tante`
- Small words: none
- Pattern: «ـَش»: son، sa، ses — rows: `son | oncle` · `sa | tante` · `ses | grands-parents` · `son | école`
- Grammar: 21 `possessifs-1`

**fr-u09-l04 · خانوادهٔ ما** (`04-notre-famille.txt`)
- Scene: Inès shows her family too: «Notre maison est à Nice. Mon cousin est marié, ma tante est célibataire.»
- Chunks (5): `cousin`, `mari`, `marié`, `célibataire`, `maison`
- Small words: none
- Pattern: «ـِمان»، «ـِتان»، «ـِشان» — rows: `notre | maison` · `nos | parents` · `votre | famille` · `vos | enfants` · `leur | maison` · `leurs | enfants`
- Grammar: 22 `possessifs-2`

**fr-u09-l05 · مو بور، مو قهوه‌ای** (`05-blond-brun.txt`)
- Scene: Inès describes her brothers: «Il est jeune et mince, il est blond. Elle est brune.»
- Chunks (6): `jeune`, `vieux`, `blond`, `brun`, `mince`, `gros`
- Small words: none
- Pattern: صفت مؤنث: یک e (و چند شکل خاص) — rows: `il | est | blond | elle | est | blonde` · `il | est | brun | elle | est | brune` · `il | est | gros | elle | est | grosse` · `il | est | vieux | elle | est | vieille`
- Grammar: 29 `adjectifs-accord`

**fr-u09-l06 · موهای بلند** (`06-les-cheveux-longs.txt`)
- Scene: Sara describes her mother on the video call: «Elle a les cheveux longs et des lunettes.» Inès: «Et Reza ? Il a les cheveux courts.»
- Chunks (5): `cheveu`, `œil`, `long`, `court`, `lunettes`
- Small words: `yeux` (جمعِ œil); `cheveux` (جمعِ cheveu)
- Pattern: جمع‌های خاص: œil → yeux — rows: `un | œil | des | yeux` · `un | cheveu | des | cheveux` · `les | cheveux | longs` · `les | cheveux | courts`
- Grammar: 04 `pluriel`, 29 `adjectifs-accord`

**fr-u09-l07 · از من قدبلندتر** (`07-plus-grand-que.txt`)
- Scene: Reza and Sara stand back to back on the video call: «Il est plus grand que moi !» «Mais je suis plus intelligente !» Maryam laughs: «Comme ton père !»
- Chunks (5): `plus`, `moins`, `intelligent`, `content`, `comme`
- Small words: `que` (از، در مقایسه); `intelligente` (مؤنثِ intelligent)
- Pattern: مقایسه: plus ... que — rows: `plus | grand | que` · `moins | grand | que` · `aussi | grand | que`
- Grammar: 15 `comparatif`

**fr-u09-l08 · عکس خانوادگی** (`08-en-photo.txt`)
- Scene: Sara's family on screen, all together: «Tout le monde est là ! Je voudrais prendre une photo.» Inès: «Ce sont des gens très gentils.»
- Chunks (5): `photo`, `prendre une photo`, `personne`, `gens`, `tout le monde`
- Small words: `ce sont` (این‌ها ... هستند)
- Pattern: c'est و ce sont — rows: `c'est | ma | mère` · `ce | sont | mes | parents` · `elle | est | gentille` · `ils | sont | gentils`
- Grammar: 31 `c-est-il-est`

### Unit 10: برنامهٔ آخر هفته (`10-ce-week-end`)

- `unit.txt`: `title: برنامهٔ آخر هفته` · `can_do: بگویی می‌خواهی چه کار کنی، کسی را دعوت کنی، پیشنهاد را قبول یا رد کنی و از سرگرمی‌هایت بگویی.`
- Situation: Weekends with the residence friends: sport, a film, music, a music night in old Lyon and the first holiday plans.

**fr-u10-l01 · می‌خواهم ورزش کنم** (`01-je-vais-faire.txt`)
- Scene: Friday in the kitchen; Hugo: «Demain, je vais faire du sport. Je vais jouer au football !»
- Chunks (4): `sport`, `faire du sport`, `football`, `jouer au football`
- Small words: none
- Pattern: آیندهٔ نزدیک: aller + مصدر — rows: `je | vais | manger` · `tu | vas | travailler` · `il | va | jouer` · `nous | allons | danser`
- Grammar: 23 `futur-proche`

**fr-u10-l02 · می‌آیی؟** (`02-tu-vas-venir.txt`)
- Scene: Léo: «Ce soir, on va voir un film. Tu vas venir ?» Sara: «Peut-être... Bien sûr !»
- Chunks (4): `film`, `voir`, `peut-être`, `bien sûr`
- Small words: none
- Pattern: آیندهٔ نزدیک: منفی و سؤال — rows: `tu | vas | venir` · `je | ne | vais | pas | venir` · `qu'est-ce | que | tu | vas | faire`
- Grammar: 23 `futur-proche`

**fr-u10-l03 · گیتار می‌زنی؟** (`03-jouer-de-la-guitare.txt`)
- Scene: Inès plays guitar in the courtyard: «Tu joues de la guitare ?» «Non, je joue du piano. Et au tennis !»
- Chunks (5): `jouer`, `guitare`, `jouer de la guitare`, `piano`, `tennis`
- Small words: `joue، joues` (forms of jouer)
- Pattern: jouer au (بازی) و jouer de (ساز) — rows: `jouer | au | football` · `jouer | au | tennis` · `jouer | de | la | guitare` · `jouer | du | piano`
- Grammar: 24 `au-aux`

**fr-u10-l04 · تو هم می‌آیی؟** (`04-tu-viens.txt`)
- Scene: Chloé: «Samedi prochain, tu es libre ? Tu viens avec nous ?» «Oui, j'ai le temps !»
- Chunks (4): `libre`, `prochain`, `temps`, `avoir le temps`
- Small words: none
- Pattern: جدول venir — rows: `je | viens` · `tu | viens` · `il | vient` · `nous | venons` · `vous | venez` · `ils | viennent`
- Grammar: 11 `venir`

**fr-u10-l05 · فکر خوبی است!** (`05-bonne-idee.txt`)
- Scene: Hugo: «On va au parc ?» Sara: «Bonne idée ! Je pense que c'est super.» Léo: «Je ne suis pas d'accord. Je travaille !»
- Chunks (5): `idée`, `bonne idée`, `être d'accord`, `penser`, `super`
- Small words: none
- Pattern: موافق بودن: être d'accord — rows: `je | suis | d'accord` · `tu | es | d'accord` · `je | ne | suis | pas | d'accord` · `je | pense | que | c'est | super`
- Grammar: 14 `pronoms-toniques`

**fr-u10-l06 · شنا دوست دارم** (`06-j-aime-nager.txt`)
- Scene: Sara and Emma compare hobbies: «J'aime nager. Je n'aime pas courir.» «Moi, j'adore marcher !»
- Chunks (3): `nager`, `courir`, `marcher`
- Small words: none
- Pattern: دوست دارم + مصدر — rows: `j'aime | nager` · `je | n'aime | pas | courir` · `j'adore | marcher`
- Grammar: 06 `verbes-er`

**fr-u10-l07 · شب موسیقی** (`07-soiree-musique.txt`)
- Scene: 21 June, music in every street of Lyon: a chanteur sings on a small stage, children play a jeu, a football match on a screen in a bar; Sara: «J'adore la chanson !»
- Chunks (4): `chanson`, `chanteur`, `jeu`, `match`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u10-l08 · تعطیلات** (`08-vacances.txt`)
- Scene: Last class before the holidays; Inès: «Je vais partir en vacances !» Hugo: «Moi, je vais à Paris.» Sara: «Bonnes vacances !»
- Chunks (3): `vacances`, `partir en vacances`, `bonnes vacances`
- Small words: none
- Pattern: none
- Grammar: 23 `futur-proche`

### Unit 11: هوا و فصل‌ها (`11-quel-temps`)

- `unit.txt`: `title: هوا و فصل‌ها` · `can_do: از هوا حرف بزنی، فصل‌ها و ماه‌ها را بگویی و بگویی تولدت کی است.`
- Situation: Lyon through the seasons: sun, rain, the first snow, a walk in the park and Sara's birthday.

**fr-u11-l01 · هوا خوب است** (`01-il-fait-beau.txt`)
- Scene: Morning; Hugo opens the window: «Il fait beau ! Il y a du soleil.» Next day: «Il fait mauvais...»
- Chunks (4): `temps-2`, `faire beau`, `soleil`, `mauvais`
- Small words: none
- Pattern: هوا با il fait — rows: `il | fait | beau` · `il | fait | mauvais` · `quel | temps | fait-il` · `il | y | a | du | soleil`
- Grammar: 12 `faire`

**fr-u11-l02 · هوا سرد است** (`02-il-fait-froid.txt`)
- Scene: Sara in a big coat: «Il fait froid ! J'ai froid !» Léo in a T-shirt: «Il fait chaud...» and the vent blows.
- Chunks (5): `faire froid`, `faire chaud`, `froid`, `chaud`, `vent`
- Small words: none
- Pattern: il fait froid (هوا) و j'ai froid (من) — rows: `il | fait | froid` · `j'ai | froid` · `il | fait | chaud` · `j'ai | chaud`
- Grammar: 12 `faire`, 05 `avoir`

**fr-u11-l03 · باران می‌آید** (`03-il-pleut.txt`)
- Scene: At the window: «Il pleut ! La pluie, encore...» Later in winter: «Il neige ! La neige !»
- Chunks (5): `pluie`, `pleuvoir`, `neige`, `neiger`, `nuage`
- Small words: none
- Pattern: il pleut، il neige — rows: `il | pleut` · `il | neige` · `il | y | a | des | nuages`
- Grammar: 12 `faire`

**fr-u11-l04 · فصل‌ها** (`04-les-saisons.txt`)
- Scene: Madame Roux tells Sara about Lyon: «En été, il fait chaud. En hiver, il fait froid. Au printemps... c'est beau !»
- Chunks (5): `saison`, `printemps`, `été`, `automne`, `hiver`
- Small words: none
- Pattern: در فصل: en، ولی au printemps — rows: `en | été` · `en | automne` · `en | hiver` · `au | printemps`
- Grammar: 24 `au-aux`

**fr-u11-l05 · ژانویه تا ژوئن** (`05-janvier-juin.txt`)
- Scene: Sara and Emma write the holidays on the kitchen calendar: «En janvier... en mars... en mai.»
- Chunks (6): `janvier`, `février`, `mars`, `avril`, `mai`, `juin`
- Small words: none
- Pattern: در ماه: en — rows: `en | janvier` · `en | mars` · `en | mai`
- Grammar: none (vocabulary lesson)

**fr-u11-l06 · ژوئیه تا دسامبر** (`06-juillet-decembre.txt`)
- Scene: The calendar continues: «En juillet et en août, les vacances ! En septembre, les cours.»
- Chunks (6): `juillet`, `août`, `septembre`, `octobre`, `novembre`, `décembre`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u11-l07 · تولدت کی است؟** (`07-anniversaire.txt`)
- Scene: Hugo: «C'est quand, ton anniversaire ?» Sara: «Le premier mars !» Everyone: «Bon anniversaire !»
- Chunks (5): `anniversaire`, `bon anniversaire`, `date`, `mois`, `premier`
- Small words: none
- Pattern: تاریخ: le + عدد + ماه (le premier برای اول ماه) — rows: `le | premier | mars` · `le | 2 | mars` · `le | 12 | avril`
- Grammar: 34 `quel`

**fr-u11-l08 · در پارک** (`08-au-parc.txt`)
- Scene: Sunday walk in the big park with Chloé: «Il fait beau ! Il y a un grand arbre, une petite fleur... et un oiseau ! Et le ciel !»
- Chunks (4): `ciel`, `arbre`, `fleur`, `oiseau`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

### Unit 12: روز من (`12-ma-journee`)

- `unit.txt`: `title: روز من` · `can_do: روز معمولی‌ات را از صبح تا شب، به ترتیب، تعریف کنی.`
- Situation: One ordinary day of Sara, from the alarm clock to bed, told to Emma and to her mother.

**fr-u12-l01 · بیدار می‌شوم** (`01-je-me-leve.txt`)
- Scene: 7:00, the alarm rings: «D'abord, je me réveille. Puis je me lève.» Hugo knocks: «Tu te lèves ?»
- Chunks (4): `se réveiller`, `se lever`, `d'abord`, `puis`
- Small words: none
- Pattern: فعل ضمیری: je me lève — rows: `je | me | lève` · `tu | te | lèves` · `il | se | lève` · `je | me | réveille`
- Grammar: 25 `verbes-pronominaux`

**fr-u12-l02 · صبحانه** (`02-le-petit-dejeuner.txt`)
- Scene: In the kitchen: «Je prends le petit-déjeuner: du pain, du beurre et un œuf.»
- Chunks (5): `prendre`, `petit-déjeuner`, `prendre le petit-déjeuner`, `œuf`, `beurre`
- Small words: none
- Pattern: جدول prendre — rows: `je | prends` · `tu | prends` · `il | prend` · `nous | prenons` · `vous | prenez` · `ils | prennent`
- Grammar: 19 `prendre`

**fr-u12-l03 · دوش می‌گیرم** (`03-je-me-lave.txt`)
- Scene: The shared bathroom; Hugo knocks: «Sara ! Tu prends une douche ?» «Oui ! Je me lave et je m'habille !»
- Chunks (5): `salle de bain`, `douche`, `prendre une douche`, `se laver`, `s'habiller`
- Small words: none
- Pattern: پیش از صدادار: m'، t'، s' — rows: `je | me | lave` · `je | m' | habille` · `tu | t' | habilles` · `il | s' | habille`
- Grammar: 25 `verbes-pronominaux`

**fr-u12-l04 · بعد می‌روم سر کلاس** (`04-ensuite.txt`)
- Scene: Sara tells her day in order: «Avant le cours, je prends un café. Ensuite, je vais en cours. Après, je mange. Enfin, je vais à la bibliothèque.»
- Chunks (4): `ensuite`, `avant`, `après`, `enfin`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u12-l05 · ناهار** (`05-le-dejeuner.txt`)
- Scene: The university canteen at noon with Emma: «Le déjeuner, c'est du poulet avec du riz ou des pâtes ?»
- Chunks (5): `déjeuner`, `repas`, `poulet`, `riz`, `pâtes` — see D1
- Small words: none
- Pattern: none
- Grammar: 18 `partitif`

**fr-u12-l06 · استراحت** (`06-je-me-repose.txt`)
- Scene: After class Sara drops on the canapé: «Je m'assieds, je me repose... Je regarde la télévision.» Hugo: «Tu ne te lèves pas ?» «Non !»
- Chunks (4): `s'asseoir`, `se reposer`, `canapé`, `télévision`
- Small words: `m'assieds` (form of s'asseoir); `regarde` (form of regarder)
- Pattern: منفی با فعل ضمیری: je ne me ... pas — rows: `je | ne | me | repose | pas` · `tu | ne | te | lèves | pas` · `il | ne | se | promène | pas`
- Grammar: 25 `verbes-pronominaux`, 07 `ne-pas`

**fr-u12-l07 · می‌خوابم** (`07-je-dors.txt`)
- Scene: Late night; Léo: «Tu ne dors pas ?» «Je suis fatiguée... Je me couche. Bonne nuit !»
- Chunks (4): `se coucher`, `dormir`, `fatigué`, `pendant`
- Small words: `fatiguée` (feminine); `me couche` (form of se coucher)
- Pattern: dormir: می‌خوابم، می‌خوابی — rows: `je | dors` · `tu | dors` · `il | dort` · `nous | dormons` · `ils | dorment`
- Grammar: 32 `verbes-ir`

**fr-u12-l08 · هر روز** (`08-tous-les-jours.txt`)
- Scene: On the phone to Maryam: «Tous les jours, c'est le cours, la bibliothèque, le cours... Je vais me coucher tôt !»
- Chunks (5): `jour`, `tous les jours`, `tout le temps`, `de temps en temps`, `chaque`
- Small words: none
- Pattern: فعل ضمیری بعد از aller: je vais me coucher — rows: `je | vais | me | coucher` · `tu | vas | te | lever` · `il | va | se | reposer`
- Grammar: 25 `verbes-pronominaux`, 23 `futur-proche`

### Unit 13: خرید (`13-les-courses`)

- `unit.txt`: `title: خرید` · `can_do: در بازار و مغازه خرید کنی، لباس انتخاب کنی، رنگ‌ها را بگویی و بپرسی «کدام؟».`
- Situation: Sara shops for food at the Saint-Antoine market and the supermarket, then buys warm clothes for her first winter with Chloé.

**fr-u13-l01 · در بازار** (`01-au-marche.txt`)
- Scene: At the market the Vendeur calls: «Les tomates ! Un kilo, deux euros !» Sara: «Un kilo de tomates et une salade, s'il vous plaît.»
- Chunks (5): `légume`, `tomate`, `pomme de terre`, `salade`, `kilo`
- Small words: none
- Pattern: بعد از مقدار فقط de — rows: `un | kilo | de | tomates` · `une | bouteille | d'eau` · `un | peu | de | sucre` · `beaucoup | de | légumes`
- Grammar: 18 `partitif`

**fr-u13-l02 · سوپرمارکت** (`02-au-supermarche.txt`)
- Scene: Supermarket with Hugo: «J'achète les courses pour la semaine: du poisson, de la soupe...»
- Chunks (4): `supermarché`, `acheter`, `poisson`, `soupe`
- Small words: none
- Pattern: acheter: j'achète (è) — rows: `j' | achète` · `tu | achètes` · `il | achète` · `nous | achetons`
- Grammar: 06 `verbes-er`

**fr-u13-l03 · این پلیور، این پیراهن** (`03-ce-pull.txt`)
- Scene: Clothes shop with Chloé: «Ce pull ? Cette robe ? Ces chemises ?» Sara: «Je voudrais un pantalon.»
- Chunks (5): `vêtement`, `pull`, `robe`, `chemise`, `pantalon`
- Small words: none
- Pattern: «این»: ce، cet، cette، ces — rows: `ce | pull` · `cet | hôtel` · `cette | robe` · `ces | chemises`
- Grammar: 13 `ce-cette`

**fr-u13-l04 · قرمز، آبی، سبز** (`04-rouge-bleu.txt`)
- Scene: Chloé holds things up: «Un pull rouge ? Une robe noire ? Une chemise verte ?»
- Chunks (6): `couleur`, `rouge`, `bleu`, `vert`, `jaune`, `noir`
- Small words: none
- Pattern: رنگ بعد از اسم می‌آید و مؤنث می‌شود — rows: `un | pull | rouge` · `une | robe | rouge` · `un | pantalon | noir` · `une | chemise | noire` · `une | robe | verte`
- Grammar: 30 `adjectifs-place`, 29 `adjectifs-accord`

**fr-u13-l05 · سفید یا خاکستری؟** (`05-blanc-blanche.txt`)
- Scene: Sara cannot choose: «Le pull blanc ou le pull gris ?» Chloé: «La robe rose ! Et le sac marron.»
- Chunks (6): `blanc`, `gris`, `rose`, `marron`, `violet`, `orange-adj`
- Small words: none
- Pattern: مؤنث‌های خاص؛ marron و orange عوض نمی‌شوند — rows: `un | pull | blanc | une | robe | blanche` · `un | pull | gris | une | robe | grise` · `un | pull | violet | une | robe | violette` · `un | sac | marron | une | robe | marron`
- Grammar: 29 `adjectifs-accord`

**fr-u13-l06 · چی می‌پوشی؟** (`06-je-porte.txt`)
- Scene: Emma in the cold street: «Tu portes une jupe en hiver ?!» Sara: «Non, je porte un jean, une veste et un manteau.»
- Chunks (6): `porter`, `jupe`, `veste`, `manteau`, `t-shirt`, `jean`
- Small words: `porte، portes` (forms of porter)
- Pattern: صفت جمع: s — rows: `un | pull | noir | des | pulls | noirs` · `une | jupe | verte | des | jupes | vertes` · `un | manteau | gris | des | manteaux | gris`
- Grammar: 29 `adjectifs-accord`, 04 `pluriel`

**fr-u13-l07 · کدام رنگ؟** (`07-quelle-couleur.txt`)
- Scene: The Vendeur: «Quelle couleur ? Quelles chaussures ?» Sara: «Je préfère ces chaussures. Et un chapeau !»
- Chunks (4): `chaussure`, `chaussette`, `chapeau`, `préférer`
- Small words: `quels، quelles` (جمعِ quel); `préfère` (form of préférer)
- Pattern: quel، quelle، quels، quelles — rows: `quel | pull` · `quelle | couleur` · `quels | chapeaux` · `quelles | chaussures`
- Grammar: 34 `quel`

**fr-u13-l08 · هفتاد، هشتاد، صد** (`08-soixante-dix.txt`)
- Scene: At the coat shop the labels read 70, 80, 90, 100 euros; Chloé reads them aloud for Sara and laughs at «quatre-vingts».
- Chunks (5): `soixante-dix`, `quatre-vingts`, `quatre-vingt-dix`, `cent`, `mille`
- Small words: none
- Pattern: ۷۰ = ۶۰ + ۱۰، ۸۰ = ۴ × ۲۰ — rows: `soixante | dix` · `soixante | et | onze` · `quatre | vingts` · `quatre-vingt | dix`
- Grammar: none (vocabulary lesson)

**fr-u13-l09 · خیلی گران است!** (`09-trop-cher.txt`)
- Scene: At the till: «80 euros ?! C'est trop cher !» Chloé: «Mais c'est un beau manteau ! Et une jolie couleur.» Sara: «Je voudrais payer avec la carte.»
- Chunks (5): `trop`, `vendre`, `carte`, `beau`, `joli`
- Small words: none
- Pattern: صفت‌های کوتاه پیش از اسم: un beau pull — rows: `un | beau | pull` · `une | belle | robe` · `un | joli | sac` · `une | jolie | jupe` · `un | bel | hôtel`
- Grammar: 30 `adjectifs-place`

### Unit 14: رستوران و مهمانی (`14-au-restaurant`)

- `unit.txt`: `title: رستوران و مهمانی` · `can_do: در رستوران میز رزرو کنی، غذا سفارش بدهی و صورت‌حساب بخواهی، و بگویی چه می‌خواهی، چه می‌توانی و چه باید بکنی.`
- Situation: Sara's first French restaurant with Chloé and Emma, then an Iranian dinner Sara cooks for the residence friends.

**fr-u14-l01 · می‌خواهم...** (`01-je-veux.txt`)
- Scene: At the door of a small Lyon restaurant; Chloé to the Serveur: «Nous voulons une table pour trois. Vous avez le menu ?» Sara: «Et je veux réserver pour samedi !»
- Chunks (4): `vouloir`, `restaurant`, `menu`, `réserver`
- Small words: none
- Pattern: vouloir: می‌خواهم، می‌خواهی — rows: `je | veux` · `tu | veux` · `il | veut` · `nous | voulons` · `vous | voulez` · `ils | veulent`
- Grammar: 20 `vouloir-pouvoir-devoir`

**fr-u14-l02 · می‌توانم...؟** (`02-je-peux.txt`)
- Scene: At the table; Sara to the Serveur: «Je peux commander ? Je voudrais le poulet.» Later: «C'est délicieux !»
- Chunks (4): `pouvoir`, `commander`, `serveur`, `délicieux`
- Small words: none
- Pattern: pouvoir + مصدر: فعل دوم عوض نمی‌شود — rows: `je | peux` · `tu | peux` · `il | peut` · `vous | pouvez` · `je | peux | commander` · `vous | pouvez | répéter`
- Grammar: 20 `vouloir-pouvoir-devoir`

**fr-u14-l03 · یک لیوان آب** (`03-un-verre-d-eau.txt`)
- Scene: The Serveur brings the table things; Emma: «Un verre d'eau, s'il vous plaît.» Sara: «Une tasse de thé.»
- Chunks (4): `verre`, `tasse`, `bouteille`, `assiette`
- Small words: none
- Pattern: ظرف + de + چیزی که در آن است — rows: `un | verre | d'eau` · `une | tasse | de | thé` · `une | bouteille | de | jus` · `une | assiette | de | pâtes`
- Grammar: 18 `partitif`

**fr-u14-l04 · چیزی نمی‌خواهم** (`04-ne-rien.txt`)
- Scene: Emma has no couteau; Sara asks: «Pardon, il n'y a pas de couteau !» Serveur: «Vous voulez quelque chose ?» Chloé: «Non, merci, je ne veux rien.»
- Chunks (5): `couteau`, `fourchette`, `cuillère`, `quelque chose`, `rien`
- Small words: none
- Pattern: هیچ چیز: ne ... rien — rows: `je | ne | veux | rien` · `il | n' | y | a | rien` · `tu | veux | quelque | chose`
- Grammar: 07 `ne-pas`

**fr-u14-l05 · باید بروم** (`05-il-faut.txt`)
- Scene: End of dinner: «L'addition, s'il vous plaît ! Il faut payer ici ?» Emma: «Je dois travailler demain. Il faut dormir !» Chloé: «Je n'ai pas d'argent...»
- Chunks (4): `devoir`, `falloir`, `addition`, `argent` — see D1
- Small words: none
- Pattern: باید: je dois + مصدر، il faut + مصدر — rows: `je | dois` · `tu | dois` · `il | doit` · `vous | devez` · `il | faut`
- Grammar: 20 `vouloir-pouvoir-devoir`

**fr-u14-l06 · غذای ایرانی می‌پزم** (`06-je-cuisine.txt`)
- Scene: Sara cooks Iranian rice for her friends: «Je mets le riz dans l'eau...» Hugo: «Je donne le sel à Léo ?» Léo: «Tu es un cuisinier, Hugo ?»
- Chunks (4): `cuisiner`, `cuisinier`, `mettre`, `donner`
- Small words: `donne، donnes` (forms of donner)
- Pattern: mettre: می‌گذارم — rows: `je | mets` · `tu | mets` · `il | met` · `nous | mettons` · `vous | mettez`
- Grammar: none (vocabulary lesson)

**fr-u14-l07 · شب خوبی بود** (`07-bonne-soiree.txt`)
- Scene: The friends leave Sara's room after the dinner: «Tout est délicieux ! Merci pour tout ! Bonne soirée !» Léo: «Il y a encore un peu de riz ?»
- Chunks (4): `tout`, `soirée`, `bonne soirée`, `peu`
- Small words: none
- Pattern: tout، toute، tous، toutes — rows: `tout | le | riz` · `toute | la | soirée` · `tous | les | amis` · `toutes | les | assiettes`
- Grammar: none (vocabulary lesson)

### Unit 15: سر کلاس (`15-en-classe`)

- `unit.txt`: `title: سر کلاس` · `can_do: در کلاس سؤال کنی و جواب بدهی، بگویی چه بلدی و چه کسی را می‌شناسی، و دستور ساده بدهی و بفهمی.`
- Situation: The second term of Sara's French course with Monsieur Dubois and Emma: reading, writing, a test and helping each other.

**fr-u15-l01 · درس امروز** (`01-la-lecon.txt`)
- Scene: Monsieur Dubois: «Bonjour ! La leçon de demain: page dix. Regardez le tableau. Écoutez !» Sara whispers to Emma: «Écoute !»
- Chunks (4): `leçon`, `page`, `exercice`, `tableau`
- Small words: none
- Pattern: دستور دادن: écoute (به تو)، écoutez (به شما) — rows: `tu | écoutes | écoute` · `vous | écoutez | écoutez` · `tu | regardes | regarde` · `vous | regardez | regardez`
- Grammar: 33 `imperatif`

**fr-u15-l02 · بخوان و بنویس** (`02-lire-ecrire.txt`)
- Scene: Reading exercise: «Lisez la phrase. Écrivez le mot.» Emma: «Je lis... mais je n'écris pas bien !»
- Chunks (4): `lire`, `écrire`, `mot`, `phrase`
- Small words: none
- Pattern: lire و écrire — rows: `je | lis` · `tu | lis` · `vous | lisez` · `j' | écris` · `tu | écris` · `vous | écrivez`
- Grammar: none (vocabulary lesson)

**fr-u15-l03 · سؤال و جواب** (`03-question-reponse.txt`)
- Scene: Monsieur Dubois asks; nobody answers: «Je demande... qui répond ?» Sara: «Moi ! La réponse, c'est...»
- Chunks (4): `question`, `réponse`, `demander`, `répondre`
- Small words: `demande` (form of demander)
- Pattern: فعل‌های -re: je réponds، j'attends — rows: `je | réponds` · `tu | réponds` · `il | répond` · `vous | répondez` · `j' | attends` · `il | attend`
- Grammar: none (vocabulary lesson)

**fr-u15-l04 · تمام کردی؟** (`04-tu-as-fini.txt`)
- Scene: Test day; Emma: «Tu finis ?» Sara: «Je choisis la réponse... Par exemple ? Voilà, je finis !»
- Chunks (4): `finir`, `choisir`, `exemple`, `par exemple`
- Small words: `choisis` (form of choisir)
- Pattern: finir و choisir: nous finissons — rows: `je | finis` · `tu | finis` · `il | finit` · `nous | finissons` · `vous | finissez` · `ils | finissent`
- Grammar: 32 `verbes-ir`

**fr-u15-l05 · یاد می‌گیرم** (`05-j-apprends.txt`)
- Scene: A new élève arrives; Monsieur Dubois: «Elle apprend le français. Elle comprend un peu.» Emma whispers to Sara: «Je dis bonjour ?» «Oui, dis bonjour !»
- Chunks (3): `apprendre`, `élève`, `dire`
- Small words: `dis` (form of dire)
- Pattern: prendre، comprendre، apprendre: یک خانواده — rows: `j' | apprends` · `il | apprend` · `nous | apprenons` · `ils | apprennent` · `elle | comprend`
- Grammar: 19 `prendre`

**fr-u15-l06 · می‌دانم یا می‌شناسم؟** (`06-savoir-connaitre.txt`)
- Scene: Emma: «Tu connais quelqu'un à la poste ?» Sara: «Je connais Léo... Je ne sais pas son adresse !»
- Chunks (4): `savoir`, `connaître`, `quelqu'un`, `adresse`
- Small words: none
- Pattern: savoir (چیزی را بدانی) و connaître (کسی یا جایی را بشناسی) — rows: `je | sais` · `tu | sais` · `il | sait` · `je | connais` · `tu | connais` · `il | connaît`
- Grammar: none (vocabulary lesson)

**fr-u15-l07 · درست یا غلط؟** (`07-vrai-faux.txt`)
- Scene: Correcting the test: «Vrai ou faux ? C'est facile !» Emma: «Non, c'est difficile... mais c'est important.»
- Chunks (5): `vrai`, `faux`, `facile`, `difficile`, `important`
- Small words: none
- Pattern: c'est + صفت (همیشه بی e) — rows: `c'est | facile` · `c'est | difficile` · `c'est | vrai` · `elle | est | difficile`
- Grammar: 31 `c-est-il-est`

**fr-u15-l08 · کمکم کن!** (`08-aide-moi.txt`)
- Scene: Before the exam Emma panics; Sara: «Continue ! N'oublie pas la leçon ! On travaille ensemble ?» Emma: «Aide-moi, s'il te plaît !»
- Chunks (3): `aider`, `oublier`, `continuer`
- Small words: `aide` (form of aider)
- Pattern: دستور با nous و دستور منفی — rows: `tu | continues | continue` · `nous | continuons | continuons` · `tu | n'oublies | pas | n'oublie | pas` · `tu | es | gentil | sois | gentil` · `vous | êtes | gentils | soyez | gentils`
- Grammar: 33 `imperatif`

### Unit 16: خانهٔ تازه (`16-nouvel-appartement`)

- `unit.txt`: `title: خانهٔ تازه` · `can_do: خانه و اتاق‌هایش را توصیف کنی، بگویی چه چیزی کجاست و از همسایه‌ها و کارهای خانه بگویی.`
- Situation: Chloé needs a flatmate; Sara visits the flat, moves in, meets the neighbours and shows the new home to her family.

**fr-u16-l01 · آپارتمان** (`01-l-appartement.txt`)
- Scene: Chloé shows the flat: «C'est au deuxième étage. Il y a un salon et une grande pièce.» Sara: «Et la chambre ?»
- Chunks (4): `appartement`, `salon`, `pièce`, `deuxième`
- Small words: none
- Pattern: دوم، سوم: -ième — rows: `deux | deuxième` · `trois | troisième` · `un | premier`
- Grammar: none (vocabulary lesson)

**fr-u16-l02 · خانهٔ نو** (`02-nouvel-appartement.txt`)
- Scene: Sara looks around: «Les toilettes sont où ? Oh, il y a un jardin ! Et les murs sont nouveaux !»
- Chunks (4): `toilettes`, `jardin`, `mur`, `nouveau`
- Small words: `oh` (اوه)
- Pattern: nouveau، nouvelle، nouvel — rows: `un | nouveau | lit` · `une | nouvelle | chaise` · `un | nouvel | appartement` · `de | nouveaux | murs`
- Grammar: 30 `adjectifs-place`

**fr-u16-l03 · باز، بسته** (`03-ouvert-ferme.txt`)
- Scene: The window won't open; Hugo comes to help: «J'ouvre la fenêtre... Ferme la porte !» «La porte est fermée.»
- Chunks (4): `ouvrir`, `fermer`, `ouvert`, `fermé`
- Small words: `ferme !` (imperative of fermer); `fermée` (feminine)
- Pattern: ouvrir مثل فعل‌های -er صرف می‌شود — rows: `j' | ouvre` · `tu | ouvres` · `il | ouvre` · `vous | ouvrez`
- Grammar: 32 `verbes-ir`

**fr-u16-l04 · همسایه** (`04-le-voisin.txt`)
- Scene: Moving day; a neighbour greets them on the landing: «Bonjour, je suis la voisine !» Sara and Chloé clean: «C'est sale... Je lave, tu laves, c'est propre !»
- Chunks (4): `voisin`, `propre`, `sale`, `laver`
- Small words: `lave، laves` (forms of laver)
- Pattern: مرد و زن: voisin، voisine — rows: `un | voisin | une | voisine` · `un | ami | une | amie` · `un | cousin | une | cousine` · `un | étudiant | une | étudiante`
- Grammar: 02 `un-une`, 29 `adjectifs-accord`

**fr-u16-l05 · تنها نیستم** (`05-seule.txt`)
- Scene: Video call with Maryam: «Tu vis seule ?» Sara: «Non ! Je vis avec Chloé. L'autre chambre est à elle.»
- Chunks (3): `vivre`, `seul`, `autre`
- Small words: `seule` (feminine)
- Pattern: vivre: زندگی می‌کنم — rows: `je | vis` · `tu | vis` · `il | vit` · `nous | vivons`
- Grammar: none (vocabulary lesson)

**fr-u16-l06 · بالا و پایین** (`06-monter-descendre.txt`)
- Scene: The big sofa does not fit in the lift: «Je monte, tu descends ! On entre... On sort !»
- Chunks (4): `monter`, `descendre`, `entrer`, `sortir`
- Small words: `monte، descends` (forms)
- Pattern: sortir: می‌روم بیرون — rows: `je | sors` · `tu | sors` · `il | sort` · `nous | sortons` · `ils | sortent`
- Grammar: 32 `verbes-ir`

**fr-u16-l07 · معرفی می‌کنم** (`07-je-te-presente.txt`)
- Scene: A small housewarming; Sara: «Je vous présente Chloé !» Emma gives a cadeau. Sara shows the flat: «Je montre le salon... Je suis très heureuse !»
- Chunks (4): `présenter`, `montrer`, `cadeau`, `heureux`
- Small words: `heureuse` (feminine); `montre` (form of montrer)
- Pattern: معرفی کردن: je vous présente — rows: `je | vous | présente | Chloé` · `voici | Chloé` · `c'est | Emma`
- Grammar: 14 `pronoms-toniques`

### Unit 17: تلفن و کار (`17-telephone-travail`)

- `unit.txt`: `title: تلفن و کار` · `can_do: تلفن بزنی و جواب بدهی، پیام و ایمیل بفرستی، از شغل‌ها بگویی و برای یک کار پاره‌وقت درخواست بدهی.`
- Situation: Sara looks for a part-time job: calls, e-mails, job ads, and a trial day as a waitress in the café of unit 1.

**fr-u17-l01 · الو؟** (`01-allo.txt`)
- Scene: Sara's phone rings: «Allô ? Oui, c'est Sara. Un moment, s'il vous plaît.» Later: «J'appelle le café.»
- Chunks (4): `allô`, `appeler`, `téléphoner`, `moment`
- Small words: none
- Pattern: appeler: j'appelle (ll) ولی nous appelons — rows: `j' | appelle` · `tu | appelles` · `il | appelle` · `nous | appelons` · `vous | appelez`
- Grammar: 06 `verbes-er`

**fr-u17-l02 · یک پیام** (`02-un-message.txt`)
- Scene: Sara writes to the café on her laptop: «J'envoie un e-mail... Il n'y a pas d'internet !» A message from Léo arrives.
- Chunks (5): `message`, `e-mail`, `internet`, `ordinateur`, `envoyer`
- Small words: none
- Pattern: envoyer: j'envoie — rows: `j' | envoie` · `tu | envoies` · `il | envoie` · `nous | envoyons`
- Grammar: 06 `verbes-er`

**fr-u17-l03 · شغلت چیه؟** (`03-quel-metier.txt`)
- Scene: Emma asks the friends about their parents: «Quel est le métier de ton père ?» Inès: «Il est ingénieur. Ma mère est secrétaire dans un bureau.»
- Chunks (4): `métier`, `bureau`, `ingénieur`, `secrétaire`
- Small words: none
- Pattern: شغل بدون un: il est ingénieur — rows: `il | est | ingénieur` · `elle | est | secrétaire` · `c'est | un | ingénieur` · `c'est | une | secrétaire`
- Grammar: 31 `c-est-il-est`

**fr-u17-l04 · پلیس، پرستار** (`04-policier-infirmier.txt`)
- Scene: A job fair poster at the university; Sara reads: «Policier, infirmière, chauffeur, actrice...»
- Chunks (4): `policier`, `infirmier`, `chauffeur`, `acteur`
- Small words: none
- Pattern: شغل برای زن: infirmière، actrice — rows: `un | infirmier | une | infirmière` · `un | acteur | une | actrice` · `un | chanteur | une | chanteuse` · `un | vendeur | une | vendeuse`
- Grammar: 29 `adjectifs-accord`

**fr-u17-l05 · کار در کافه** (`05-serveuse.txt`)
- Scene: The café owner: «J'ai besoin d'une serveuse.» Sara: «Je suis étudiante, mais j'ai besoin de travail !»
- Chunks (3): `vendeur`, `besoin`, `avoir besoin de`
- Small words: `serveuse` (گارسون زن)
- Pattern: avoir besoin de — rows: `j'ai | besoin | de | travail` · `j'ai | besoin | d'argent` · `tu | as | besoin | de | quelque | chose`
- Grammar: 05 `avoir`

**fr-u17-l06 · متأسفم!** (`06-desolee.txt`)
- Scene: First day as a waitress, Sara drops a cup: «Oh, je suis désolée !» The Serveur: «Pas de problème. Bonne chance !» Sara is a bit triste.
- Chunks (4): `désolé`, `triste`, `chance`, `bonne chance`
- Small words: none
- Pattern: désolé و désolée — rows: `il | est | désolé` · `elle | est | désolée` · `il | est | triste` · `elle | est | triste`
- Grammar: 29 `adjectifs-accord`

**fr-u17-l07 · رادیو** (`07-la-radio.txt`)
- Scene: Quiet afternoon in the café: the radio plays; an old man reads his lettre. «Tu entends ? C'est une chanson iranienne !»
- Chunks (3): `radio`, `lettre`, `entendre`
- Small words: none
- Pattern: entendre مثل attendre — rows: `j' | entends` · `tu | entends` · `il | entend` · `vous | entendez`
- Grammar: none (vocabulary lesson)

**fr-u17-l08 · زندگی در لیون** (`08-la-vie.txt`)
- Scene: After work Sara and Léo walk by the river: «Tu aimes la vie ici ?» Sara: «Oui ! Je crois que tout le monde est gentil ici.» Léo: «Le monde est petit: Lyon, Téhéran...»
- Chunks (3): `vie`, `monde`, `croire`
- Small words: none
- Pattern: croire: فکر می‌کنم که ... — rows: `je | crois` · `tu | crois` · `il | croit` · `je | crois | que`
- Grammar: none (vocabulary lesson)

### Unit 18: پیش دکتر (`18-chez-le-medecin`)

- `unit.txt`: `title: پیش دکتر` · `can_do: بگویی کجایت درد می‌کند، وقت دکتر بگیری، توصیه‌ها را بفهمی و دارو بخری.`
- Situation: Sara catches a winter flu: the doctor, the pharmacy, staying in bed, and friends who look after her.

**fr-u18-l01 · حالم خوب نیست** (`01-ca-ne-va-pas.txt`)
- Scene: Morning; Chloé: «Ça va, Sara ?» «Non, ça va mal. Je ne vais pas bien. Je suis malade.» «Il faut aller chez le médecin !»
- Chunks (4): `aller bien`, `mal`, `malade`, `médecin`
- Small words: none
- Pattern: حال با aller: je vais bien — rows: `je | vais | bien` · `je | ne | vais | pas | bien` · `vous | allez | bien` · `comment | allez-vous`
- Grammar: 10 `aller`

**fr-u18-l02 · سرم درد می‌کند** (`02-j-ai-mal.txt`)
- Scene: At the doctor's; the Médecin: «Vous avez mal où ?» Sara: «J'ai mal à la tête et au ventre.»
- Chunks (5): `avoir mal`, `tête`, `ventre`, `dos`, `dent`
- Small words: none
- Pattern: درد: j'ai mal à la، au، aux — rows: `j'ai | mal | à | la | tête` · `j'ai | mal | au | ventre` · `j'ai | mal | au | dos` · `j'ai | mal | aux | dents`
- Grammar: 24 `au-aux`

**fr-u18-l03 · بدن** (`03-le-corps.txt`)
- Scene: The doctor examines Sara: «Levez le bras... la jambe... la main.» A poster of the corps on the wall.
- Chunks (5): `corps`, `bras`, `jambe`, `main`, `doigt`
- Small words: `levez` (imperative of lever)
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u18-l04 · صورت** (`04-le-visage.txt`)
- Scene: Hugo makes a funny drawing of Sara's sick face: «Le nez rouge, la bouche, une oreille... et le cœur !»
- Chunks (5): `visage`, `bouche`, `nez`, `oreille`, `cœur`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u18-l05 · از کی؟** (`05-depuis.txt`)
- Scene: The Médecin: «Vous êtes malade depuis quand ?» «Depuis lundi.» «Voilà un médicament. Ça ne va pas ? Alors, allez à l'hôpital.»
- Chunks (3): `médicament`, `hôpital`, `depuis`
- Small words: none
- Pattern: depuis: از ... تا حالا — rows: `depuis | lundi` · `depuis | deux | jours` · `depuis | une | semaine` · `depuis | quand`
- Grammar: none (vocabulary lesson)

**fr-u18-l06 · استراحت کن!** (`06-repose-toi.txt`)
- Scene: Back home Chloé tucks Sara in: «Couche-toi ! Repose-toi ! Ne te lève pas !» Madame Roux brings soup: «Reposez-vous, Sara. Bonne journée !»
- Chunks (2): `rapide`, `journée`
- Small words: none
- Pattern: دستور با فعل ضمیری: repose-toi — rows: `tu | te | reposes | repose-toi` · `tu | te | couches | couche-toi` · `vous | vous | reposez | reposez-vous` · `ne | te | lève | pas | بلند نشو!`
- Grammar: 33 `imperatif`, 25 `verbes-pronominaux`

### Unit 19: سفر (`19-en-voyage`)

- `unit.txt`: `title: سفر` · `can_do: بلیت بخری، در ایستگاه و فرودگاه راهت را پیدا کنی و از شهرها و کشورها بگویی.`
- Situation: Spring holidays: Sara travels by train to Paris and the sea with Emma, and plans a trip to the mountains; her brother Reza flies in.

**fr-u19-l01 · در ایستگاه قطار** (`01-a-la-gare.txt`)
- Scene: At Lyon station Sara buys a billet: «Le train pour Paris part à quelle heure ?» «Il part à 10 heures et arrive à midi.»
- Chunks (5): `gare`, `train`, `billet`, `partir`, `arriver`
- Small words: `arrive` (form of arriver)
- Pattern: partir: راه می‌افتم — rows: `je | pars` · `tu | pars` · `il | part` · `nous | partons` · `ils | partent`
- Grammar: 32 `verbes-ir`

**fr-u19-l02 · در فرودگاه** (`02-a-l-aeroport.txt`)
- Scene: Sara waits for Reza at the airport: «L'avion vient d'arriver !» Reza comes out: «Tu as ta valise ? Ton passeport ?»
- Chunks (4): `aéroport`, `avion`, `valise`, `passeport`
- Small words: none
- Pattern: venir de + مصدر: «همین الان ...» — rows: `je | viens | de | manger` · `il | vient | d' | arriver` · `nous | venons | de | partir`
- Grammar: 11 `venir`

**fr-u19-l03 · به فرانسه، به ایران** (`03-en-france.txt`)
- Scene: On the train Emma and Sara talk about travel: «Je vais en Italie, au Canada... Et toi ?» «Je voudrais voyager en Iran avec toi !»
- Chunks (5): `voyage`, `voyager`, `bon voyage`, `touriste`, `visiter`
- Small words: none
- Pattern: کشورها: en France، au Canada — rows: `à | Paris` · `en | France` · `en | Iran` · `au | Canada` · `au | Japon`
- Grammar: 36 `villes-pays`

**fr-u19-l04 · از ایران آمده** (`04-d-iran.txt`)
- Scene: A tourist on the train asks: «Vous venez d'où ?» Reza: «Je viens d'Iran.» Emma: «Moi, je viens d'Angleterre.»
- Chunks (4): `bateau`, `moto`, `vélo`, `faire du vélo`
- Small words: none
- Pattern: از کشور: de France، du Canada، d'Iran — rows: `de | France` · `d' | Iran` · `du | Canada` · `du | Japon`
- Grammar: 36 `villes-pays`

**fr-u19-l05 · بیرون شهر** (`05-a-la-campagne.txt`)
- Scene: A day out of the city by bike: «La campagne, un petit village, la route... et la montagne là-bas !»
- Chunks (4): `campagne`, `village`, `route`, `montagne`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**fr-u19-l06 · حیوان‌ها** (`06-les-animaux.txt`)
- Scene: On the farm road: «Regarde ! Une vache, des chevaux... et un oiseau !»
- Chunks (3): `animal`, `cheval`, `vache`
- Small words: none
- Pattern: جمع -al: animal → animaux — rows: `un | animal | des | animaux` · `un | cheval | des | chevaux` · `un | journal | des | journaux`
- Grammar: 04 `pluriel`

### Unit 20: آن روزها (`20-souvenirs`)

- `unit.txt`: `title: آن روزها` · `can_do: بگویی دیروز، آخر هفته و در سفر چه کردی، کجا رفتی و کی برگشتی.`
- Situation: June, the end of Sara's first year: on Monday mornings the friends tell their weekends, Sara writes to her mother about Reza's visit, and the year ends with a party.

**fr-u20-l01 · دیروز چه کار کردی؟** (`01-hier.txt`)
- Scene: Monday in the residence kitchen; Hugo: «Tu as passé un bon week-end ?» Sara: «Oui ! Samedi dernier, j'ai dansé et j'ai mangé chez Inès.»
- Chunks (3): `hier`, `dernier`, `passer`
- Small words: none
- Pattern: گذشته با avoir: j'ai + فعل با é — rows: `j'ai | parlé` · `tu | as | mangé` · `il | a | regardé` · `nous | avons | dansé` · `vous | avez | passé` · `ils | ont | chanté`
- Grammar: 26 `passe-compose-avoir`

**fr-u20-l02 · هنوز نه!** (`02-pas-encore.txt`)
- Scene: Léo: «Tu as déjà mangé ?» Sara: «Non, pas encore... Oh non, j'ai oublié la clé !» She has rencontré Chloé in the stairs.
- Chunks (2): `déjà`, `rencontrer`
- Small words: none
- Pattern: منفی و سؤال در گذشته — rows: `je | n'ai | pas | mangé` · `tu | as | déjà | mangé` · `je | n'ai | pas | encore | mangé` · `est-ce | que | tu | as | oublié`
- Grammar: 26 `passe-compose-avoir`

**fr-u20-l03 · تمام کردم!** (`03-j-ai-fini.txt`)
- Scene: Exam week; Emma: «J'ai fini ! J'ai choisi la réponse.» Sara: «Moi, j'ai attendu la fin... et j'ai dormi pendant l'histoire de Monsieur Dubois !»
- Chunks (2): `histoire`, `fin`
- Small words: none
- Pattern: -ir → i، -re → u — rows: `finir | fini` · `choisir | choisi` · `dormir | dormi` · `attendre | attendu` · `répondre | répondu` · `entendre | entendu`
- Grammar: 27 `passe-compose-participes`

**fr-u20-l04 · دریا را دیدم!** (`04-j-ai-vu-la-mer.txt`)
- Scene: Sara's photos of the trip with Emma: «J'ai vu la mer ! On a bu un jus sur la plage. J'ai eu froid... mais j'ai été très heureuse.»
- Chunks (2): `mer`, `plage`
- Small words: none
- Pattern: شکل‌های خاص با u: vu، lu، bu، eu — rows: `voir | vu` · `lire | lu` · `boire | bu` · `avoir | eu` · `être | été` · `vouloir | voulu` · `pouvoir | pu` · `devoir | dû`
- Grammar: 27 `passe-compose-participes`

**fr-u20-l05 · چه کار کردی؟** (`05-j-ai-fait.txt`)
- Scene: Sara tells Madame Roux about her Sunday: «J'ai fait les courses, j'ai lu le journal, j'ai pris un café et j'ai écrit à ma mère.»
- Chunks (1): `journal`
- Small words: none
- Pattern: شکل‌های خاص: fait، pris، mis، dit، écrit — rows: `faire | fait` · `prendre | pris` · `comprendre | compris` · `apprendre | appris` · `mettre | mis` · `dire | dit` · `écrire | écrit`
- Grammar: 27 `passe-compose-participes`

**fr-u20-l06 · رفتم و آمدم** (`06-je-suis-allee.txt`)
- Scene: Sara writes to Maryam about Reza's visit: «Reza est arrivé lundi. Nous sommes allés au lac et dans la forêt. Il est parti vendredi.»
- Chunks (2): `lac`, `forêt`
- Small words: none
- Pattern: گذشته با être برای رفتن و آمدن — rows: `je | suis | allé` · `elle | est | allée` · `il | est | arrivé` · `nous | sommes | allés` · `il | est | parti` · `ils | sont | partis`
- Grammar: 28 `passe-compose-etre`

**fr-u20-l07 · ماندم و برگشتم** (`07-je-suis-restee.txt`)
- Scene: Hugo asks about the weekend: «Tu es sortie ?» Sara: «Non, je suis restée à la maison. Chloé est rentrée tard.»
- Chunks (2): `rester`, `rentrer`
- Small words: none
- Pattern: فعل‌های دیگر با être — rows: `je | suis | restée` · `elle | est | rentrée` · `il | est | monté` · `il | est | descendu` · `elle | est | entrée` · `elle | est | sortie`
- Grammar: 28 `passe-compose-etre`

**fr-u20-l08 · قدم زدم** (`08-je-me-suis-promenee.txt`)
- Scene: Sunday morning by the river; Sara to Emma: «Je me suis levée tôt et je me suis promenée.» Emma: «Moi, je me suis couchée à trois heures !»
- Chunks (1): `se promener`
- Small words: none
- Pattern: فعل ضمیری در گذشته: با être — rows: `je | me | suis | levée` · `je | me | suis | promenée` · `elle | s'est | couchée` · `nous | nous | sommes | promenés`
- Grammar: 28 `passe-compose-etre`, 25 `verbes-pronominaux`

**fr-u20-l09 · یک سال در لیون** (`09-une-annee.txt`)
- Scene: The end-of-year fête in the residence kitchen; everyone tells one memory. Sara: «Une année à Lyon ! J'ai appris le français, j'ai rencontré des amis... Merci pour tout !»
- Chunks (2): `année`, `fête`
- Small words: none
- Pattern: جمع‌بندی: avoir یا être؟ — rows: `j'ai | mangé` · `j'ai | rencontré` · `j'ai | vu` · `je | suis | allée` · `je | me | suis | promenée`
- Grammar: 26 `passe-compose-avoir`, 27 `passe-compose-participes`, 28 `passe-compose-etre`

## 4. Coverage

### 4a. Every card word of A1.tsv and the lesson that makes it a chunk

In the order and under the headings of A1.tsv. `u01` = unit 1 (written). Card words are the 657 lines without `no_card` and not colloquial; the five colloquial words (`salut`, `papa`, `maman`, `télé`, `sympa`) have no card and can only be small words (`salut` is one in fr-u01-l05).

**first words: greetings, people, être and avoir** (51): `bonjour` u01; `merci` u01; `oui` u01; `non` u01; `être` u03-l02; `c'est ça` u02-l01; `avoir` u04-l03; `homme` u03-l02; `femme` u03-l02; `enfant` u09-l02; `garçon` u03-l06; `fille` u03-l06; `ami` u02-l03; `nom` u03-l08; `s'appeler` u03-l08; `je suis` u01; `tu es` u01; `vous êtes` u01; `je m'appelle` u01; `tu t'appelles comment` u01; `et toi` u01; `et vous` u01; `aller` u07-l01; `bien` u01; `très` u01; `bon` u05-l08; `grand` u02-l05; `petit` u02-l05; `maison` u09-l04; `ici` u02-l03; `là` u02-l03; `où` u02-l03; `qui` u03-l06; `quoi` u05-l06; `comment` u03-l08; `au revoir` u01; `parler` u03-l03; `français-noun` u03-l03; `ça va` u01; `il y a` u04-l06; `monsieur` u03-l02; `madame` **engine**; `s'il vous plaît` u01; `s'il te plaît` u05-l06; `pardon` u01; `excusez-moi` u03-l08; `d'accord` u06-l08; `être d'accord` u10-l05; `faire` u06-l07; `mal` u18-l01; `aller bien` u18-l01

**first things and everyday verbs** (18): `aimer` u06-l02; `manger` u05-l07; `boire` u05-l06; `habiter` u06-l01; `travailler` u06-l03; `livre` u02-l01; `voiture` u04-l03; `eau` u05-l05; `pain` u05-l02; `café` u01; `ville` u02-l08; `rue` u06-l01; `école` u02-l08; `travail` u06-l03; `famille` u09-l01; `table` u02-l02; `chien` u04-l07; `chat` u04-l07

**question words and small words that build sentences** (34): `pourquoi` u06-l05; `quand` u06-l06; `combien` u04-l05; `quel` u04-l04; `parce que` u06-l05; `mais` u03-l04; `ou` u05-l06; `avec` u03-l07; `pour` u02-l06; `sans` u05-l08; `dans` u02-l04; `sur` u02-l04; `sous` u02-l04; `chez` u03-l07; `aussi` u03-l07; `beaucoup` u02-l07; `peu` u14-l07; `un peu` u03-l03; `trop` u13-l09; `plus` u09-l07; `moins` u09-l07; `tout` u14-l07; `chaque` u12-l08; `rien` u14-l04; `quelque chose` u14-l04; `quelqu'un` u15-l06; `voilà` u02-l07; `voici` u02-l07; `alors` u06-l05; `peut-être` u10-l02; `ensemble` u03-l07; `comme` u09-l07; `bien sûr` u10-l02; `vraiment` u06-l05

**the most common verbs** (36): `vouloir` u14-l01; `je voudrais` u05-l01; `pouvoir` u14-l02; `devoir` u14-l05; `falloir` u14-l05; `savoir` u15-l06; `connaître` u15-l06; `venir` u03-l05; `prendre` u12-l02; `voir` u10-l02; `dire` u15-l05; `regarder` u06-l04; `écouter` u06-l04; `lire` u15-l02; `écrire` u15-l02; `donner` u14-l06; `mettre` u14-l06; `chercher` u06-l06; `trouver` u06-l06; `attendre` u07-l07; `comprendre` u07-l08; `apprendre` u15-l05; `aider` u15-l08; `ouvrir` u16-l03; `fermer` u16-l03; `arriver` u19-l01; `partir` u19-l01; `sortir` u16-l06; `entrer` u16-l06; `dormir` u12-l07; `penser` u10-l05; `demander` u15-l03; `répondre` u15-l03; `commencer` u08-l05; `finir` u15-l04; `jouer` u10-l03

**the most common nouns and adjectives** (43): `chose` u02-l06; `idée` u10-l05; `bonne idée` u10-l05; `problème` u04-l07; `pas de problème` u04-l07; `monde` u17-l08; `tout le monde` u09-l08; `personne` u09-l08; `gens` u09-l08; `vie` u17-l08; `temps` u10-l04; `avoir le temps` u10-l04; `tout le temps` u12-l08; `de temps en temps` u12-l08; `jour` u12-l08; `tous les jours` u12-l08; `an` u04-l04; `année` u20-l09; `heure` u08-l01; `fois` u07-l08; `moment` u17-l01; `pays` u03-l05; `argent` u14-l05; `porte` u02-l04; `main` u18-l03; `tête` u18-l02; `besoin` u17-l05; `avoir besoin de` u17-l05; `nouveau` u16-l02; `vieux` u09-l05; `jeune` u09-l05; `beau` u13-l09; `joli` u13-l09; `autre` u16-l05; `premier` u11-l07; `dernier` u20-l01; `seul` u16-l05; `vrai` u15-l07; `faux` u15-l07; `facile` u15-l07; `difficile` u15-l07; `important` u15-l07; `libre` u10-l04

**numbers** (29): `zéro` u04-l01; `un-num` u04-l01; `deux` u04-l01; `trois` u04-l01; `quatre` u04-l01; `cinq` u04-l01; `six` u04-l02; `sept` u04-l02; `huit` u04-l02; `neuf` u04-l02; `dix` u04-l02; `onze` u04-l04; `douze` u04-l04; `treize` u04-l05; `quatorze` u04-l05; `quinze` u04-l05; `seize` u04-l05; `vingt` u05-l03; `trente` u05-l04; `quarante` u05-l04; `cinquante` u05-l04; `soixante` u05-l04; `soixante-dix` u13-l08; `quatre-vingts` u13-l08; `quatre-vingt-dix` u13-l08; `cent` u13-l08; `mille` u13-l08; `numéro` u04-l02; `deuxième` u16-l01

**family** (16): `père` u09-l01; `mère` u09-l01; `parent` u09-l02; `frère` u09-l01; `sœur` u09-l01; `fils` u09-l02; `mari` u09-l04; `bébé` u09-l02; `grand-père` u09-l03; `grand-mère` u09-l03; `grands-parents` u09-l03; `oncle` u09-l03; `tante` u09-l03; `cousin` u09-l04; `marié` u09-l04; `célibataire` u09-l04

**identity** (11): `prénom` u03-l08; `âge` u04-l04; `adresse` u15-l06; `nationalité` u03-l05; `iranien` u03-l01; `français` u03-l01; `anglais` u03-l04; `allemand` u03-l04; `langue` u03-l04; `persan` u03-l03; `anglais-noun` u03-l03

**time: parts of the day, days, months, seasons** (78): `semaine` u08-l04; `mois` u11-l07; `minute` u08-l01; `matin` u08-l02; `midi` u08-l01; `après-midi` u08-l02; `soir` u08-l02; `ce soir` u06-l08; `nuit` u08-l02; `journée` u18-l06; `soirée` u14-l07; `bonne nuit` u01; `bonne journée` u01; `bonne soirée` u14-l07; `week-end` u08-l04; `lundi` u08-l03; `mardi` u08-l03; `mercredi` u08-l03; `jeudi` u08-l03; `vendredi` u08-l03; `samedi` u08-l04; `dimanche` u08-l04; `janvier` u11-l05; `février` u11-l05; `mars` u11-l05; `avril` u11-l05; `mai` u11-l05; `juin` u11-l05; `juillet` u11-l06; `août` u11-l06; `septembre` u11-l06; `octobre` u11-l06; `novembre` u11-l06; `décembre` u11-l06; `printemps` u11-l04; `été` u11-l04; `automne` u11-l04; `hiver` u11-l04; `saison` u11-l04; `date` u11-l07; `anniversaire` u11-l07; `bon anniversaire` u11-l07; `fête` u20-l09; `maintenant` u08-l02; `aujourd'hui` u08-l04; `demain` u08-l07; `à demain` u01; `hier` u20-l01; `prochain` u10-l04; `tôt` u08-l06; `tard` u08-l06; `à tout à l'heure` u08-l07; `à plus tard` u08-l07; `bientôt` u08-l07; `à bientôt` u08-l07; `toujours` u08-l08; `souvent` u08-l08; `parfois` u08-l08; `jamais` u08-l08; `encore` u07-l08; `déjà` u20-l02; `avant` u12-l04; `après` u12-l04; `pendant` u12-l07; `vers` u08-l05; `depuis` u18-l05; `d'abord` u12-l01; `puis` u12-l01; `ensuite` u12-l04; `enfin` u12-l04; `demi` u08-l01; `quart` u08-l01; `fin` u20-l03; `rendez-vous` u08-l05; `avoir rendez-vous` u08-l05; `retard` u08-l06; `être en retard` u08-l06; `à l'heure` u08-l05

**more everyday verbs** (18): `préférer` u13-l07; `entendre` u17-l07; `monter` u16-l06; `descendre` u16-l06; `rester` u20-l07; `rentrer` u20-l07; `vivre` u16-l05; `passer` u20-l01; `montrer` u16-l07; `oublier` u15-l08; `choisir` u15-l04; `envoyer` u17-l02; `rencontrer` u20-l02; `présenter` u16-l07; `inviter` u06-l08; `croire` u17-l08; `continuer` u15-l08; `appeler` u17-l01

**food and drink** (56): `thé` u05-l01; `lait` u05-l05; `jus` u05-l01; `boisson` u05-l06; `bouteille` u14-l03; `verre` u14-l03; `faim` **engine**; `avoir faim` u04-l08; `soif` **engine**; `avoir soif` u04-l08; `repas` u12-l05; `petit-déjeuner` u12-l02; `prendre le petit-déjeuner` u12-l02; `déjeuner` u12-l05; `dîner` u06-l08; `viande` u05-l05; `poisson` u13-l02; `poulet` u12-l05; `œuf` u12-l02; `riz` u12-l05; `pâtes` u12-l05; `légume` u13-l01; `fruit` u05-l07; `pomme` u05-l07; `orange` u05-l07; `banane` u05-l07; `tomate` u13-l01; `pomme de terre` u13-l01; `salade` u13-l01; `fromage` u05-l05; `beurre` u12-l02; `sucre` u05-l05; `sel` u05-l08; `soupe` u13-l02; `gâteau` u05-l02; `chocolat` u06-l02; `glace` u05-l08; `dessert` u05-l08; `croissant` u05-l01; `baguette` u05-l02; `délicieux` u14-l02; `sandwich` u05-l01; `cuisine` u06-l07; `faire la cuisine` u06-l07; `restaurant` u14-l01; `menu` u14-l01; `addition` u14-l05; `commander` u14-l02; `réserver` u14-l01; `tasse` u14-l03; `assiette` u14-l03; `couteau` u14-l04; `fourchette` u14-l04; `cuillère` u14-l04; `cuisiner` u14-l06; `kilo` u13-l01

**home** (30): `appartement` u16-l01; `chambre` u02-l05; `salon` u16-l01; `salle de bain` u12-l03; `douche` u12-l03; `prendre une douche` u12-l03; `toilettes` u16-l02; `lit` u02-l05; `chaise` u02-l02; `fenêtre` u02-l05; `clé` u02-l02; `étage` u04-l06; `escalier` u04-l06; `pièce` u16-l01; `mur` u16-l02; `lampe` u02-l02; `canapé` u12-l06; `immeuble` u04-l06; `laver` u16-l04; `jardin` u16-l02; `télévision` u12-l06; `ordinateur` u17-l02; `se lever` u12-l01; `se réveiller` u12-l01; `se laver` u12-l03; `s'habiller` u12-l03; `se coucher` u12-l07; `s'asseoir` u12-l06; `se reposer` u12-l06; `se promener` u20-l08

**town, shops, transport, travel** (62): `café-2` u07-l02; `magasin` u07-l06; `supermarché` u13-l02; `marché` u07-l02; `boulangerie` u05-l02; `courses` u06-l07; `faire les courses` u06-l07; `acheter` u13-l02; `payer` u05-l04; `coûter` u05-l03; `vendre` u13-l09; `prix` u05-l03; `euro` u05-l03; `cher` u05-l03; `sac` u02-l01; `cadeau` u16-l07; `carte` u13-l09; `banque` u07-l01; `poste` u07-l01; `pharmacie` u07-l01; `parc` u07-l02; `place` u07-l06; `centre` u06-l01; `quartier` u06-l01; `village` u19-l05; `voisin` u16-l04; `route` u19-l05; `traverser` u07-l04; `musée` u07-l02; `cinéma` u07-l02; `bibliothèque` u07-l06; `piscine` u07-l06; `hôtel` u02-l08; `bus` u07-l07; `train` u19-l01; `métro` u07-l07; `taxi` u07-l07; `vélo` u19-l04; `faire du vélo` u19-l04; `moto` u19-l04; `avion` u19-l02; `bateau` u19-l04; `gare` u19-l01; `aéroport` u19-l02; `ticket` u07-l07; `billet` u19-l01; `pied` u07-l03; `aller à pied` u07-l03; `voyage` u19-l03; `bon voyage` u19-l03; `voyager` u19-l03; `vacances` u10-l08; `partir en vacances` u10-l08; `bonnes vacances` u10-l08; `valise` u19-l02; `passeport` u19-l02; `touriste` u19-l03; `visiter` u19-l03; `mer` u20-l04; `plage` u20-l04; `montagne` u19-l05; `campagne` u19-l05

**clothes** (15): `vêtement` u13-l03; `pantalon` u13-l03; `chemise` u13-l03; `t-shirt` u13-l06; `pull` u13-l03; `jean` u13-l06; `robe` u13-l03; `jupe` u13-l06; `veste` u13-l06; `manteau` u13-l06; `chaussure` u13-l07; `chaussette` u13-l07; `chapeau` u13-l07; `lunettes` u09-l06; `porter` u13-l06

**body and health** (20): `corps` u18-l03; `œil` u09-l06; `bouche` u18-l04; `nez` u18-l04; `oreille` u18-l04; `cheveu` u09-l06; `visage` u18-l04; `dent` u18-l02; `bras` u18-l03; `doigt` u18-l03; `jambe` u18-l03; `dos` u18-l02; `ventre` u18-l02; `cœur` u18-l04; `avoir mal` u18-l02; `malade` u18-l01; `médecin` u18-l01; `hôpital` u18-l05; `médicament` u18-l05; `fatigué` u12-l07

**weather and nature** (25): `temps-2` u11-l01; `chaud` u11-l02; `froid` u11-l02; `avoir chaud` u04-l08; `avoir froid` u04-l08; `faire beau` u11-l01; `faire chaud` u11-l02; `faire froid` u11-l02; `mauvais` u11-l01; `soleil` u11-l01; `pluie` u11-l03; `pleuvoir` u11-l03; `neige` u11-l03; `neiger` u11-l03; `vent` u11-l02; `nuage` u11-l03; `ciel` u11-l08; `arbre` u11-l08; `fleur` u11-l08; `forêt` u20-l06; `lac` u20-l06; `animal` u19-l06; `oiseau` u11-l08; `cheval` u19-l06; `vache` u19-l06

**colours** (14): `couleur` u13-l04; `rouge` u13-l04; `bleu` u13-l04; `vert` u13-l04; `jaune` u13-l04; `noir` u13-l04; `blanc` u13-l05; `gris` u13-l05; `orange-adj` u13-l05; `rose` u13-l05; `marron` u13-l05; `violet` u13-l05; `blond` u09-l05; `brun` u09-l05

**free time and media** (32): `sport` u10-l01; `faire du sport` u10-l01; `football` u10-l01; `jouer au football` u10-l01; `tennis` u10-l03; `jeu` u10-l07; `match` u10-l07; `musique` u06-l02; `chanson` u10-l07; `chanter` u06-l04; `danser` u06-l04; `guitare` u10-l03; `jouer de la guitare` u10-l03; `piano` u10-l03; `film` u10-l02; `photo` u09-l08; `prendre une photo` u09-l08; `histoire` u20-l03; `chance` u17-l06; `bonne chance` u17-l06; `nager` u10-l06; `courir` u10-l06; `marcher` u10-l06; `téléphone` u04-l03; `portable` u04-l03; `téléphoner` u17-l01; `message` u17-l02; `e-mail` u17-l02; `internet` u17-l02; `lettre` u17-l07; `journal` u20-l05; `radio` u17-l07

**work and school** (33): `métier` u17-l03; `bureau` u17-l03; `professeur` u03-l01; `étudiant` u03-l01; `élève` u15-l05; `ingénieur` u17-l03; `vendeur` u17-l05; `serveur` u14-l02; `secrétaire` u17-l03; `policier` u17-l04; `infirmier` u17-l04; `cuisinier` u14-l06; `chauffeur` u17-l04; `acteur` u17-l04; `chanteur` u10-l07; `classe` u03-l02; `cours` u06-l03; `leçon` u15-l01; `cahier` u02-l06; `stylo` u02-l01; `crayon` u02-l06; `tableau` u15-l01; `mot` u15-l02; `phrase` u15-l02; `question` u15-l03; `réponse` u15-l03; `exercice` u15-l01; `exemple` u15-l04; `par exemple` u15-l04; `page` u15-l01; `université` u02-l08; `étudier` u06-l03; `répéter` u07-l08

**feelings and character** (24): `content` u09-l07; `heureux` u16-l07; `triste` u17-l06; `désolé` u17-l06; `adorer` u06-l02; `détester` u06-l02; `gentil` u03-l06; `sympathique` u03-l06; `intelligent` u09-l07; `gros` u09-l05; `mince` u09-l05; `long` u09-l06; `court` u09-l06; `rapide` u18-l06; `vite` u08-l06; `super` u10-l05; `ouvert` u16-l03; `fermé` u16-l03; `propre` u16-l04; `sale` u16-l04; `enchanté` u01; `bienvenue` u02-l07; `de rien` u02-l07; `allô` u17-l01

**place and direction** (12): `loin` u07-l03; `près` u07-l03; `là-bas` u07-l03; `devant` u07-l05; `derrière` u07-l05; `entre` u07-l05; `à côté de` u07-l05; `en face de` u07-l05; `droite` u07-l04; `gauche` u07-l04; `tout droit` u07-l04; `tourner` u07-l04

**Left to the usual engine after the path (3):**
- `madame`: Taught as a small word in fr-u01-l06. As a chunk its card would show «une madame», which is not French (decision D2). If D2 is accepted, it becomes a chunk in fr-u03-l02 beside «monsieur».
- `faim`: Its form is taught inside the chunk «avoir faim» (fr-u04-l08). On its own the card would show «une faim» (decision D1); the noun adds nothing a beginner needs.
- `soif`: Same as «faim»: taught inside «avoir soif» (fr-u04-l08); «une soif» is not French (decision D1).

### 4b. Old grammar units and where the path covers them

There are 36 old units in `content/fr/grammar/A1/` (not 35). Each is covered by at least one pattern; most are split into small steps.

| # | Unit | Lessons (first step → last) |
| --- | --- | --- |
| 01 | `etre` (فعل être (بودن) در زمان حال) | u02-l03, u03-l01, u03-l02, u06-l08 |
| 02 | `un-une` (یک: un و une (مذکر و مؤنث)) | u02-l01, u02-l02, u16-l04 |
| 03 | `le-la` (حرف تعریف معین: le، la و l') | u02-l04, u02-l08 |
| 04 | `pluriel` (جمع اسم: les، des و s) | u02-l06, u05-l02, u09-l06, u13-l06, u19-l06 |
| 05 | `avoir` (فعل avoir (داشتن) در زمان حال) | u04-l03, u04-l04, u04-l08, u11-l02, u17-l05 |
| 06 | `verbes-er` (فعل‌های -er در زمان حال) | u03-l03, u05-l07, u06-l01, u06-l02, u06-l04, u06-l08, u10-l06, u13-l02, u17-l01, u17-l02 |
| 07 | `ne-pas` (منفی: ne ... pas) | u03-l04, u08-l08, u12-l06, u14-l04 |
| 08 | `questions-oui-non` (سؤال بله/نه: با آهنگ صدا و est-ce que) | u06-l03 |
| 09 | `mots-interrogatifs` (کلمه‌های پرسشی: où، quand، comment، pourquoi، qui، combien) | u04-l05, u05-l03, u05-l06, u06-l05, u06-l06, u06-l07 |
| 10 | `aller` (فعل aller (رفتن) در زمان حال) | u07-l01, u18-l01 |
| 11 | `venir` (venir: آمدن، اهلِ جایی بودن و «تازه … کردم») | u03-l05, u10-l04, u19-l02 |
| 12 | `faire` (faire: کردن، درست کردن و هوا) | u06-l07, u11-l01, u11-l02, u11-l03 |
| 13 | `ce-cette` («این»: ce، cet، cette و ces) | u13-l03 |
| 14 | `pronoms-toniques` (moi، toi، lui…: ضمیرهای جدا) | u03-l07, u10-l05, u16-l07 |
| 15 | `comparatif` (plus، moins، aussi … que: مقایسه) | u09-l07 |
| 16 | `il-y-a` (il y a: «… هست» و «… هستند») | u04-l06, u07-l06 |
| 17 | `pas-de` (pas de: «ندارم» و «نیست») | u04-l07, u05-l08, u07-l06 |
| 18 | `partitif` (du، de la، de l': «کمی از…») | u05-l05, u05-l08, u06-l02, u12-l05, u13-l01, u14-l03 |
| 19 | `prendre` (prendre، comprendre، apprendre) | u07-l08, u12-l02, u15-l05 |
| 20 | `vouloir-pouvoir-devoir` (vouloir، pouvoir، devoir: خواستن، توانستن، باید) | u05-l01, u14-l01, u14-l02, u14-l05 |
| 21 | `possessifs-1` («ـَم»، «ـَت»، «ـَش»: mon، ton، son) | u09-l01, u09-l02, u09-l03 |
| 22 | `possessifs-2` («ـِمان»، «ـِتان»، «ـِشان»: notre، votre، leur) | u09-l04 |
| 23 | `futur-proche` (آیندهٔ نزدیک: aller + مصدر) | u10-l01, u10-l02, u10-l08, u12-l08 |
| 24 | `au-aux` (au و aux: à + le و à + les) | u07-l02, u10-l03, u11-l04, u18-l02 |
| 25 | `verbes-pronominaux` (فعل‌های ضمیری: je me lève) | u03-l08, u12-l01, u12-l03, u12-l06, u12-l08, u18-l06, u20-l08 |
| 26 | `passe-compose-avoir` (گذشته با avoir: j'ai parlé) | u20-l01, u20-l02, u20-l09 |
| 27 | `passe-compose-participes` (اسم مفعول‌های دیگر: fini، pris، fait، vu) | u20-l03, u20-l04, u20-l05, u20-l09 |
| 28 | `passe-compose-etre` (گذشته با être: je suis allé، elle est allée) | u20-l06, u20-l07, u20-l08, u20-l09 |
| 29 | `adjectifs-accord` (صفت مؤنث و جمع: content، contente، contents) | u02-l05, u03-l01, u09-l05, u09-l06, u13-l04, u13-l05, u13-l06, u16-l04, u17-l04, u17-l06 |
| 30 | `adjectifs-place` (جای صفت: une petite maison، une maison blanche) | u13-l04, u13-l09, u16-l02 |
| 31 | `c-est-il-est` (c'est یا il est؟) | u02-l01, u03-l06, u09-l08, u15-l07, u17-l03 |
| 32 | `verbes-ir` (فعل‌های -ir: finir و partir) | u12-l07, u15-l04, u16-l03, u16-l06, u19-l01 |
| 33 | `imperatif` (امر: Écoute ! Venez ! Allons-y !) | u07-l04, u15-l01, u15-l08, u18-l06 |
| 34 | `quel` (quel، quelle: «کدام» و «چه») | u04-l04, u08-l01, u11-l07, u13-l07 |
| 35 | `prepositions-lieu` (جای چیزها: sur، sous، à côté de) | u02-l04, u07-l03, u07-l05 |
| 36 | `villes-pays` (شهرها و کشورها: à Paris، en France، au Canada) | u03-l05, u06-l01, u19-l03, u19-l04 |

Where the path changes the old order, and why:
- **31 c'est / il est** comes first (fr-u02-l01, fr-u03-l06) instead of 31st: «c'est» is needed from the first object Sara names; the full contrast comes with jobs (fr-u17-l03).
- **29 adjective agreement** starts in unit 2 (`petite`, fr-u02-l05) and grows in steps (nationalities, `gentille`, the special feminines in fr-u09-l05, colours in unit 13), because Sara and Chloé are women and the learner must write their adjectives from the start.
- **35 places (sur, sous, dans)** come in unit 2 with the room; the rest of 35 with the city in unit 7.
- **25 s'appeler** is taught in fr-u03-l08, long before the other reflexive verbs (unit 12): asking names is a first-week need. `je m'appelle` / `tu t'appelles comment` are unit 1 chunks.
- **20 vouloir:** `je voudrais` is a chunk in fr-u05-l01 (ordering politely is a day-one need); the tables of vouloir, pouvoir and devoir come in unit 14.
- **19 prendre:** `comprendre` first (fr-u07-l08, «je ne comprends pas» is a survival line), then `prendre` (fr-u12-l02), then `apprendre` (fr-u15-l05).
- **11 venir:** `venir de` + city in unit 3 (where are you from), the full table in fr-u10-l04, `venir de` + infinitive in fr-u19-l02.
- **34 quel:** `quel âge` (fr-u04-l04) and `quelle heure` (fr-u08-l01) as fixed questions first, the four forms in fr-u13-l07.
- **13 ce / cette** moves from 13th to unit 13 (clothes shop): until then `le`/`la` do the work, and pointing at one of several things first matters when shopping.
- **23 futur proche** stays after the possessives but comes before most irregular tables (unit 10): it lets learners use any infinitive they know.
- **32 -ir verbs** are spread by need: `dormir` (fr-u12-l07), `finir`/`choisir` (fr-u15-l04), `ouvrir` (fr-u16-l03), `sortir` (fr-u16-l06), `partir` (fr-u19-l01).
- **33 imperative** starts with the `vous` forms of directions (fr-u07-l04), then `tu`/`vous` in class (fr-u15-l01), `nous`, negative and `sois`/`soyez` (fr-u15-l08) and the reflexive ones (fr-u18-l06).
- **36 cities and countries:** `de` + city (fr-u03-l05), `à` + city (fr-u06-l01), countries in unit 19.
- **26–28 passé composé** stay last (unit 20), as in the old order and in CEFR A1 descriptors (decision D6).

### 4c. Totals

- Units: 20 (unit 1 written + 19 planned). Lessons: 156 (148 planned, 6 to 9 per unit).
- Chunks: 654 (22 in unit 1 + 632 planned) = 654 of the 657 card words; 3 left to the engine.
- Average chunks per planned lesson: 4.27; per unit: u02 4.2, u03 4.4, u04 4.8, u05 4.9, u06 4.1, u07 4.6, u08 4.9, u09 5.0, u10 4.0, u11 5.0, u12 4.5, u13 5.1, u14 4.1, u15 3.9, u16 3.9, u17 3.8, u18 4.0, u19 4.2, u20 1.9. No lesson has more than 6.
- Lessons by number of chunks: 1 chunks: 2, 2 chunks: 7, 3 chunks: 13, 4 chunks: 61, 5 chunks: 57, 6 chunks: 8.

## 5. Order checks

What I checked, with a script over this plan's data (the same reading rule as `content:check`: a run of words may be read as one taught multi-word form or word by word; names of `names.txt` and digits are free):

- Every chunk is a word code of A1.tsv with a review card, of level A1, and is a chunk only once in the whole path (none repeats a unit 1 chunk).
- Every French line quoted in the scenes reads with the forms taught up to that lesson: unit 1, then chunks (their dictionary form only), small words and pattern rows. Lines that failed were rewritten (for example «Ta chambre ?» before the possessives, «Tu veux du pain ?» before `vouloir`, «L'école de langues» before the plural of `langue`).
- Pattern rows are written one word per cell, because the checker counts each cell as one form: `le | lit | est | petit` teaches `petit` on its own, `le lit | est petit` would not.
- A noun chunk is shown with its article, so: `une` is taught (fr-u02-l02) before the first feminine noun chunk (`clé`, same lesson); `les` (fr-u02-l06) before every plural-only noun (`courses` fr-u06-l07, `grands-parents` fr-u09-l03, `lunettes` fr-u09-l06, `gens` fr-u09-l08, `vacances` fr-u10-l08, `pâtes` fr-u12-l05, `toilettes` fr-u16-l02). `l'` is taught in fr-u02-l08; nouns starting with a vowel are shown with `un`/`une`, which needs nothing more.
- Phrase chunks whose verb is written in another form (`j'ai faim`, `il fait beau`, `je fais les courses`, `je suis en retard`) get their other words from a pattern row or another chunk of the same or an earlier lesson (`faim` in the row of fr-u04-l08, `beau` in the row of fr-u11-l01, `courses` as its own chunk in fr-u06-l07, `en` in fr-u07-l07).
- No possessive (`mon`, `ta`…) before unit 9, no `ce`/`cette` before fr-u13-l03, no person form of a verb before its row or small word, no past tense before unit 20.

How the big topics are spread:

- **Numbers:** 0–5 fr-u04-l01, 6–10 fr-u04-l02, 11–12 fr-u04-l04 (age), 13–16 fr-u04-l05, 20 fr-u05-l03 (prices), 30–60 and «vingt et un» fr-u05-l04, `premier` and dates fr-u11-l07, 70–1000 fr-u13-l08, `deuxième` fr-u16-l01. Every later unit uses them (time, prices, ages, floors, dates).
- **Time and days:** `à demain`, `bonne journée`, `bonne nuit` (unit 1); `ce soir` fr-u06-l08; the clock fr-u08-l01; parts of the day fr-u08-l02; days fr-u08-l03/l04; appointments and being late fr-u08-l05/l06; goodbyes fr-u08-l07; frequency fr-u08-l08; `prochain`, `avoir le temps` fr-u10-l04; seasons and months fr-u11-l04 to l06; order words fr-u12-l01, l04; `depuis` fr-u18-l05; `hier`, `dernier`, `déjà` unit 20.
- **Family:** all of unit 9 (with the possessives), then Maryam and Reza return in fr-u12-l08, fr-u16-l05, fr-u19-l02 and fr-u20-l06.
- **Food and drink:** `café` (unit 1); café, bakery, breakfast, prices, partitive in unit 5; meals in fr-u12-l02 and l05; market and supermarket fr-u13-l01/l02; restaurant, table things and cooking in unit 14.
- **Places:** the room and the university (unit 2), street and quarter fr-u06-l01, the city with directions (unit 7), the flat (unit 16), station, airport, countryside (unit 19).
- **Verbs in the present:** `être` (je suis, tu es, vous êtes in unit 1; il/elle est fr-u02-l03; full table fr-u03-l02); `parler` fr-u03-l03; `venir` fr-u03-l05 (full fr-u10-l04); `s'appeler` fr-u03-l08; `avoir` fr-u04-l03 (+ `nous avons` fr-u04-l08); `boire` fr-u05-l06; `manger` fr-u05-l07; `habiter` fr-u06-l01; `aimer`, `adorer`, `détester` fr-u06-l02; the full -er table fr-u06-l04; `faire` fr-u06-l07; `on` fr-u06-l08; `aller` fr-u07-l01; `comprendre` fr-u07-l08; `jouer` fr-u10-l03; reflexive verbs fr-u12-l01, l03, l06, l08; `prendre` fr-u12-l02; `dormir` fr-u12-l07; `acheter` fr-u13-l02; `porter` fr-u13-l06; `préférer` fr-u13-l07; `vouloir` fr-u14-l01; `pouvoir` fr-u14-l02; `devoir`, `il faut` fr-u14-l05; `mettre`, `donner` fr-u14-l06; `lire`, `écrire` fr-u15-l02; `répondre`, `attendre` fr-u15-l03; `finir`, `choisir` fr-u15-l04; `apprendre`, `dire` fr-u15-l05; `savoir`, `connaître` fr-u15-l06; `ouvrir` fr-u16-l03; `vivre` fr-u16-l05; `sortir`, `monter`, `descendre` fr-u16-l06; `appeler` fr-u17-l01; `envoyer` fr-u17-l02; `entendre` fr-u17-l07; `croire` fr-u17-l08; `partir`, `arriver` fr-u19-l01.
- **Negation:** `non` (unit 1); `ne … pas` fr-u03-l04; `pas de` fr-u04-l07; `pas de` with food fr-u05-l08; `ne … jamais` fr-u08-l08; negative futur proche fr-u10-l02; reflexive verbs fr-u12-l06; `ne … rien` fr-u14-l04; negative imperative fr-u15-l08, fr-u18-l06; past tense fr-u20-l02.
- **Questions:** rising voice (unit 1); `c'est … ?` fr-u02-l01; `où` fr-u02-l03; `qui` fr-u03-l06; `d'où` fr-u03-l05; `comment` fr-u03-l08; `quel âge` fr-u04-l04; `combien` fr-u04-l05; `quoi` fr-u05-l06; `est-ce que` fr-u06-l03; `pourquoi` / `parce que` fr-u06-l05; `quand`, question word at the end fr-u06-l06; `qu'est-ce que` fr-u06-l07; `quelle heure` fr-u08-l01; the four forms of `quel` fr-u13-l07.
- **Articles:** `un` (unit 1); `une` fr-u02-l02; `le`, `la` fr-u02-l04; `les`, `des` fr-u02-l06; `l'` fr-u02-l08; `de`/`d'` (from) fr-u03-l05; `pas de` fr-u04-l07; `du`, `de la`, `de l'` fr-u05-l05; `au`, `aux` fr-u07-l02; `du` = de + le fr-u07-l03; `de` after amounts fr-u13-l01 and containers fr-u14-l03; `ce`, `cet`, `cette`, `ces` fr-u13-l03.
- **Adjectives:** `enchantée` (unit 1, spelling only); `petit`/`petite` fr-u02-l05; nationalities fr-u03-l01; `gentille` fr-u03-l06; special feminines fr-u09-l05; adjective after a plural noun fr-u09-l06; colours after the noun fr-u13-l04/l05; plural adjectives fr-u13-l06; short adjectives before the noun fr-u13-l09; `nouveau`/`nouvel` fr-u16-l02; comparison fr-u09-l07.
- **Possessives:** `mon/ma/mes` fr-u09-l01, `ton/ta/tes` fr-u09-l02, `son/sa/ses` fr-u09-l03, `notre/votre/leur` fr-u09-l04.
- **Futur proche:** fr-u10-l01 (affirmative), fr-u10-l02 (negative and questions), with reflexive verbs fr-u12-l08; used freely afterwards.
- **Passé composé:** with `avoir` fr-u20-l01/l02, irregular participles fr-u20-l03 to l05, with `être` fr-u20-l06/l07, reflexive verbs fr-u20-l08, review fr-u20-l09.

## 6. Decisions for the owner

- **D1. Nouns that have no plural (`number:sg_only`).** The path shows every noun with «un» or «une», so `français` (the language), `persan`, `anglais` (the language), `riz` and `argent` would show as «un français», «un riz», «un argent», which is wrong French (`faim` and `soif` likewise). Options: (a) show these nouns with «le / la / l'» on the path (a small change in `displayFor` and `chunkForms`); (b) keep them out of the path and let the engine teach them after it. **Recommendation: (a).** The plan places the five words above as chunks (fr-u03-l03, fr-u12-l05, fr-u14-l05) on the assumption of (a). Food nouns that are mostly uncountable but not marked `sg_only` (`eau`, `lait`, `sucre`, `sel`, `beurre`, `viande`) would show as «une eau», «un sucre»: acceptable but odd; with (a) they could also be marked `sg_only` in A1.tsv.
- **D2. `madame` (and `monsieur`).** Both are already small words of fr-u01-l06. As a chunk, `madame` would show as «une madame», which is not French; `monsieur` as «un monsieur» is fine (it is a chunk in fr-u03-l02). Options: (a) show forms of address without an article and make `madame` a chunk in fr-u03-l02; (b) leave `madame` to the engine. **Recommendation: (b)**, the simplest; it is the only everyday word the path leaves out.
- **D3. Length of the path.** Teaching all of A1 this way takes 156 lessons of 3 to 5 minutes (about 10 hours of lessons, plus reviews); at two lessons a day, about 11 weeks. Options: (a) the full path as planned; (b) a shorter path (about 100 lessons) that leaves about 200 concrete nouns (body, clothes, jobs, animals) to the engine after it. **Recommendation: (a)**: it is what was asked (the old A1 machinery can be switched off), and the later units are light (2 to 4 chunks).
- **D4. New recurring people:** Monsieur Dubois (teacher), Emma (English classmate), Maryam (mother), Reza (brother), Boulangère, Vendeur, Médecin, each with a line in `characters.txt` and a look for the pictures. **Recommendation: yes**; the names are already in `names.txt`.
- **D5. Extra verb forms (for the developer as much as the owner).** Many lessons need a verb form that is not in their pattern (for example `travaille` in fr-u06-l03). Today such a form goes under `teaches:`, which gives it its own card and a gap question; three of them make a lesson long. Options: (a) keep it so (the plan keeps such forms to one or two per lesson); (b) add a light `forms:` line to the lesson file whose forms count for the 100% rule with no card of their own. **Recommendation: (a) for now**, and (b) if writers find lessons too long.
- **D6. The past tense comes last** (unit 20), as in the old A1 order: until then Sara speaks in the present and the near future. Option: give `j'ai mangé`-type chunks earlier. **Recommendation: keep it last**; a beginner meets enough new forms before.
