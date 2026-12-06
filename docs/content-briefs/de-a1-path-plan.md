# German A1 path: plan for units 2 to 20

Status: plan for writers (6 Dec 2026). Unit 1 (`content/de/path/01-hallo-berlin/`) is written, built the same way as the French unit 1 the owner approved as the model; this file plans units 2 to 20. One writer turns one unit into lesson files (`content/README.md`, «The A1 path»). Source: PRD §8ج, the A1 word list `content/de/words/A1.tsv`, the old grammar units `content/de/grammar/A1/` and the A1 texts and dialogues; the French plan (`docs/content-briefs/fr-a1-path-plan.md`) is the model for the method. Nothing here is final German text: the quoted lines in the scenes are a starting point, and `npm run content:check` is the judge of the 100% rule.

**In numbers:** 20 units (unit 1 + 19 new), 157 lessons (149 new), 660 chunks (640 new), 4.3 new chunks per lesson on average (never more than 6). Of the 660 card words of A1.tsv, all 660 become chunks; none is left to the usual engine (section 4a). All 34 old grammar units are covered (section 4b).

## 1. Principles

- **One new idea per lesson.** A lesson has 1 to 6 chunks (3 to 5 in almost all of them) and at most one pattern. The pattern is the lesson's one grammar idea; when a lesson has no pattern, its idea is carried by its chunks and small words. Grammar-heavy lessons get fewer chunks (unit 20 has one each), vocabulary lessons more (numbers, months, colours: 5 or 6, because they come as a closed set and are easy to picture).
- **Explain first, then ask; build only on what is known.** Every lesson is written for someone who knows only the lessons before it. The plan never uses a form before the lesson that teaches it: I checked every German line quoted in the scenes below against the forms taught so far (unit 1 as written, then chunks, small words and pattern rows) with a script that reads a sentence the way `content:check` does, and rewrote every line that failed.
- **What a chunk teaches, and what it does not.** A chunk teaches exactly its dictionary form: a verb chunk teaches the infinitive (`wohnen`), not `wohne` or `wohnst`; a noun chunk teaches the singular (`Tisch`) and its card shows it with its article (`der Tisch`; `die Leute` for the plural-only nouns), so `das` (de-u02-l01), `der` and `die` (de-u02-l02) come before any noun chunk. Unit 1 has no noun chunk on purpose: `Kaffee`, `Taxi`, `Hotel` and `Pizza` are `known`, `Frau` and `Herr` are small words. Every other form a lesson writes (a verb's person forms `bin`, `bist`, `ist`; a plural `Bücher`; `einen`, `dem`, `zur`, `im`…) is a row of a pattern table or a small word. So for every verb the plan gives the person forms as pattern rows; a writer who needs one more form adds it under `teaches:` (one card and one gap question each, as decided for French on 6 Dec 2026) or rewrites the line.
- **German splits what the list writes together.** The verb stands second, so a phrase chunk is often written apart (`Ich habe Hunger`, `Wir gehen spazieren`, `Ich habe Kopfschmerzen`), and a separable verb sends its small part to the end (`Ich stehe um sieben auf`). The 100% rule reads forms, not phrases: `Hunger haben` taught as a chunk does not teach `Hunger` alone. So every split piece is taught on its own, by its own chunk (`Hunger`, `Spaß`, `Fieber`) or a row (`wir | gehen | spazieren`, `ich | stehe | auf`). The analyzer finds the phrase and the separable verb whole for the chunk's sentence (README, «Reading the words»), so `Ich stehe um sieben Uhr auf.` is a valid sentence for the chunk `aufstehen`.
- **A chunk's sentence holds the chunk.** `Wie geht's?` needs a sentence with «Wie geht's?»; `zur Arbeit gehen` needs «Ich gehe zur Arbeit»; a phrase may stand with its verb in another form (`Ich habe Hunger`), as the sentence files allow.
- **One story: Wanda's first year in Berlin,** from her first autumn morning in unit 1 to the courtyard party in June. Each unit is one situation of that year: her room in the student residence, the German course, a German SIM card, the corner café and the bakery (Brötchen), her street in Kreuzberg, the city with the U-Bahn, her timetable, a video call with Tehran, weekends, the weather from autumn to the first snow, an ordinary day, the Turkish market and a winter coat (and shops closed on Sunday), a restaurant and the Christmas market (Wurst, Kuchen), the second term, a room in Mia's flat-share (WG) in Neukölln, a job in a bookshop, a flu, Amir's visit with a train trip to Hamburg and the sea, and finally telling the past. The situations of the old A1 texts and dialogues (café, bakery, supermarket, bus stop, market, hotel, restaurant, phone, time, doctor, station, airport, flat, clothes, weekend) all appear.
- **Spiral, not blocks.** A grammar point arrives first as a fixed piece or one small step and later as a full table, and each later lesson re-uses earlier ones: `ich bin` (de-u01-l02) → `du bist` (l03) → `Sie sind` (l06) → `ist` (de-u02-l01) → the full table of `sein` (de-u03-l03); `einen` with `möchte` (de-u05-l01, ordering is a day-one need) → `Gibt es hier einen Supermarkt?` (de-u07-l06) → the full `einen / keinen / den` (de-u09-l03) → `ihn / sie / dich` (de-u09-l07, de-u13-l09); `Und dir?` as a fixed piece (de-u01-l05) → `zur`, `ins`, `am`, `im` as small words (units 7, 8, 11) → `Schmeckt es dir?`, `Es tut mir leid` (unit 14) → `mir / dir / Ihnen` with `helfen` (de-u15-l06) → `gefällt mir` (de-u16-l02) → `dem / der` after prepositions (de-u16-l03 to l06).
- **Word order in small steps:** verb second in W-questions (de-u03-l08), verb first in yes/no questions (de-u03-l07), verb second after `heute` (de-u06-l06), the modal frame `Ich kann gut schwimmen` (de-u10-l01) and the separable frame `Kommst du mit?` (de-u10-l03).
- **Vowel-change verbs one at a time, when the story needs them:** `sprechen` (de-u03-l04), `essen` and `nehmen` (unit 5), `lesen` (de-u06-l04), `fahren` (de-u07-l04), `laufen`, `einladen`, `treffen` (unit 10), `schlafen`, `fernsehen` (unit 12), `tragen` (de-u13-l07), `sehen` (de-u15-l08), `geben` (de-u17-l07).
- **Numbers, time and days early and spread out:** 0–5 and 6–10 in unit 4, 11–20 in the same unit with age, 30–60 and «einundzwanzig» with prices in de-u05-l04, the clock in de-u08-l01, `um` de-u08-l02, parts of the day and the days in unit 8, months and dates in unit 11, 70–1000 at the Christmas market (de-u14-l06). Until a number is taught, writers write it in digits (digits are exempt from the 100% rule).
- **Verbs as they are needed.** Survival chunks first (`Wie bitte?`, `Ich verstehe das nicht`, `Ich möchte`), then each verb's table where Wanda needs it; the modal verbs come as she plans weekends (`können`, `wollen`, unit 10), pays (`müssen`, de-u14-l04) and asks for a seat (`dürfen`, de-u14-l07); the imperative with `Sie` comes with directions (de-u07-l03), with `du` and `ihr` in class (de-u15-l01); the past (`war`, `hatte`, the Perfekt with `haben` then `sein`) waits for unit 20.
- **No grammar words.** Patterns are written as PRD §8ج.9 asks: Persian first, a discovery question, one to five short lines, a table whose every row has sound. «مذکر» and «مؤنث» are never needed: German nouns are «اسم‌های der، die و das».
- **People.** The friends of unit 1 stay: Jonas, Lukas, Lena, Felix, Mia, Frau Becker and the Kellner. New recurring people (decision D4): **Frau Neumann** (Wanda's German teacher), **Paolo** (an Italian classmate), **Mina** (Wanda's mother, on video calls from Tehran), **Amir** (her 18-year-old brother, visits in unit 19), the bookshop people **Chef**, **Lisa** and **Tim** (unit 17), and labels for service people: **Bäckerin**, **Verkäufer**, **Ärztin**, **Arzthelferin**, **Passant**, **Passantin**. All are in `content/de/path/characters.txt` with a look for the image prompts; their names are in `content/de/names.txt`.
- **Unit size.** 6 to 10 lessons. The last lesson of a unit pulls the unit together; it still teaches something new so it is never a pure test.

How to read section 3: **chunks** are word codes of A1.tsv (the code column where a word has one, e.g. `Mann-2`, `Frau-2`, `finden-2`, `zu-adv`); **small words** go under `teaches:`; **pattern** gives the Persian title and the rows as `forms | forms` (one word per cell; a starred cell is the one that changes, coloured and asked; the Persian of each row is the writer's); **grammar** names the old units (`content/de/grammar/A1/NN-…`) the lesson covers in whole or in part. The file name of each lesson is given after its code. Speakers in the scenes are labels of `characters.txt`.

## 2. Units

| # | Folder | Title | حالا می‌توانی … | Situation | Lessons | Chunks |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `01-hallo-berlin` | سلام، برلین! | سلام و خداحافظی کنی، خودت را معرفی کنی، اسم و حال کسی را بپرسی و یک قهوه سفارش بدهی. | Wanda's first days: the corner café, the student residence, neighbours (written) | 8 | 20 |
| 2 | `02-mein-zimmer` | اتاق من | چیزهای دور و برت را نام ببری، بگویی کجا هستند و چطورند، و der، die و das را بشناسی. | Wanda's first days in her room at the student residence; Lukas, Jonas, Lena, Mia and Frau Becker drop by. | 8 | 34 |
| 3 | `03-deutschkurs` | کلاس آلمانی | بگویی اهل کجایی، کجا زندگی می‌کنی و چه زبانی حرف می‌زنی، و سؤال ساده بپرسی. | Wanda's first week at the German course of a language school: Frau Neumann the teacher, Paolo her Italian classmate. | 9 | 39 |
| 4 | `04-zahlen` | عددها و سن | تا بیست بشمری، شماره تلفنت و سنت را بگویی و بگویی چه داری و چه نداری. | Wanda gets a German SIM card, swaps numbers with friends in the residence, learns everyone's age and shows Paolo round. | 8 | 41 |
| 5 | `05-im-cafe` | کافه و نانوایی | در کافه و نانوایی مؤدبانه چیزی بخواهی، قیمت را بپرسی و بپردازی، و بگویی چه دوست داری بخوری و بنوشی. | The corner café of unit 1, the bakery on Wanda's street, an ice-cream café with Mia, and breakfast in the residence kitchen. | 8 | 36 |
| 6 | `06-mein-leben` | زندگی‌ام در برلین | بگویی کجا زندگی می‌کنی، چه دوست داری و چه کار می‌کنی، و جمله‌ها را با «و»، «اما» و «یا» به هم وصل کنی. | Wanda's everyday life in Berlin: her street in Kreuzberg, likes and dislikes, studies and jobs, and a party invitation in the residence. | 8 | 34 |
| 7 | `07-in-der-stadt` | در شهر | در شهر راهت را پیدا کنی، بپرسی جایی کجاست، راه را بفهمی و بگویی کجا می‌روی و با چه. | Wanda explores Berlin: the bank, the post office, the U-Bahn and the bus, the cinema and the museums, and once she gets lost. | 8 | 35 |
| 8 | `08-wie-spaet` | ساعت و روزها | ساعت را بپرسی و بگویی، از روزهای هفته حرف بزنی، وقت بگیری و بگویی چقدر وقت‌ها کاری را می‌کنی. | Wanda's timetable: the course, a doctor's appointment, being late, and the rhythm of the week. | 8 | 40 |
| 9 | `09-meine-familie` | خانواده‌ام | خانواده‌ات را معرفی کنی، بگویی چه کسی مال کیست، آدم‌ها را توصیف کنی و بگویی چه کسی را می‌شناسی. | A video call with Wanda's family in Tehran (Mina her mother, Amir her brother), then Wanda shows family photos to Lena. | 8 | 37 |
| 10 | `10-wochenende` | آخر هفته | بگویی چه کاری بلدی و چه می‌خواهی بکنی، کسی را دعوت کنی و پیشنهاد را قبول یا رد کنی. | Weekends with the residence friends: swimming, a concert, a walk, a dinner invitation, and the first holiday plans. | 8 | 36 |
| 11 | `11-wetter` | هوا و فصل‌ها | از هوا حرف بزنی، فصل‌ها و ماه‌ها را بگویی و بگویی تولدت کی است. | Berlin from autumn into winter: sun, rain, the first snow, a walk on the Tempelhofer Feld and Wanda's birthday in November. | 8 | 41 |
| 12 | `12-mein-tag` | روز من | روز معمولی‌ات را از صبح تا شب، به ترتیب، تعریف کنی. | One ordinary day of Wanda, from the alarm clock to bed, told to Lena and to her mother. | 8 | 36 |
| 13 | `13-einkaufen` | خرید | در بازار و مغازه خرید کنی، لباس انتخاب کنی، رنگ‌ها را بگویی و بپرسی «کدام؟». | Wanda shops for food at the Turkish market on the Maybachufer and the supermarket, then buys warm clothes for her first Berlin winter with Mia; on Sunday the shops are closed. | 10 | 52 |
| 14 | `14-restaurant` | رستوران و بازار کریسمس | در رستوران غذا سفارش بدهی و صورت‌حساب بخواهی، بگویی چه باید و چه اجازه داری بکنی، و در بازار کریسمس خرید کنی. | December: Wanda's first German restaurant with Mia, a Christmas market with Lukas (sausages, cake, stalls), a full café, and an Iranian dinner she cooks for the residence friends. | 8 | 37 |
| 15 | `15-im-kurs` | سر کلاس | در کلاس سؤال کنی و جواب بدهی، بگویی چه می‌دانی و چه فکر می‌کنی، کمک بخواهی و کمک کنی، و دستورهای کلاس را بفهمی. | January, the second term of Wanda's German course with Frau Neumann and Paolo: homework, mistakes, a test, and a video call where Wanda helps her brother with his school German. | 8 | 38 |
| 16 | `16-neue-wohnung` | خانهٔ تازه | خانه و اتاق‌هایش را توصیف کنی، بگویی چه چیزی کجاست و چه چیزی را کجا می‌بری، و همسایه‌ها را به خانه‌ات دعوت کنی. | February: Mia has a free room in her flat-share (WG) in Neukölln; Wanda visits, moves in with Lukas's help, and Frau Becker comes to say welcome. | 7 | 25 |
| 17 | `17-telefon-und-job` | تلفن و کار | تلفن بزنی و جواب بدهی، پیام و ایمیل بفرستی، از شغل‌ها بگویی و برای یک کار پاره‌وقت درخواست بدهی. | Spring term: Wanda looks for a part-time job, calls and writes e-mails, fills in a form, and starts in a bookshop with new colleagues. | 7 | 28 |
| 18 | `18-beim-arzt` | پیش دکتر | بگویی کجایت درد می‌کند، پیش دکتر بروی، توصیه‌ها را بفهمی و دارو بگیری. | March: Wanda catches a flu; the doctor near the flat, the pharmacy, staying in bed, and Lukas with a football injury. | 6 | 21 |
| 19 | `19-reisen` | سفر | بلیت بخری، در ایستگاه و فرودگاه راهت را پیدا کنی و از سفر بگویی. | Easter holidays: Wanda's brother Amir flies in from Tehran; they take the train to Hamburg and the sea. | 6 | 22 |
| 20 | `20-erinnerungen` | آن روزها | بگویی دیروز، آخر هفته و در سفر چه کردی، کجا رفتی و کی برگشتی. | June, the end of Wanda's first year in Berlin: the friends tell their weekends, Wanda tells her mother about Amir's visit, and the year ends with a party in the courtyard. | 8 | 8 |

## 3. Units and lessons

### Unit 2: اتاق من (`02-mein-zimmer`)

- `unit.txt`: `title: اتاق من` · `can_do: چیزهای دور و برت را نام ببری، بگویی کجا هستند و چطورند، و der، die و das را بشناسی.`
- Situation: Wanda's first days in her room at the student residence; Lukas, Jonas, Lena, Mia and Frau Becker drop by.

**de-u02-l01 · این چیست؟** (`01-was-ist-das.txt`)
- Scene: Lukas brings in a box the last student left; Wanda holds things up. Lukas: «Was ist das?» Wanda: «Das ist ein Buch.» Lukas: «Und das? Ein Bild?» Wanda: «Ja! Hier, bitte!»
- Chunks (4): `was`, `Buch`, `Bild`, `hier`
- Small words: `das` (این، آن (و حرف تعریفِ اسم‌های das)); `ist` (است); `ein` (یک)
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u02-l02 · der، die یا das؟** (`02-der-die-das.txt`)
- Scene: Jonas carries in furniture: «Der Tisch ist hier. Und der Stuhl?» Wanda: «Hier! Und die Lampe?» Jonas: «Die Lampe und die Tür? Oh!»
- Chunks (4): `Tisch`, `Stuhl`, `Lampe`, `Tür`
- Small words: `der` (حرف تعریف اسم‌های der); `die` (حرف تعریف اسم‌های die)
- Pattern: هر اسم یک der، die یا das دارد — rows: `*der* | Tisch` · `*die* | Lampe` · `*das* | Buch` · `*der* | Stuhl` · `*die* | Tür`
- Grammar: 11 `der-die-das`

**de-u02-l03 · ein یا eine؟** (`03-ein-eine.txt`)
- Scene: Lena helps Wanda unpack: «Ein Schlüssel! Und eine Lampe!» Wanda: «Das ist ein Bett, und das ist ein Schrank. Und das Fenster ist hier.»
- Chunks (4): `Bett`, `Schrank`, `Fenster`, `Schlüssel`
- Small words: `eine` (یک (برای اسم‌های die))
- Pattern: ein برای der و das، eine برای die — rows: `der | Tisch | *ein* | Tisch` · `die | Lampe | *eine* | Lampe` · `das | Bett | *ein* | Bett`
- Grammar: 13 `ein-eine`

**de-u02-l04 · کجاست؟** (`04-wo-ist.txt`)
- Scene: Wanda looks for Lena's room. Wanda: «Entschuldigung, wo ist Zimmer 12?» Felix: «Zimmer 12? Dort!» Later Lukas: «Wo ist der Schlüssel?» Wanda: «Da!»
- Chunks (5): `wo`, `da`, `dort`, `Zimmer`, `Entschuldigung`
- Small words: none
- Pattern: none
- Grammar: 08 `w-fragen`

**de-u02-l05 · او: er، sie، es** (`05-er-sie-es.txt`)
- Scene: Mia visits for the first time: «Wo ist Lukas?» Wanda: «Er ist da. Und Lena? Sie ist dort.» Mia: «Und der Schlüssel?» Wanda: «Er ist hier!» «Lukas ist ein Freund, und Mia ist eine Freundin.»
- Chunks (4): `Freund`, `Freundin`, `Mann`, `Frau`
- Small words: none
- Pattern: er، sie، es: برای آدم‌ها و چیزها — rows: `der | Schlüssel | *er*` · `die | Lampe | *sie*` · `das | Bett | *es*` · `der | Mann | *er*` · `die | Frau | *sie*`
- Grammar: 03 `pronomen`, 14 `er-sie-es-sachen`

**de-u02-l06 · بزرگ یا کوچک؟** (`06-gross-klein.txt`)
- Scene: Mia looks round the room: «Das Zimmer ist klein!» Wanda: «Ja, aber das Bett ist groß!» Mia: «Und der Schrank ist alt.» Wanda: «Aber die Lampe ist neu!»
- Chunks (5): `groß`, `klein`, `alt`, `neu`, `aber`
- Small words: none
- Pattern: صفت بعد از ist عوض نمی‌شود — rows: `der | Tisch | ist | groß` · `die | Lampe | ist | groß` · `das | Bett | ist | groß`
- Grammar: none (vocabulary lesson)

**de-u02-l07 · این همه کتاب!** (`07-buecher-und-hefte.txt`)
- Scene: Lukas drops a heavy box: «Bücher und Hefte für Wanda!» Wanda: «Danke! Und Bleistifte!» Lukas: «Und ein Kugelschreiber für Lukas?»
- Chunks (4): `Heft`, `Kugelschreiber`, `Bleistift`, `für`
- Small words: none
- Pattern: یکی و چندتا: die و آخرِ اسم — rows: `das | Buch | die | *Bücher*` · `das | Heft | die | *Hefte*` · `der | Bleistift | die | *Bleistifte*` · `der | Tisch | die | *Tische*` · `die | Lampe | die | *Lampen*`
- Grammar: 15 `plural`

**de-u02-l08 · بزرگ نیست، ولی قشنگ است** (`08-nicht-gross.txt`)
- Scene: Frau Becker looks in at the door: «Das Haus ist alt.» Wanda: «Ja, aber es ist schön!» Frau Becker: «Und das Zimmer?» Wanda: «Es ist nicht groß, aber sehr schön. Und das Sofa ist neu.» «Der Kühlschrank ist alt.»
- Chunks (4): `schön`, `Haus`, `Sofa`, `Kühlschrank`
- Small words: `nicht` (نه، نیست (منفی))
- Pattern: nicht: «نیست» — rows: `das | Zimmer | ist | groß` · `das | Zimmer | ist | *nicht* | groß`
- Grammar: 16 `nicht`

### Unit 3: کلاس آلمانی (`03-deutschkurs`)

- `unit.txt`: `title: کلاس آلمانی` · `can_do: بگویی اهل کجایی، کجا زندگی می‌کنی و چه زبانی حرف می‌زنی، و سؤال ساده بپرسی.`
- Situation: Wanda's first week at the German course of a language school: Frau Neumann the teacher, Paolo her Italian classmate.

**de-u03-l01 · اهل کجایی؟** (`01-woher.txt`)
- Scene: First class; Frau Neumann: «Guten Morgen! Woher kommen Sie?» Wanda: «Ich komme aus Iran, aus Teheran.» Paolo: «Ich komme aus Italien.»
- Chunks (3): `woher`, `kommen`, `aus`
- Small words: none
- Pattern: kommen: می‌آیم، می‌آیی — rows: `ich | *komme*` · `du | *kommst*` · `er | *kommt*` · `Sie | *kommen*`
- Grammar: 02 `praesens`, 10 `aus-in-nach`

**de-u03-l02 · من ایرانی‌ام** (`02-iranerin.txt`)
- Scene: Paolo: «Du bist Iranerin?» Wanda: «Ja, ich bin Iranerin. Ich bin Studentin.» Paolo: «Ich bin Student. Und Frau Neumann ist Lehrerin.»
- Chunks (6): `Iraner`, `Iranerin`, `Student`, `Studentin`, `Lehrer`, `Lehrerin`
- Small words: none
- Pattern: زن‌ها: ـin — rows: `der | Lehrer | die | *Lehrerin*` · `der | Student | die | *Studentin*` · `der | Iraner | die | *Iranerin*`
- Grammar: none (vocabulary lesson)

**de-u03-l03 · ما دانشجوییم** (`03-wir-sind.txt`)
- Scene: Frau Neumann at the door: «Ihr seid Paolo und Wanda?» Paolo: «Ja, wir sind Studenten. Der Kurs ist sehr gut!» Frau Neumann: «Gut! Die Klasse ist hier.»
- Chunks (3): `sein`, `Kurs`, `Klasse`
- Small words: none
- Pattern: جدول sein: ما هستیم، آن‌ها هستند — rows: `ich | *bin*` · `du | *bist*` · `er | *ist*` · `sie | *ist*` · `wir | *sind* | Studenten` · `ihr | *seid*` · `sie | *sind*` · `Sie | *sind*`
- Grammar: 01 `sein`, 03 `pronomen`

**de-u03-l04 · آلمانی حرف می‌زنی؟** (`04-sprechen.txt`)
- Scene: Break; Paolo: «Du sprichst Englisch?» Wanda: «Ja. Ich spreche Persisch und Englisch. Und du?» Paolo: «Ich spreche Englisch und Deutsch.»
- Chunks (4): `sprechen`, `Deutsch`, `Persisch`, `Englisch`
- Small words: none
- Pattern: sprechen: e در «تو» و «او» i می‌شود — rows: `ich | *spreche*` · `du | *sprichst*` · `er | *spricht*` · `Sie | *sprechen*`
- Grammar: 06 `vokalwechsel`

**de-u03-l05 · نمی‌فهمم!** (`05-ich-verstehe-nicht.txt`)
- Scene: Frau Neumann says a long word; Wanda: «Wie bitte? Ich verstehe das nicht.» Frau Neumann: «Das Wort ist neu. Noch einmal: ...»
- Chunks (4): `verstehen`, `Wort`, `Wie bitte?`, `noch einmal`
- Small words: none
- Pattern: nicht آخر جمله — rows: `ich | *verstehe* | das` · `ich | verstehe | das | *nicht*`
- Grammar: 16 `nicht`

**de-u03-l06 · کجا زندگی می‌کنی؟** (`06-wo-wohnst-du.txt`)
- Scene: After class Paolo asks: «Wo wohnst du?» Wanda: «Ich wohne jetzt in Berlin, in Kreuzberg. Und du?» Paolo: «Ich wohne auch in Kreuzberg!» «Iran ist ein Land, und Teheran ist eine Stadt.»
- Chunks (5): `wohnen`, `in`, `Stadt`, `Land`, `jetzt`
- Small words: none
- Pattern: فعل‌های باقاعده: ـe، ـst، ـt، ـen — rows: `ich | *wohne*` · `du | *wohnst*` · `er | *wohnt*` · `wir | *wohnen*` · `ihr | *wohnt*` · `sie | *wohnen*`
- Grammar: 02 `praesens`, 10 `aus-in-nach`

**de-u03-l07 · سؤال بله و نه: فعل اول** (`07-lernst-du.txt`)
- Scene: Frau Neumann: «Eine Frage: Studieren Sie hier?» Wanda: «Ja, ich studiere hier.» Paolo: «Lernst du auch Englisch?» Wanda: «Nein, ich lerne Deutsch!»
- Chunks (4): `lernen`, `studieren`, `Universität`, `Frage`
- Small words: none
- Pattern: سؤال بله و نه: فعل اول جمله — rows: `du | lernst | Deutsch` · `*lernst* | du | Deutsch` · `ich | lerne | Deutsch` · `ich | studiere | hier` · `*studieren* | Sie | hier`
- Grammar: 09 `ja-nein-fragen`

**de-u03-l08 · این کیست؟** (`08-wer-ist-das.txt`)
- Scene: Wanda shows Paolo a photo of the residence: «Wer ist das?» «Das ist Lukas. Er ist sehr nett.» Paolo: «Die Leute hier sind nett!» Wanda: «Ja! Und Lena ist auch sehr nett.»
- Chunks (4): `wer`, `nett`, `Leute`, `Mensch`
- Small words: none
- Pattern: سؤال با کلمهٔ پرسشی: فعل دوم است — rows: `*wer* | ist | das` · `*was* | ist | das` · `*wo* | wohnst | du` · `*woher* | kommst | du`
- Grammar: 08 `w-fragen`, 05 `verbposition`

**de-u03-l09 · اسم و فامیل** (`09-name.txt`)
- Scene: Frau Neumann fills in the class list: «Wie ist der Name, bitte? Der Vorname und der Nachname?» Wanda: «Der Vorname ist Wanda, der Nachname ist Ahmadi.» Frau Neumann: «Buchstabieren Sie, bitte!» Paolo: «Und der Familienname? Wie ist der Familienname?»
- Chunks (6): `Name`, `Vorname`, `Nachname`, `Familienname`, `buchstabieren`, `Herr`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

### Unit 4: عددها و سن (`04-zahlen`)

- `unit.txt`: `title: عددها و سن` · `can_do: تا بیست بشمری، شماره تلفنت و سنت را بگویی و بگویی چه داری و چه نداری.`
- Situation: Wanda gets a German SIM card, swaps numbers with friends in the residence, learns everyone's age and shows Paolo round.

**de-u04-l01 · یک، دو، سه** (`01-null-bis-fuenf.txt`)
- Scene: Lukas looks for Wanda's room: «Zimmer drei?» Wanda: «Nein, Zimmer vier! Und Lena: Zimmer fünf.» Lukas: «Eins, zwei, drei ... null?»
- Chunks (6): `null`, `eins`, `zwei`, `drei`, `vier`, `fünf`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u04-l02 · تا ده** (`02-sechs-bis-zehn.txt`)
- Scene: Jonas saves Wanda's new number: «Die Nummer? Null, eins, sieben, sechs ...» Wanda: «Nein! Null, eins, sieben, neun, acht, zehn ...»
- Chunks (6): `sechs`, `sieben`, `acht`, `neun`, `zehn`, `Nummer`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u04-l03 · یک موبایل دارم** (`03-ich-habe-ein-handy.txt`)
- Scene: In a phone shop the Verkäufer asks: «Haben Sie ein Handy?» Wanda: «Ja, ich habe ein Handy. Aber die Nummer ist aus Iran.» Verkäufer: «Hier ist eine Telefonnummer für Sie!» «Das Telefon ist neu.»
- Chunks (4): `haben`, `Handy`, `Telefon`, `Telefonnummer`
- Small words: none
- Pattern: haben: دارم، داری، دارد — rows: `ich | *habe*` · `du | *hast*` · `er | *hat*` · `sie | *hat*` · `wir | *haben*` · `Sie | *haben*`
- Grammar: 04 `haben`

**de-u04-l04 · چند سالته؟** (`04-wie-alt.txt`)
- Scene: In the kitchen Lukas asks: «Wie alt bist du?» Wanda: «Ich bin 23 Jahre alt. Und du?» Lukas: «Ich bin zwölf!» Lena laughs: «Nein, Lukas ist 22.»
- Chunks (5): `elf`, `zwölf`, `Jahr`, `Alter`, `Jahre alt sein`
- Small words: none
- Pattern: یک سال، دو سال: Jahr و Jahre — rows: `ein | Jahr` · `zwei | *Jahre*` · `ich | bin | zwölf | Jahre | alt`
- Grammar: 15 `plural`

**de-u04-l05 · سیزده تا شانزده** (`05-dreizehn.txt`)
- Scene: Felix is looking for a room number: «Zimmer vierzehn?» Wanda: «Nein, sechzehn! Die Zahl ist sechzehn.» Felix: «Und dreizehn und fünfzehn?»
- Chunks (5): `dreizehn`, `vierzehn`, `fünfzehn`, `sechzehn`, `Zahl`
- Small words: none
- Pattern: سیزده = «سه» + zehn — rows: `drei | *dreizehn*` · `vier | *vierzehn*` · `fünf | *fünfzehn*` · `sechs | *sechzehn*`
- Grammar: none (vocabulary lesson)

**de-u04-l06 · اینجا ... هست** (`06-es-gibt.txt`)
- Scene: Wanda shows Paolo the residence: «Hier gibt es zwanzig Zimmer.» Paolo: «Gibt es hier ein Sofa?» Wanda: «Ja, dort! Es gibt siebzehn, achtzehn, neunzehn ... zwanzig Stühle!»
- Chunks (5): `es gibt`, `siebzehn`, `achtzehn`, `neunzehn`, `zwanzig`
- Small words: none
- Pattern: es gibt: «... هست» — rows: `es | *gibt* | ein | Sofa` · `*gibt* | es | ein | Sofa` · `der | Stuhl | die | *Stühle*`
- Grammar: none (vocabulary lesson)

**de-u04-l07 · گربه ندارم** (`07-kein.txt`)
- Scene: Frau Becker with her dachshund: «Das ist ein Hund. Haben Sie eine Katze?» Wanda: «Nein, ich habe keine Katze und kein Auto.» Frau Becker: «Kein Problem!»
- Chunks (5): `Hund`, `Katze`, `Auto`, `Problem`, `kein Problem`
- Small words: `kein` (هیچ، نه (برای der و das)); `keine` (هیچ، نه (برای die))
- Pattern: ein و kein — rows: `ein | Auto | *kein* | Auto` · `eine | Katze | *keine* | Katze` · `ein | Problem | *kein* | Problem`
- Grammar: 17 `kein`

**de-u04-l08 · گرسنه‌ای؟** (`08-hunger.txt`)
- Scene: Evening in the kitchen; Lena: «Hast du Hunger?» Wanda: «Ja! Ich habe Hunger und Durst.» Lena: «Du hast keine Pizza?» Wanda: «Doch, hier!»
- Chunks (5): `Hunger`, `Hunger haben`, `Durst`, `Durst haben`, `doch`
- Small words: none
- Pattern: ja، nein و doch — rows: `hast | du | Hunger | *ja*` · `du | hast | keine | Pizza | *doch*`
- Grammar: 18 `ja-nein-doch`

### Unit 5: کافه و نانوایی (`05-im-cafe`)

- `unit.txt`: `title: کافه و نانوایی` · `can_do: در کافه و نانوایی مؤدبانه چیزی بخواهی، قیمت را بپرسی و بپردازی، و بگویی چه دوست داری بخوری و بنوشی.`
- Situation: The corner café of unit 1, the bakery on Wanda's street, an ice-cream café with Mia, and breakfast in the residence kitchen.

**de-u05-l01 · یک چای می‌خواهم** (`01-ich-moechte.txt`)
- Scene: Back at the corner café; the Kellner: «Guten Morgen! Was möchten Sie?» Wanda: «Ich möchte einen Tee, bitte. Und ein Wasser.» Kellner: «Einen Tee und ein Wasser!» «Einen Kaffee? Nein, danke.»
- Chunks (4): `möchten`, `Kaffee`, `Tee`, `Wasser`
- Small words: `einen` (یک (برای اسم‌های der، وقتی چیزی را می‌خواهی یا داری))
- Pattern: möchte: «می‌خواهم» مؤدبانه — rows: `ich | *möchte*` · `du | *möchtest*` · `Sie | *möchten*` · `ich | möchte | *einen* | Tee`
- Grammar: 07 `moechten`, 22 `akkusativ`

**de-u05-l02 · در نانوایی** (`02-baeckerei.txt`)
- Scene: At the bakery the Bäckerin: «Guten Morgen! Was möchten Sie?» Wanda: «Drei Brötchen und ein Brot, bitte.» Bäckerin: «Und Kuchen? Der Kuchen ist sehr gut!» «Die Bäckerei ist schön.»
- Chunks (4): `Bäckerei`, `Brot`, `Brötchen`, `Kuchen`
- Small words: none
- Pattern: جمعِ اسم‌های ـchen عوض نمی‌شود — rows: `ein | Brot | zwei | *Brote*` · `ein | Brötchen | drei | *Brötchen*` · `ein | Kuchen | zwei | *Kuchen*`
- Grammar: 15 `plural`

**de-u05-l03 · چند است؟** (`03-wie-viel.txt`)
- Scene: At the bakery till: «Wie viel kostet das?» Bäckerin: «Das kostet drei Euro.» Wanda: «Drei Euro? Und die Brötchen kosten 50 Cent?» «Der Preis ist gut!»
- Chunks (5): `Wie viel kostet das?`, `kosten`, `Euro`, `Cent`, `Preis`
- Small words: none
- Pattern: قیمت پرسیدن: kostet و kosten — rows: `das | *kostet* | drei | Euro` · `die | Brötchen | *kosten* | zwei | Euro`
- Grammar: none (vocabulary lesson)

**de-u05-l04 · سی، چهل، پنجاه** (`04-dreissig.txt`)
- Scene: Wanda pays her coffee card at the café: «Ich möchte bezahlen, bitte.» Kellner: «Das kostet vierzig Euro.» Wanda: «Vierzig? Nicht vierzehn?» «Dreißig, vierzig, fünfzig, sechzig!»
- Chunks (5): `dreißig`, `vierzig`, `fünfzig`, `sechzig`, `bezahlen`
- Small words: none
- Pattern: بیست‌ویک: «یک‌وبیست» — rows: `21 | *einundzwanzig*` · `32 | *zweiunddreißig*` · `45 | *fünfundvierzig*`
- Grammar: none (vocabulary lesson)

**de-u05-l05 · با شیر، بدون شکر** (`05-milch-zucker.txt`)
- Scene: The Kellner: «Möchten Sie Milch und Zucker?» Wanda: «Milch, bitte, aber ohne Zucker.» Mia: «Ich möchte einen Saft. Das Getränk ist gut!»
- Chunks (5): `Milch`, `Zucker`, `Saft`, `ohne`, `Getränk`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u05-l06 · دوست دارم بنوشم** (`06-gern.txt`)
- Scene: In the café Mia asks: «Trinkst du gern Kaffee?» Wanda: «Ja, aber ich trinke sehr gern Tee!» Mia: «Ich trinke gern Cola.»
- Chunks (3): `trinken`, `gern`, `Cola`
- Small words: none
- Pattern: gern: با لذت، دوست دارم — rows: `ich | *trinke* | Tee` · `ich | trinke | *gern* | Tee` · `du | *trinkst* | gern | Kaffee`
- Grammar: 27 `gern-moegen`

**de-u05-l07 · چی می‌خوری؟** (`07-obst.txt`)
- Scene: Lena in the residence kitchen: «Isst du einen Apfel?» Wanda: «Nein, ich esse eine Banane. Obst ist gut!» Lena: «Und die Orange?»
- Chunks (5): `essen`, `Obst`, `Apfel`, `Banane`, `Orange`
- Small words: none
- Pattern: essen: می‌خورم، می‌خوری — rows: `ich | *esse*` · `du | *isst*` · `er | *isst*` · `wir | *essen*`
- Grammar: 06 `vokalwechsel`

**de-u05-l08 · یک بستنی!** (`08-ein-eis.txt`)
- Scene: At an ice-cream café with Mia: «Ich nehme ein Eis. Und du?» Wanda: «Ich nehme auch ein Eis, mit ...» Mia: «Schokolade? Lecker!» Wanda: «Nimmst du Schokolade?»
- Chunks (5): `nehmen`, `Eis`, `Schokolade`, `lecker`, `mit`
- Small words: none
- Pattern: nehmen: برمی‌دارم، برمی‌داری — rows: `ich | *nehme*` · `du | *nimmst*` · `er | *nimmt*` · `Sie | *nehmen*`
- Grammar: 06 `vokalwechsel`

### Unit 6: زندگی‌ام در برلین (`06-mein-leben`)

- `unit.txt`: `title: زندگی‌ام در برلین` · `can_do: بگویی کجا زندگی می‌کنی، چه دوست داری و چه کار می‌کنی، و جمله‌ها را با «و»، «اما» و «یا» به هم وصل کنی.`
- Situation: Wanda's everyday life in Berlin: her street in Kreuzberg, likes and dislikes, studies and jobs, and a party invitation in the residence.

**de-u06-l01 · خیابانم** (`01-meine-strasse.txt`)
- Scene: Mia: «Wo wohnst du? Ist das weit?» Wanda: «Nein, das ist nah. Die Straße ist hier!» Mia: «Und das Zentrum?» Wanda: «Das Zentrum ist weit. Die Adresse? Hier!»
- Chunks (5): `Straße`, `Adresse`, `Zentrum`, `weit`, `nah`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u06-l02 · دوست دارم** (`02-ich-mag.txt`)
- Scene: Lukas: «Magst du Fußball?» Wanda: «Nein, aber ich mag Musik!» Lukas: «Sport ist gut!»
- Chunks (4): `mögen`, `Musik`, `Sport`, `Fußball`
- Small words: none
- Pattern: mögen: دوست دارم، دوست داری — rows: `ich | *mag*` · `du | *magst*` · `er | *mag*` · `Sie | *mögen*`
- Grammar: 27 `gern-moegen`

**de-u06-l03 · کار می‌کنی؟** (`03-arbeiten.txt`)
- Scene: Lena: «Arbeitest du hier?» Wanda: «Nein, ich studiere. Und du?» Lena: «Ich habe einen Job. Die Arbeit ist gut.»
- Chunks (4): `arbeiten`, `Arbeit`, `Job`, `Beruf`
- Small words: none
- Pattern: arbeiten: یک e برای راحتی — rows: `ich | *arbeite*` · `du | *arbeitest*` · `er | *arbeitet*` · `Sie | *arbeiten*`
- Grammar: 02 `praesens`

**de-u06-l04 · می‌خوانم، گوش می‌دهم** (`04-lesen-hoeren.txt`)
- Scene: Felix in the corridor: «Was liest du?» Wanda: «Ich lese ein Buch. Es ist neu!» Felix: «Ich höre Musik und spiele Fußball.» «Ich schreibe ...»
- Chunks (4): `lesen`, `schreiben`, `hören`, `spielen`
- Small words: none
- Pattern: lesen: e در «تو» و «او» ie می‌شود — rows: `ich | *lese*` · `du | *liest*` · `er | *liest*` · `ich | höre` · `ich | spiele` · `ich | schreibe`
- Grammar: 06 `vokalwechsel`, 02 `praesens`

**de-u06-l05 · چرا؟** (`05-warum.txt`)
- Scene: Paolo: «Warum lernst du Deutsch?» Wanda: «Ich studiere hier. Deutsch ist wichtig. Und interessant!» Paolo: «Natürlich!»
- Chunks (4): `warum`, `wichtig`, `interessant`, `natürlich`
- Small words: none
- Pattern: none
- Grammar: 08 `w-fragen`

**de-u06-l06 · امروز چه کار می‌کنی؟** (`06-heute.txt`)
- Scene: Mia: «Was machst du heute?» Wanda: «Heute lerne ich Deutsch. Morgen bin ich frei.» Mia: «Morgen? Gut!»
- Chunks (4): `heute`, `morgen`, `machen`, `frei`
- Small words: none
- Pattern: فعل همیشه دوم است — rows: `was | *machst* | du` · `ich | *lerne* | heute` · `heute | *lerne* | ich` · `morgen | *bin* | ich | frei`
- Grammar: 05 `verbposition`

**de-u06-l07 · تنها یا با هم؟** (`07-oder.txt`)
- Scene: Lena: «Kochst du allein oder zusammen?» Wanda: «Zusammen! Ich koche, und du kochst auch.» Lena: «Gut, aber ich koche nicht gut!»
- Chunks (4): `kochen`, `allein`, `zusammen`, `oder`
- Small words: none
- Pattern: und، aber، oder: جمله‌ها را به هم وصل کن — rows: `ich | koche | *und* | du | kochst` · `ich | koche | *aber* | nicht | gut` · `allein | *oder* | zusammen`
- Grammar: 34 `und-aber-oder`

**de-u06-l08 · امشب مهمانی است!** (`08-party.txt`)
- Scene: Lukas: «Hast du heute Zeit? Wir machen eine Party!» Wanda: «Toll! Ja, ich habe Zeit.» Lukas: «Super!»
- Chunks (5): `Zeit`, `Zeit haben`, `Party`, `toll`, `super`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

### Unit 7: در شهر (`07-in-der-stadt`)

- `unit.txt`: `title: در شهر` · `can_do: در شهر راهت را پیدا کنی، بپرسی جایی کجاست، راه را بفهمی و بگویی کجا می‌روی و با چه.`
- Situation: Wanda explores Berlin: the bank, the post office, the U-Bahn and the bus, the cinema and the museums, and once she gets lost.

**de-u07-l01 · به بانک می‌روم** (`01-ich-gehe.txt`)
- Scene: Saturday morning on the stairs; Lukas: «Gehst du zur Post?» Wanda: «Nein, ich gehe zur Bank. Und du?» Lukas: «Ich gehe zur Apotheke.»
- Chunks (4): `gehen`, `Bank`, `Post`, `Apotheke`
- Small words: `zur` (به (پیش از اسم‌های die: zur Bank))
- Pattern: gehen: می‌روم، می‌روی — rows: `ich | *gehe*` · `du | *gehst*` · `er | *geht*` · `wir | *gehen*`
- Grammar: 24 `dativ-praepositionen`

**de-u07-l02 · سینما یا موزه؟** (`02-ins-kino.txt`)
- Scene: Mia: «Gehen wir ins Kino?» Wanda: «Oder ins Museum?» Mia: «Ins Café! Das Café ist schön.»
- Chunks (4): `Kino`, `Museum`, `Café`, `ins Kino gehen`
- Small words: `ins` (به (پیش از اسم‌های das: ins Kino))
- Pattern: none
- Grammar: 31 `wo-wohin`

**de-u07-l03 · چپ یا راست؟** (`03-links-rechts.txt`)
- Scene: Wanda stops a Passantin: «Entschuldigung, wo ist die Post?» Passantin: «Gehen Sie geradeaus, dann links.» Wanda: «Links? Nicht rechts?»
- Chunks (4): `links`, `rechts`, `geradeaus`, `dann`
- Small words: none
- Pattern: به کسی راه را بگو: فعل اول، بعد Sie — rows: `Sie | gehen | links` · `*gehen* | Sie | links`
- Grammar: 29 `imperativ`

**de-u07-l04 · با اتوبوس می‌روم** (`04-ich-fahre.txt`)
- Scene: Paolo: «Fährst du U-Bahn oder Bus?» Wanda: «Ich fahre Bus. Die Haltestelle ist hier.» Paolo: «Ich fahre nach Potsdam!»
- Chunks (5): `fahren`, `Bus`, `U-Bahn`, `Haltestelle`, `nach`
- Small words: none
- Pattern: fahren: a در «تو» و «او» ä می‌شود — rows: `ich | *fahre*` · `du | *fährst*` · `er | *fährt*` · `wir | *fahren*`
- Grammar: 06 `vokalwechsel`, 10 `aus-in-nach`

**de-u07-l05 · پیاده یا با دوچرخه؟** (`05-zu-fuss.txt`)
- Scene: Jonas: «Ich fahre Fahrrad. Das ist schnell!» Wanda: «Ich gehe zu Fuß.» Jonas: «Zu Fuß? Das ist weit!»
- Chunks (5): `Fahrrad`, `Fahrrad fahren`, `zu Fuß gehen`, `Bus fahren`, `schnell`
- Small words: none
- Pattern: با چه می‌روی؟ — rows: `ich | fahre | *Bus*` · `ich | fahre | *Fahrrad*` · `ich | gehe | *zu* | *Fuß*`
- Grammar: none (vocabulary lesson)

**de-u07-l06 · اینجا سوپرمارکت هست؟** (`06-gibt-es.txt`)
- Scene: Wanda asks Frau Becker: «Gibt es hier einen Supermarkt?» Frau Becker: «Ja, dort. Und hier gibt es ein Schwimmbad, ein Hotel und ein Krankenhaus.» «Die Polizei ist da.»
- Chunks (5): `Supermarkt`, `Schwimmbad`, `Hotel`, `Krankenhaus`, `Polizei`
- Small words: none
- Pattern: none
- Grammar: 22 `akkusativ`

**de-u07-l07 · کجا؟ به کجا؟** (`07-wohin.txt`)
- Scene: Lukas on the square: «Wohin gehst du?» Wanda: «Nach Hause. Und du?» Lukas: «Ich bin heute zu Hause.» «Der Platz ist schön!»
- Chunks (4): `wohin`, `nach Hause`, `zu Hause`, `Platz`
- Small words: none
- Pattern: wo یا wohin؟ — rows: `*wo* | bist | du | zu | Hause` · `*wohin* | gehst | du | nach | Hause`
- Grammar: 10 `aus-in-nach`, 31 `wo-wohin`

**de-u07-l08 · آهسته‌تر، لطفاً!** (`08-langsam.txt`)
- Scene: Lost near Alexanderplatz, Wanda asks a Passant: «Entschuldigung, ich verstehe noch nicht gut. Sprechen Sie bitte langsam!» Passant: «Gehen Sie geradeaus ...» Wanda: «Wiederholen Sie bitte! Danke für die Information!»
- Chunks (4): `langsam`, `noch`, `wiederholen`, `Information`
- Small words: none
- Pattern: خواهش مؤدبانه: فعل + Sie + bitte — rows: `*sprechen* | Sie | bitte | langsam` · `*wiederholen* | Sie | bitte`
- Grammar: 29 `imperativ`

### Unit 8: ساعت و روزها (`08-wie-spaet`)

- `unit.txt`: `title: ساعت و روزها` · `can_do: ساعت را بپرسی و بگویی، از روزهای هفته حرف بزنی، وقت بگیری و بگویی چقدر وقت‌ها کاری را می‌کنی.`
- Situation: Wanda's timetable: the course, a doctor's appointment, being late, and the rhythm of the week.

**de-u08-l01 · ساعت چند است؟** (`01-wie-spaet.txt`)
- Scene: Wanda at the bus stop: «Entschuldigung, wie spät ist es?» Passant: «Es ist halb neun.» Wanda: «Halb neun? Oh nein!» «Viertel nach acht ... zehn Minuten!»
- Chunks (5): `Wie spät ist es?`, `Uhr`, `halb`, `Viertel`, `Minute`
- Small words: none
- Pattern: ساعت: Uhr، halb، Viertel — rows: `es | ist | drei | *Uhr*` · `es | ist | *halb* | vier` · `es | ist | *Viertel* | nach | drei` · `es | ist | Viertel | *vor* | vier` · `zehn | *Minuten*`
- Grammar: none (vocabulary lesson)

**de-u08-l02 · ساعت نه** (`02-um-neun.txt`)
- Scene: Paolo: «Der Kurs beginnt um neun Uhr?» Frau Neumann: «Ja, und er dauert bis zwölf Uhr. Drei Stunden!»
- Chunks (4): `beginnen`, `dauern`, `Stunde`, `bis`
- Small words: `um` (ساعتِ (um neun Uhr))
- Pattern: کِی؟ um ... Uhr — rows: `der | Kurs | *beginnt* | um | neun | Uhr` · `er | *dauert* | drei | Stunden`
- Grammar: 30 `zeitangaben`

**de-u08-l03 · صبح، ظهر، شب** (`03-am-morgen.txt`)
- Scene: Wanda tells Mia her day: «Am Morgen lerne ich, am Nachmittag arbeite ich.» Mia: «Und am Abend?» Wanda: «Am Abend bin ich frei!»
- Chunks (6): `Morgen`, `Vormittag`, `Mittag`, `Nachmittag`, `Abend`, `Nacht`
- Small words: `am` (در (am Morgen، am Abend))
- Pattern: none
- Grammar: 30 `zeitangaben`

**de-u08-l04 · دوشنبه، سه‌شنبه...** (`04-montag.txt`)
- Scene: Frau Neumann: «Der Kurs ist am Montag, Mittwoch und Freitag.» Paolo: «Und am Dienstag und Donnerstag?» Frau Neumann: «Dann sind Sie frei. Eine Woche hat ...»
- Chunks (6): `Montag`, `Dienstag`, `Mittwoch`, `Donnerstag`, `Freitag`, `Woche`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u08-l05 · آخر هفته** (`05-wochenende.txt`)
- Scene: Friday afternoon, Lukas: «Am Samstag und Sonntag ist Wochenende!» Wanda: «Schönes Wochenende, Lukas!» Lukas: «Danke! Ein Tag frei ist toll!»
- Chunks (5): `Samstag`, `Sonntag`, `Wochenende`, `Tag`, `schönes Wochenende`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u08-l06 · وقت دکتر** (`06-termin.txt`)
- Scene: Wanda phones a doctor's office: «Guten Tag! Ich möchte einen Termin machen.» Arzthelferin: «Moment, bitte ... Am Montag um zehn Uhr?» Wanda: «Ja, gut. Danke!» «Ich habe einen Termin!»
- Chunks (4): `Termin`, `einen Termin machen`, `einen Termin haben`, `Moment`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u08-l07 · دیر کردم!** (`07-zu-spaet.txt`)
- Scene: Mia outside the cinema: «Du bist spät! Ich warte schon!» Wanda: «Entschuldigung! Ich bin spät. Ist das ein Problem?» Mia: «Nein! Aber morgen bist du früh, ja? Nicht später!»
- Chunks (5): `früh`, `spät`, `später`, `warten`, `schon`
- Small words: none
- Pattern: warten: یک e برای راحتی — rows: `ich | *warte*` · `du | *wartest*` · `er | *wartet*`
- Grammar: 02 `praesens`

**de-u08-l08 · همیشه، گاهی، هرگز** (`08-immer-oft.txt`)
- Scene: Lukas: «Wann kochst du?» Wanda: «Ich koche oft am Abend, aber nie am Morgen. Und manchmal am Mittag.» Lukas: «Ich koche immer!»
- Chunks (5): `wann`, `immer`, `oft`, `manchmal`, `nie`
- Small words: none
- Pattern: چند وقت یک بار؟ — rows: `ich | koche | *immer*` · `ich | koche | *oft*` · `ich | koche | *manchmal*` · `ich | koche | *nie*`
- Grammar: 30 `zeitangaben`

### Unit 9: خانواده‌ام (`09-meine-familie`)

- `unit.txt`: `title: خانواده‌ام` · `can_do: خانواده‌ات را معرفی کنی، بگویی چه کسی مال کیست، آدم‌ها را توصیف کنی و بگویی چه کسی را می‌شناسی.`
- Situation: A video call with Wanda's family in Tehran (Mina her mother, Amir her brother), then Wanda shows family photos to Lena.

**de-u09-l01 · خانواده‌ام** (`01-meine-familie.txt`)
- Scene: Sunday video call; Wanda: «Hallo, Mama! Das ist Lena.» To Lena: «Das ist meine Mutter, Mina. Und das ist mein Bruder, Amir.» Lena: «Und der Vater?» Wanda: «Mein Vater ist da. Ich habe keine Schwester. Das ist meine Familie!»
- Chunks (5): `Familie`, `Mutter`, `Vater`, `Bruder`, `Schwester`
- Small words: `Mama` (مامان (خودمانی)); `mein` (مالِ من، ـَم (برای der و das)); `meine` (مالِ من، ـَم (برای die))
- Pattern: مالِ من: mein و meine — rows: `der | Vater | *mein* | Vater` · `die | Mutter | *meine* | Mutter` · `das | Handy | *mein* | Handy`
- Grammar: 26 `possessiv`

**de-u09-l02 · خانواده‌ات** (`02-deine-familie.txt`)
- Scene: Mina on the screen: «Ist das deine Freundin?» Wanda: «Ja, das ist Lena.» Lena: «Hast du Geschwister?» Wanda: «Ja, einen Bruder. Meine Eltern haben einen Sohn und eine Tochter.»
- Chunks (4): `Eltern`, `Geschwister`, `Sohn`, `Tochter`
- Small words: none
- Pattern: مالِ تو: dein و deine — rows: `der | Bruder | *dein* | Bruder` · `die | Freundin | *deine* | Freundin` · `die | Eltern | *deine* | Eltern`
- Grammar: 26 `possessiv`

**de-u09-l03 · یک برادر دارم** (`03-einen-bruder.txt`)
- Scene: Lena: «Hast du einen Bruder?» Wanda: «Ja, ich habe einen Bruder, aber keinen Sohn!» Lena points at a photo: «Ein Junge oder ein Mädchen?» Wanda: «Ein Mädchen! Das Baby ist sehr klein.»
- Chunks (4): `Kind`, `Baby`, `Junge`, `Mädchen`
- Small words: none
- Pattern: der بعد از «دارم»: einen، keinen، den — rows: `der | Bruder | ich | habe | *einen* | Bruder` · `der | Bruder | ich | habe | *keinen* | Bruder` · `der | Apfel | ich | nehme | *den* | Apfel` · `die | Schwester | ich | habe | *eine* | Schwester` · `das | Kind | ich | habe | *ein* | Kind`
- Grammar: 22 `akkusativ`

**de-u09-l04 · پدربزرگ و مادربزرگ** (`04-grosseltern.txt`)
- Scene: Wanda shows old photos: «Das sind meine Großeltern. Mein Großvater ist 80.» Lena: «Und deine Großmutter?» Wanda: «Sie ist sehr nett. Ihr Haus ist in Isfahan. Und das ist mein Onkel, und das ist seine Frau, meine Tante.»
- Chunks (5): `Großmutter`, `Großvater`, `Großeltern`, `Onkel`, `Tante`
- Small words: none
- Pattern: مالِ او: sein و ihr — rows: `er | *sein* | Vater` · `er | *seine* | Mutter` · `sie | *ihr* | Vater` · `sie | *ihre* | Mutter` · `das | *sind* | meine | Großeltern`
- Grammar: 26 `possessiv`

**de-u09-l05 · متأهل یا مجرد؟** (`05-verheiratet.txt`)
- Scene: Lena: «Ist dein Onkel verheiratet?» Wanda: «Ja, seine Frau heißt Leila. Aber meine Tante ist ledig.» Lena: «Ist das euer Haus?» Wanda: «Ja, das ist unser Haus in Teheran. Ich bin in Teheran geboren.» Mina: «Mein Mann ist ...»
- Chunks (5): `verheiratet`, `ledig`, `Mann-2`, `Frau-2`, `geboren`
- Small words: none
- Pattern: مالِ ما و مالِ شما: unser و euer — rows: `wir | *unser* | Haus` · `ihr | *euer* | Haus` · `wir | *unsere* | Familie`
- Grammar: 26 `possessiv`

**de-u09-l06 · موی کوتاه، موی بلند** (`06-jung-alt.txt`)
- Scene: Lena: «Dein Bruder ist sehr jung!» Wanda: «Ja, er ist 18. Seine Haare sind kurz, und meine Haare sind lang.» Mina: «Wir sind fünf Personen!»
- Chunks (5): `jung`, `Haar`, `lang`, `kurz`, `Person`
- Small words: none
- Pattern: جمعِ Haar و Person — rows: `das | Haar | die | *Haare*` · `die | Person | die | *Personen*`
- Grammar: 15 `plural`

**de-u09-l07 · او را می‌شناسی؟** (`07-kennst-du-ihn.txt`)
- Scene: Lena: «Kennst du Paolo?» Wanda: «Ja, ich kenne ihn. Er ist sehr lustig!» Lena: «Und Mia? Kennst du sie?» Wanda: «Ja! Sie ist ruhig und freundlich. Kennst du mich?»
- Chunks (4): `kennen`, `lustig`, `ruhig`, `freundlich`
- Small words: none
- Pattern: او را، تو را: ihn، sie، dich، mich — rows: `ich | kenne | *ihn*` · `ich | kenne | *sie*` · `ich | kenne | *dich*` · `du | kennst | *mich*`
- Grammar: 23 `personalpronomen-akkusativ`

**de-u09-l08 · عکس برای مامان** (`08-fotos.txt`)
- Scene: End of the call; Mina: «Wanda, lebst du gern in Berlin?» Wanda: «Ja, Mama! Ich bin glücklich hier. Die Leute sind alle nett.» Mina: «Machst du Fotos?» Wanda: «Ja, ich mache Fotos für dich! Hier ist ein Foto.»
- Chunks (5): `leben`, `glücklich`, `alle`, `Foto`, `Fotos machen`
- Small words: none
- Pattern: lebst و lebe — rows: `du | *lebst*` · `ich | *lebe*` · `ich | *mache* | Fotos` · `das | Foto | die | *Fotos*`
- Grammar: none (vocabulary lesson)

### Unit 10: آخر هفته (`10-wochenende`)

- `unit.txt`: `title: آخر هفته` · `can_do: بگویی چه کاری بلدی و چه می‌خواهی بکنی، کسی را دعوت کنی و پیشنهاد را قبول یا رد کنی.`
- Situation: Weekends with the residence friends: swimming, a concert, a walk, a dinner invitation, and the first holiday plans.

**de-u10-l01 · شنا بلدی؟** (`01-kannst-du.txt`)
- Scene: Lukas: «Kannst du schwimmen?» Wanda: «Ja, ich kann schwimmen, aber nicht gut.» Lukas: «Wir gehen am Sonntag schwimmen! Und tanzen kann ich auch!»
- Chunks (4): `können`, `schwimmen`, `schwimmen gehen`, `tanzen`
- Small words: none
- Pattern: können: می‌توانم + فعل آخر جمله — rows: `ich | *kann*` · `du | *kannst*` · `er | *kann*` · `wir | *können*` · `ich | kann | gut | *schwimmen*`
- Grammar: 19 `koennen`, 05 `verbposition`

**de-u10-l02 · سرگرمی‌ات چیست؟** (`02-hobby.txt`)
- Scene: Paolo: «Was ist dein Hobby?» Wanda: «Ich mache gern Sport. Und Karten spielen!» Paolo: «Ich spiele Fußball. Das Spiel ist am Samstag! Freizeit ist toll!»
- Chunks (6): `Hobby`, `Freizeit`, `Sport machen`, `Fußball spielen`, `Karten spielen`, `Spiel`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u10-l03 · با ما می‌آیی؟** (`03-mitkommen.txt`)
- Scene: Mia: «Am Samstag ist ein Konzert. Kommst du mit?» Wanda: «Vielleicht. Wann beginnt es?» Mia: «Um acht Uhr. Und dann ein Film!»
- Chunks (4): `mitkommen`, `Konzert`, `Film`, `vielleicht`
- Small words: none
- Pattern: فعل‌های دوتکه: mit می‌رود آخر جمله — rows: `ich | *komme* | mit` · `kommst | du | *mit*` · `er | kommt | *mit*`
- Grammar: 28 `trennbare-verben`, 05 `verbposition`

**de-u10-l04 · می‌خواهم!** (`04-wollen.txt`)
- Scene: Lukas: «Wir wollen ins Kino gehen. Willst du mitkommen?» Wanda: «Ja! Das macht Spaß.» Frau Becker on the stairs: «Viel Spaß!»
- Chunks (4): `wollen`, `Spaß`, `Spaß machen`, `viel Spaß`
- Small words: none
- Pattern: wollen: می‌خواهم + فعل آخر جمله — rows: `ich | *will*` · `du | *willst*` · `er | *will*` · `wir | *wollen*` · `das | *macht* | Spaß`
- Grammar: 20 `muessen-wollen`

**de-u10-l05 · متأسفانه نه** (`05-leider.txt`)
- Scene: Mia: «Kommst du mit ins Museum?» Wanda: «Leider nicht. Ich habe keine Zeit.» Mia: «Das macht nichts! Am Sonntag?» Wanda: «Okay, klar! Sonntag ist in Ordnung.»
- Chunks (5): `okay`, `in Ordnung`, `leider`, `klar`, `das macht nichts`
- Small words: none
- Pattern: none
- Grammar: 16 `nicht`

**de-u10-l06 · قدم زدن** (`06-spazieren.txt`)
- Scene: Lena: «Am Sonntag gehen wir spazieren. Kommst du mit?» Wanda: «Ja! Ich laufe gern.» Lena: «Und Felix hört Musik und singt.»
- Chunks (4): `spazieren gehen`, `laufen`, `Musik hören`, `singen`
- Small words: none
- Pattern: laufen: a در «تو» و «او» äu می‌شود — rows: `ich | *laufe*` · `du | *läufst*` · `er | *läuft*` · `er | *hört*` · `er | *singt*` · `wir | gehen | *spazieren*`
- Grammar: 06 `vokalwechsel`

**de-u10-l07 · دعوتت می‌کنم** (`07-einladen.txt`)
- Scene: Wanda: «Ich lade dich ein! Am Freitag koche ich.» Lukas: «Toll! Lerne ich deine Freundin kennen?» Wanda: «Ja, Mia besucht mich auch. Wir treffen ...»
- Chunks (4): `einladen`, `kennenlernen`, `besuchen`, `treffen`
- Small words: none
- Pattern: einladen و kennenlernen: دوتکه — rows: `ich | *lade* | dich | ein` · `du | *lädst* | mich | ein` · `ich | *lerne* | dich | kennen` · `sie | *besucht* | mich` · `wir | *treffen* | Mia`
- Grammar: 28 `trennbare-verben`, 06 `vokalwechsel`

**de-u10-l08 · تعطیلات نزدیک است** (`08-urlaub.txt`)
- Scene: Paolo: «Bald sind Ferien! Machst du Urlaub?» Wanda: «Nein, ich habe frei, aber ich bin in Berlin.» Paolo: «Ich mache Urlaub in Italien!»
- Chunks (5): `Urlaub`, `Urlaub machen`, `Ferien`, `bald`, `frei haben`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

### Unit 11: هوا و فصل‌ها (`11-wetter`)

- `unit.txt`: `title: هوا و فصل‌ها` · `can_do: از هوا حرف بزنی، فصل‌ها و ماه‌ها را بگویی و بگویی تولدت کی است.`
- Situation: Berlin from autumn into winter: sun, rain, the first snow, a walk on the Tempelhofer Feld and Wanda's birthday in November.

**de-u11-l01 · هوا چطور است؟** (`01-wetter.txt`)
- Scene: Mina on a video call: «Wie ist das Wetter in Berlin?» Wanda: «Heute scheint die Sonne. Es ist warm!» Mina: «In Teheran ist es heiß!»
- Chunks (5): `Wetter`, `Sonne`, `scheinen`, `warm`, `heiß`
- Small words: none
- Pattern: هوا: es ist ... — rows: `die | Sonne | *scheint*` · `es | ist | *warm*` · `es | ist | *heiß*`
- Grammar: none (vocabulary lesson)

**de-u11-l02 · باران می‌آید** (`02-regen.txt`)
- Scene: A grey morning; Wanda at the window: «Es regnet, und es ist kalt: zehn Grad!» Lukas: «Und der Wind! Der Regen ist ...»
- Chunks (5): `kalt`, `Regen`, `regnen`, `Wind`, `Grad`
- Small words: none
- Pattern: es regnet: «باران می‌آید» — rows: `es | *regnet*` · `es | ist | *kalt*`
- Grammar: none (vocabulary lesson)

**de-u11-l03 · برف!** (`03-schnee.txt`)
- Scene: Frau Becker: «Im Herbst regnet es, und im Winter schneit es oft.» Wanda: «Schnee? Toll!»
- Chunks (4): `Herbst`, `Winter`, `Schnee`, `schneien`
- Small words: `im` (در (im Winter، im Herbst))
- Pattern: کِی؟ im Winter — rows: `*im* | Winter` · `*im* | Herbst` · `es | *schneit*`
- Grammar: 30 `zeitangaben`

**de-u11-l04 · فصل‌ها** (`04-jahreszeiten.txt`)
- Scene: Mia: «Der Frühling ist schön, und der Sommer ist warm.» Wanda: «Im Sommer ist es in Teheran sehr heiß. Ein Monat ohne Regen! Meine Jahreszeit? Der Herbst!»
- Chunks (4): `Jahreszeit`, `Frühling`, `Sommer`, `Monat`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u11-l05 · ژانویه تا ژوئن** (`05-januar.txt`)
- Scene: Frau Becker: «Im Januar und Februar ist es kalt. Im März und April regnet es oft.» Wanda: «Und im Mai und Juni ist es warm!»
- Chunks (6): `Januar`, `Februar`, `März`, `April`, `Mai`, `Juni`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u11-l06 · ژوئیه تا دسامبر** (`06-juli.txt`)
- Scene: Wanda: «Jetzt ist Oktober. Im November und Dezember gibt es Schnee?» Frau Becker: «Vielleicht! Im Juli, August und September ist es warm.»
- Chunks (6): `Juli`, `August`, `September`, `Oktober`, `November`, `Dezember`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u11-l07 · تولدت مبارک!** (`07-geburtstag.txt`)
- Scene: Mia: «Wann hast du Geburtstag?» Wanda: «Am ersten November!» On the day Mia knocks: «Herzlichen Glückwunsch! Hier ist ein Geschenk für dich.» «Das Datum? Der erste November.»
- Chunks (6): `Geburtstag`, `Geburtstag haben`, `Datum`, `erste`, `Geschenk`, `herzlichen Glückwunsch`
- Small words: none
- Pattern: اولِ ماه: am ersten — rows: `der | *erste* | November` · `am | *ersten* | November` · `am | *zweiten* | November`
- Grammar: 30 `zeitangaben`

**de-u11-l08 · در پارک** (`08-im-park.txt`)
- Scene: A walk on the Tempelhofer Feld; Lena: «Der Park ist schön! Es gibt Bäume, Blumen und Vögel.» Wanda: «Und Tiere? Oh, ein Hund!»
- Chunks (5): `Park`, `Baum`, `Blume`, `Vogel`, `Tier`
- Small words: none
- Pattern: جمع: Bäume، Blumen، Vögel، Tiere — rows: `der | Baum | die | *Bäume*` · `die | Blume | die | *Blumen*` · `der | Vogel | die | *Vögel*` · `das | Tier | die | *Tiere*`
- Grammar: 15 `plural`

### Unit 12: روز من (`12-mein-tag`)

- `unit.txt`: `title: روز من` · `can_do: روز معمولی‌ات را از صبح تا شب، به ترتیب، تعریف کنی.`
- Situation: One ordinary day of Wanda, from the alarm clock to bed, told to Lena and to her mother.

**de-u12-l01 · بیدار شو!** (`01-aufstehen.txt`)
- Scene: Jonas knocks: «Wanda! Es ist sieben Uhr! Stehst du auf?» Wanda: «Ich bin sehr müde ... Gleich!» Jonas: «Du schläfst noch?»
- Chunks (4): `aufstehen`, `schlafen`, `müde`, `gleich`
- Small words: none
- Pattern: aufstehen: auf می‌رود آخر جمله — rows: `ich | *stehe* | auf` · `du | *stehst* | auf` · `er | *steht* | auf` · `du | *schläfst*` · `er | *schläft*`
- Grammar: 28 `trennbare-verben`, 06 `vokalwechsel`

**de-u12-l02 · دوش** (`02-duschen.txt`)
- Scene: Lena in the corridor: «Ist das Bad frei?» Wanda: «Nein, ich dusche! Die Toilette ist frei. Die Dusche ist ...»
- Chunks (4): `duschen`, `Dusche`, `Bad`, `Toilette`
- Small words: none
- Pattern: duschen — rows: `ich | *dusche*` · `du | *duschst*`
- Grammar: none (vocabulary lesson)

**de-u12-l03 · صبحانه** (`03-fruehstueck.txt`)
- Scene: Lena: «Frühstückst du?» Wanda: «Ja! Brot mit Butter und Käse, und ein Ei.» Lena: «Das Frühstück ist wichtig!»
- Chunks (5): `frühstücken`, `Frühstück`, `Butter`, `Käse`, `Ei`
- Small words: none
- Pattern: frühstücken — rows: `ich | *frühstücke*` · `du | *frühstückst*`
- Grammar: none (vocabulary lesson)

**de-u12-l04 · کلاس شروع می‌شود** (`04-anfangen.txt`)
- Scene: Paolo: «Wann fängt der Kurs an?» Wanda: «Um neun Uhr. Die Schule ist nah.» Lena at the door: «Ich gehe zur Arbeit. Tschüss!» «Die Kinder gehen zur Schule.»
- Chunks (4): `anfangen`, `Schule`, `zur Schule gehen`, `zur Arbeit gehen`
- Small words: none
- Pattern: anfangen: an آخر جمله — rows: `der | Kurs | *fängt* | an` · `ich | *fange* | an` · `die | *Kinder*`
- Grammar: 28 `trennbare-verben`

**de-u12-l05 · وقت ناهار** (`05-pause.txt`)
- Scene: Frau Neumann: «Wir machen Pause!» Paolo: «Essen wir zusammen zu Mittag?» Wanda: «Ja! Das Essen hier ist gut. Das Mittagessen ...»
- Chunks (5): `Pause`, `Pause machen`, `Mittagessen`, `zu Mittag essen`, `Essen`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u12-l06 · خرید و شام** (`06-einkaufen.txt`)
- Scene: Lena: «Kaufst du heute ein?» Wanda: «Ja, ich gehe einkaufen. Dann kochen wir das Abendessen.» Lena: «Wir essen um acht Uhr zu Abend.»
- Chunks (4): `einkaufen`, `einkaufen gehen`, `Abendessen`, `zu Abend essen`
- Small words: none
- Pattern: einkaufen: ein آخر جمله — rows: `ich | *kaufe* | ein` · `du | *kaufst* | ein`
- Grammar: 28 `trennbare-verben`

**de-u12-l07 · تلویزیون** (`07-fernsehen.txt`)
- Scene: Lukas: «Siehst du am Abend fern?» Wanda: «Nein, ich habe keinen Fernseher. Ich lese die Zeitung am Computer und höre Radio.»
- Chunks (5): `fernsehen`, `Fernseher`, `Zeitung`, `Radio`, `Computer`
- Small words: none
- Pattern: fernsehen: e در «تو» و «او» ie می‌شود — rows: `ich | *sehe* | fern` · `du | *siehst* | fern` · `er | *sieht* | fern`
- Grammar: 28 `trennbare-verben`, 06 `vokalwechsel`

**de-u12-l08 · هر روز** (`08-jeden-tag.txt`)
- Scene: Mina on the phone: «Wann gehst du ins Bett?» Wanda: «Jeden Tag um elf Uhr. Am Sonntag bleibe ich im Bett.» Mina: «Und morgen wieder Kurs?» Wanda: «Ja, so ist das!»
- Chunks (5): `ins Bett gehen`, `bleiben`, `jeder`, `wieder`, `so`
- Small words: none
- Pattern: هر: jeden Tag — rows: `*jeden* | Tag` · `*jede* | Woche` · `ich | *bleibe*`
- Grammar: none (vocabulary lesson)

### Unit 13: خرید (`13-einkaufen`)

- `unit.txt`: `title: خرید` · `can_do: در بازار و مغازه خرید کنی، لباس انتخاب کنی، رنگ‌ها را بگویی و بپرسی «کدام؟».`
- Situation: Wanda shops for food at the Turkish market on the Maybachufer and the supermarket, then buys warm clothes for her first Berlin winter with Mia; on Sunday the shops are closed.

**de-u13-l01 · در بازار** (`01-markt.txt`)
- Scene: At the market Mia asks: «Was brauchst du?» Wanda: «Ich brauche Gemüse. Ich kaufe Tomaten.» Verkäufer: «Die Tomaten sind gut! Der Markt ist heute ...»
- Chunks (5): `Markt`, `kaufen`, `brauchen`, `Gemüse`, `Tomate`
- Small words: none
- Pattern: brauchen و kaufen — rows: `ich | *brauche*` · `du | *brauchst*` · `ich | *kaufe*` · `die | *Tomaten*`
- Grammar: none (vocabulary lesson)

**de-u13-l02 · یک کیلو، لطفاً** (`02-kilo.txt`)
- Scene: Verkäufer: «Wie viel möchten Sie?» Wanda: «Ein Kilo Kartoffeln und 500 Gramm Tomaten, bitte.» Verkäufer: «Und ein Liter Milch?»
- Chunks (5): `wie viel`, `Kilo`, `Gramm`, `Liter`, `Kartoffel`
- Small words: none
- Pattern: بعد از مقدار، اسم بی‌واسطه می‌آید — rows: `ein | Kilo | *Kartoffeln*` · `500 | Gramm | Tomaten`
- Grammar: none (vocabulary lesson)

**de-u13-l03 · ماهی و مرغ** (`03-fisch.txt`)
- Scene: In the supermarket; Wanda: «Ich brauche Reis, Fisch und Hähnchen.» Mia: «Kein Fleisch?» Wanda: «Nein. Und etwas Obst.»
- Chunks (5): `Reis`, `Fisch`, `Hähnchen`, `Fleisch`, `etwas`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u13-l04 · سوپ بی‌نمک!** (`04-suppe.txt`)
- Scene: Lena tastes Wanda's soup: «Die Suppe ist nicht gut ... ohne Salz!» Wanda: «Und die Nudeln?» Lena: «Die Nudeln sind schlecht!» They laugh.
- Chunks (4): `Suppe`, `Salz`, `Nudel`, `schlecht`
- Small words: none
- Pattern: جمعِ Nudel — rows: `die | Nudel | die | *Nudeln*`
- Grammar: none (vocabulary lesson)

**de-u13-l05 · لباس زمستانی** (`05-kleidung.txt`)
- Scene: Mia: «Im Winter ist es kalt. Du brauchst einen Pullover!» Wanda: «Und eine Hose und ein T-Shirt?» Mia: «Ein Hemd ist auch schön.»
- Chunks (5): `Kleidung`, `Pullover`, `Hose`, `T-Shirt`, `Hemd`
- Small words: none
- Pattern: none
- Grammar: 22 `akkusativ`

**de-u13-l06 · قرمز یا آبی؟** (`06-farben.txt`)
- Scene: In a shop; Mia: «Die Farbe? Rot oder blau?» Wanda: «Der Pullover ist grün. Die Hose ist schwarz. Und gelb? Nein!»
- Chunks (6): `Farbe`, `rot`, `blau`, `grün`, `gelb`, `schwarz`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u13-l07 · چه می‌پوشی؟** (`07-tragen.txt`)
- Scene: Mia: «Du trägst immer Schwarz!» Wanda: «Nein, ich trage oft Grau und Braun.» Mia: «Und Orange? Weiß?»
- Chunks (5): `tragen`, `weiß`, `grau`, `braun`, `orange`
- Small words: none
- Pattern: tragen: a در «تو» و «او» ä می‌شود — rows: `ich | *trage*` · `du | *trägst*` · `er | *trägt*`
- Grammar: 06 `vokalwechsel`

**de-u13-l08 · کدام کاپشن؟** (`08-welche-jacke.txt`)
- Scene: Verkäufer: «Welche Jacke möchten Sie?» Wanda: «Diese hier. Und dieser Mantel ist schön!» Mia: «Und welches Kleid? Der Rock? Die Schuhe?»
- Chunks (6): `Jacke`, `Mantel`, `Kleid`, `Rock`, `Schuh`, `welcher`
- Small words: `dieser` (این (برای اسم‌های der: dieser Mantel))
- Pattern: کدام؟ این! — rows: `*welcher* | Mantel` · `*welche* | Jacke` · `*welches* | Kleid` · `*dieser* | Mantel` · `*diese* | Jacke` · `*dieses* | Kleid` · `der | Schuh | die | *Schuhe*`
- Grammar: none (vocabulary lesson)

**de-u13-l09 · خیلی گران است** (`09-zu-teuer.txt`)
- Scene: Wanda: «Der Mantel ist zu teuer.» Mia: «Die Tasche ist billig!» Wanda: «Gut, ich nehme sie. Wo ist die Kasse?»
- Chunks (5): `teuer`, `billig`, `zu-adv`, `Tasche`, `Kasse`
- Small words: none
- Pattern: آن را برمی‌دارم: ihn، sie، es — rows: `der | Mantel | ich | nehme | *ihn*` · `die | Tasche | ich | nehme | *sie*` · `das | Kleid | ich | nehme | *es*`
- Grammar: 23 `personalpronomen-akkusativ`

**de-u13-l10 · یکشنبه همه‌جا بسته است** (`10-geschlossen.txt`)
- Scene: Sunday; Wanda in front of a shop: «Das Geschäft ist geschlossen!» Mia: «Am Sonntag ist alles geschlossen. Am Montag öffnet es um zehn Uhr.» Wanda: «Und wann schließt es?»
- Chunks (6): `Geschäft`, `offen`, `geschlossen`, `öffnen`, `schließen`, `alles`
- Small words: none
- Pattern: öffnet و schließt — rows: `es | *öffnet*` · `es | *schließt*`
- Grammar: none (vocabulary lesson)

### Unit 14: رستوران و بازار کریسمس (`14-restaurant`)

- `unit.txt`: `title: رستوران و بازار کریسمس` · `can_do: در رستوران غذا سفارش بدهی و صورت‌حساب بخواهی، بگویی چه باید و چه اجازه داری بکنی، و در بازار کریسمس خرید کنی.`
- Situation: December: Wanda's first German restaurant with Mia, a Christmas market with Lukas (sausages, cake, stalls), a full café, and an Iranian dinner she cooks for the residence friends.

**de-u14-l01 · به رستوران می‌رویم** (`01-restaurant.txt`)
- Scene: Mia: «Gehen wir heute essen?» Wanda: «Ja! Das Restaurant hier ist gut.» Kellner: «Die Speisekarte, bitte.» Wanda: «Ich hätte gern eine Suppe.»
- Chunks (4): `Restaurant`, `Speisekarte`, `essen gehen`, `ich hätte gern`
- Small words: none
- Pattern: none
- Grammar: 07 `moechten`

**de-u14-l02 · سفارش** (`02-bestellen.txt`)
- Scene: Kellner: «Möchten Sie bestellen?» Mia: «Ich hätte gern eine Pizza.» Wanda: «Und ich nehme einen Salat.» Kellner: «Eine Pizza und einen Salat. Gern!»
- Chunks (5): `bestellen`, `Kellner`, `Pizza`, `Salat`, `Teller`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u14-l03 · خوشمزه است؟** (`03-schmeckt.txt`)
- Scene: Kellner: «Guten Appetit!» Mia: «Schmeckt es dir?» Wanda: «Ja, sehr lecker! Eine Flasche Wasser und zwei Gläser, bitte.» «Und eine Tasse Tee.»
- Chunks (5): `guten Appetit`, `schmecken`, `Glas`, `Flasche`, `Tasse`
- Small words: none
- Pattern: Schmeckt es dir? — rows: `es | *schmeckt*` · `das | Glas | die | *Gläser*`
- Grammar: 25 `dativ-pronomen`

**de-u14-l04 · باید حساب کنم** (`04-muessen.txt`)
- Scene: Wanda: «Die Rechnung, bitte!» Kellner: «Zusammen?» Mia: «Nein. Ich muss mit Karte bezahlen. Ich habe kein Geld.»
- Chunks (4): `müssen`, `Rechnung`, `Karte`, `Geld`
- Small words: none
- Pattern: müssen: باید + فعل آخر جمله — rows: `ich | *muss*` · `du | *musst*` · `er | *muss*` · `wir | *müssen*` · `ich | muss | *bezahlen*`
- Grammar: 20 `muessen-wollen`

**de-u14-l05 · بازار کریسمس** (`05-weihnachtsmarkt.txt`)
- Scene: At the Christmas market Lukas: «Eine Wurst, bitte!» Verkäufer: «Und ein Stück Kuchen?» Wanda: «Nur ein Stück! Ich habe wenig Geld.» Lukas: «Hier gibt es viel Kuchen!»
- Chunks (5): `Wurst`, `Stück`, `nur`, `wenig`, `viel`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u14-l06 · هفتاد، هشتاد، صد** (`06-siebzig.txt`)
- Scene: At a stall: «Die Lampe kostet neunzig Euro.» Wanda: «Neunzig? Zu teuer! Ich habe nur siebzig Euro.» Verkäufer: «Achtzig?» Lukas: «Hundert, tausend ... mehr Geld? Nein!»
- Chunks (6): `siebzig`, `achtzig`, `neunzig`, `hundert`, `tausend`, `mehr`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u14-l07 · اجازه هست؟** (`07-darf-ich.txt`)
- Scene: In a full café Wanda asks a Passantin: «Entschuldigung, darf ich hier sitzen?» Passantin: «Es tut mir leid, der Platz ist nicht frei.» Wanda: «Das tut mir auch leid!»
- Chunks (4): `dürfen`, `sitzen`, `es tut mir leid`, `leidtun`
- Small words: `mir` ((به) من)
- Pattern: dürfen: اجازه دارم — rows: `ich | *darf*` · `du | *darfst*` · `Sie | *dürfen*` · `das | *tut* | mir | leid`
- Grammar: 21 `duerfen`, 25 `dativ-pronomen`

**de-u14-l08 · شام ایرانی** (`08-wir-kochen.txt`)
- Scene: Wanda cooks an Iranian dinner: «Ich koche heute! Lukas, holst du Brot?» Lukas: «Klar! Ich bringe Kuchen.» Lena: «Und ich koche Kaffee.» Wanda: «Vielen Dank!»
- Chunks (4): `holen`, `bringen`, `Kaffee kochen`, `vielen Dank`
- Small words: none
- Pattern: holen و bringen — rows: `du | *holst*` · `ich | *hole*` · `ich | *bringe*` · `du | *bringst*`
- Grammar: none (vocabulary lesson)

### Unit 15: سر کلاس (`15-im-kurs`)

- `unit.txt`: `title: سر کلاس` · `can_do: در کلاس سؤال کنی و جواب بدهی، بگویی چه می‌دانی و چه فکر می‌کنی، کمک بخواهی و کمک کنی، و دستورهای کلاس را بفهمی.`
- Situation: January, the second term of Wanda's German course with Frau Neumann and Paolo: homework, mistakes, a test, and a video call where Wanda helps her brother with his school German.

**de-u15-l01 · تکلیف** (`01-hausaufgaben.txt`)
- Scene: Frau Neumann: «Seite zehn, bitte! Lest den Text!» Paolo: «Machen wir die Hausaufgaben zusammen?» Wanda: «Ja! Hast du Papier?» Frau Neumann to Wanda: «Lies den Text, bitte!»
- Chunks (5): `Seite`, `Text`, `Hausaufgabe`, `Hausaufgaben machen`, `Papier`
- Small words: none
- Pattern: دستور دادن به تو، به شما (جمع) و به شما (مؤدبانه) — rows: `*lies* | den | Text` · `*lest* | den | Text` · `*lesen* | Sie | den | Text` · `*macht* | die | Hausaufgaben`
- Grammar: 29 `imperativ`

**de-u15-l02 · یک جمله بنویسید** (`02-satz.txt`)
- Scene: Frau Neumann: «Schreibt einen Satz! Ein Beispiel: Ich wohne in Berlin.» Paolo: «Ich antworte: Ich wohne in Kreuzberg!» Frau Neumann: «Die Antwort ist gut. Und der Buchstabe hier?»
- Chunks (5): `Satz`, `Beispiel`, `Buchstabe`, `Antwort`, `antworten`
- Small words: none
- Pattern: antworten: یک e برای راحتی — rows: `*schreibt* | einen | Satz` · `ich | *antworte*` · `du | *antwortest*` · `er | *antwortet*`
- Grammar: 29 `imperativ`, 02 `praesens`

**de-u15-l03 · اشتباه اشکالی ندارد** (`03-fehler.txt`)
- Scene: Wanda: «Ist das richtig?» Frau Neumann: «Nein, das ist falsch. Aber Fehler machen ist gut!» Paolo: «Ich frage Frau Neumann: Ist das ein Fehler?»
- Chunks (5): `fragen`, `Fehler`, `Fehler machen`, `richtig`, `falsch`
- Small words: none
- Pattern: fragen — rows: `ich | *frage*` · `du | *fragst*` · `*frag* | Frau | Neumann`
- Grammar: none (vocabulary lesson)

**de-u15-l04 · امتحان** (`04-pruefung.txt`)
- Scene: Paolo: «Morgen ist die Prüfung! Ist der Test schwer?» Frau Neumann: «Nein, er ist leicht.» Wanda: «Einfach? Super!»
- Chunks (5): `Prüfung`, `Test`, `schwer`, `leicht`, `einfach`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u15-l05 · نمی‌دانم!** (`05-ich-weiss.txt`)
- Scene: Wanda: «Ich habe eine Frage. Wie sagt man das auf Deutsch?» Paolo: «Ich weiß es nicht. Frau Neumann weiß es!» Frau Neumann: «Gute Frage! Eine Sprache lernen ist nicht leicht.»
- Chunks (5): `eine Frage haben`, `wissen`, `sagen`, `auf Deutsch`, `Sprache`
- Small words: `man` (آدم، کسی (وقتی کسِ مشخصی منظور نیست))
- Pattern: wissen: می‌دانم — rows: `ich | *weiß*` · `du | *weißt*` · `er | *weiß*` · `wie | *sagt* | man | das` · `Gute | Frage`
- Grammar: none (vocabulary lesson)

**de-u15-l06 · کمکم می‌کنی؟** (`06-helfen.txt`)
- Scene: Video call; Amir: «Kannst du mir helfen? Ich bin Schüler, und Deutsch ist schwer!» Wanda: «Klar, ich helfe dir! Ich zeige dir das Buch. Leila ist auch Schülerin?»
- Chunks (4): `helfen`, `zeigen`, `Schüler`, `Schülerin`
- Small words: none
- Pattern: به من، به تو، به شما: mir، dir، Ihnen — rows: `kannst | du | *mir* | helfen` · `ich | helfe | *dir*` · `ich | helfe | *Ihnen*` · `ich | *helfe*` · `ich | *zeige* | dir | das`
- Grammar: 25 `dativ-pronomen`

**de-u15-l07 · فکر می‌کنم...** (`07-ich-glaube.txt`)
- Scene: Paolo: «Ich finde den Text langweilig.» Wanda: «Ich glaube, er ist interessant.» Paolo: «Das stimmt. Was denkst du?»
- Chunks (5): `finden-2`, `glauben`, `denken`, `stimmen`, `langweilig`
- Small words: none
- Pattern: نظر دادن — rows: `ich | *finde* | den | Text | gut` · `ich | *glaube*` · `das | *stimmt*` · `du | *denkst*`
- Grammar: none (vocabulary lesson)

**de-u15-l08 · تمام شد!** (`08-fertig.txt`)
- Scene: Frau Neumann: «Seid ihr fertig?» Paolo: «Ja! Ich sehe keinen Fehler.» Wanda: «Das Wort hier ist nicht deutsch, es ist Englisch!» Frau Neumann: «Richtig! Ich sehe nichts mehr.»
- Chunks (4): `fertig`, `sehen`, `nichts`, `deutsch`
- Small words: none
- Pattern: sehen: e در «تو» و «او» ie می‌شود — rows: `ich | *sehe*` · `du | *siehst*` · `er | *sieht*`
- Grammar: 06 `vokalwechsel`

### Unit 16: خانهٔ تازه (`16-neue-wohnung`)

- `unit.txt`: `title: خانهٔ تازه` · `can_do: خانه و اتاق‌هایش را توصیف کنی، بگویی چه چیزی کجاست و چه چیزی را کجا می‌بری، و همسایه‌ها را به خانه‌ات دعوت کنی.`
- Situation: February: Mia has a free room in her flat-share (WG) in Neukölln; Wanda visits, moves in with Lukas's help, and Frau Becker comes to say welcome.

**de-u16-l01 · یک اتاق خالی** (`01-wohnung.txt`)
- Scene: Mia: «Ich habe eine Wohnung. Ein Zimmer ist frei!» Wanda: «Wie viel ist die Miete?» Mia: «300 Euro. Hier ist die Küche, und dort ist das Wohnzimmer. Das Schlafzimmer ist klein.»
- Chunks (5): `Wohnung`, `Miete`, `Küche`, `Wohnzimmer`, `Schlafzimmer`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u16-l02 · از خانه خوشم می‌آید** (`02-balkon.txt`)
- Scene: Wanda: «Die Wohnung gefällt mir! Und der Balkon ist toll.» Mia: «Es gibt auch einen Garten.» Wanda: «Ich liebe Gärten!»
- Chunks (4): `gefallen`, `Balkon`, `Garten`, `lieben`
- Small words: none
- Pattern: gefallen: «خوشم می‌آید» — rows: `es | *gefällt* | mir` · `sie | gefällt | *dir*` · `ich | *liebe*` · `der | Garten | die | *Gärten*`
- Grammar: 25 `dativ-pronomen`

**de-u16-l03 · روی میز، زیر مبل** (`03-auf-dem-tisch.txt`)
- Scene: Mia: «Wo ist der Schlüssel?» Wanda: «Er liegt auf dem Tisch. Nein ... unter dem Sofa!» Mia: «Und das Handy liegt neben der Lampe.»
- Chunks (4): `auf`, `unter`, `neben`, `liegen`
- Small words: none
- Pattern: کجا؟ dem و der بعد از auf، unter، neben — rows: `er | *liegt*` · `auf | *dem* | Tisch` · `unter | *dem* | Sofa` · `neben | *der* | Lampe`
- Grammar: 31 `wo-wohin`, 24 `dativ-praepositionen`

**de-u16-l04 · جلوی خانه** (`04-vor-dem-haus.txt`)
- Scene: Wanda: «Das Fahrrad steht vor dem Haus.» Mia: «Nein, hinter dem Haus! Zwischen dem Baum und dem Auto.» «Die Lampe ist über dem Tisch.»
- Chunks (5): `vor`, `hinter`, `zwischen`, `über`, `stehen`
- Small words: none
- Pattern: ایستاده و خوابیده: steht و liegt — rows: `es | *steht*` · `es | *liegt*` · `*vor* | dem | Haus` · `*hinter* | dem | Haus`
- Grammar: 31 `wo-wohin`

**de-u16-l05 · به آشپزخانه!** (`05-in-die-kueche.txt`)
- Scene: Moving day; Lukas: «Wohin bringst du den Tisch?» Wanda: «In die Küche!» Lukas: «Und das Bett? Ins Schlafzimmer?» Mia: «Gibt es hier Internet?» Wanda: «Ja! Wir haben Glück!»
- Chunks (2): `Internet`, `Glück`
- Small words: none
- Pattern: کجا؟ in der Küche / به کجا؟ in die Küche — rows: `wo | in | *der* | Küche` · `wohin | in | *die* | Küche` · `wo | *im* | Schlafzimmer` · `wohin | *ins* | Schlafzimmer`
- Grammar: 31 `wo-wohin`

**de-u16-l06 · پیش میا** (`06-bei-mia.txt`)
- Scene: Frau Becker on the phone: «Sie wohnen jetzt bei Mia?» Wanda: «Ja! Ich fahre mit dem Taxi. Der Koffer ist schon da.» Frau Becker: «Und zum Kurs? Mit der U-Bahn?»
- Chunks (2): `Taxi`, `Koffer`
- Small words: `bei` (پیشِ، خانهٔ (bei Mia))
- Pattern: mit، bei، zu: بعدشان dem و der — rows: `mit | *dem* | Taxi` · `mit | *der* | U-Bahn` · `*bei* | Mia` · `*zum* | Kurs` · `*zur* | Post`
- Grammar: 24 `dativ-praepositionen`

**de-u16-l07 · خوش آمدید!** (`07-willkommen.txt`)
- Scene: Frau Becker comes with flowers: «Willkommen! Hier sind Blumen für Sie.» Wanda: «Oh, danke schön!» Frau Becker: «Bitte schön! Die Wohnung ist sehr schön.»
- Chunks (3): `willkommen`, `danke schön`, `bitte schön`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

### Unit 17: تلفن و کار (`17-telefon-und-job`)

- `unit.txt`: `title: تلفن و کار` · `can_do: تلفن بزنی و جواب بدهی، پیام و ایمیل بفرستی، از شغل‌ها بگویی و برای یک کار پاره‌وقت درخواست بدهی.`
- Situation: Spring term: Wanda looks for a part-time job, calls and writes e-mails, fills in a form, and starts in a bookshop with new colleagues.

**de-u17-l01 · زنگ می‌زنم** (`01-anrufen.txt`)
- Scene: Mia: «Wanda, dein Handy! Deine Mutter ruft an.» Wanda: «Hallo, Mama!» Mina: «Wie geht's?» Wanda: «Es geht. Ich telefoniere ... ich rufe dich später an!»
- Chunks (3): `anrufen`, `telefonieren`, `es geht`
- Small words: none
- Pattern: anrufen: an آخر جمله — rows: `ich | *rufe* | dich | an` · `sie | *ruft* | an` · `ich | *telefoniere*`
- Grammar: 28 `trennbare-verben`

**de-u17-l02 · ایمیل و نامه** (`02-e-mail.txt`)
- Scene: Wanda at the laptop: «Ich schicke eine E-Mail.» Mia: «Bekommst du auch Briefe?» Wanda: «Ja, von Mama! Ein Gruß aus Teheran!»
- Chunks (5): `E-Mail`, `schicken`, `bekommen`, `Brief`, `Gruß`
- Small words: `von` (از (von Mama))
- Pattern: schicken و bekommen — rows: `ich | *schicke*` · `du | *bekommst*` · `der | Brief | die | *Briefe*`
- Grammar: none (vocabulary lesson)

**de-u17-l03 · دنبال کار** (`03-job-suchen.txt`)
- Scene: Wanda: «Ich suche einen Job.» Paolo: «Ich finde Jobs im Internet. Eine Firma sucht ...» Wanda: «Ein Büro? Nein, danke!»
- Chunks (4): `suchen`, `finden`, `Firma`, `Büro`
- Small words: none
- Pattern: suchen و finden — rows: `ich | *suche*` · `sie | *sucht*` · `ich | *finde*` · `der | Job | die | *Jobs*`
- Grammar: none (vocabulary lesson)

**de-u17-l04 · شغل‌ها** (`04-berufe.txt`)
- Scene: Wanda shows Paolo a photo: «Mein Vater ist Ingenieur, und meine Mutter ist Ärztin.» Paolo: «Mein Bruder ist Koch, und mein Onkel ist Arzt. Und ich bin Verkäufer!»
- Chunks (5): `Arzt`, `Ärztin`, `Ingenieur`, `Koch`, `Verkäufer`
- Small words: none
- Pattern: شغل: بدون ein — rows: `er | ist | *Arzt*` · `sie | ist | *Ärztin*`
- Grammar: none (vocabulary lesson)

**de-u17-l05 · فرم را پر کنید** (`05-formular.txt`)
- Scene: In a bookshop the Chef (the owner): «Guten Tag! Füllen Sie bitte das Formular aus.» Wanda: «Name, Adresse ... fertig!» Chef: «Super! Sie können am Montag beginnen.»
- Chunks (3): `Chef`, `Formular`, `ausfüllen`
- Small words: none
- Pattern: ausfüllen: aus آخر جمله — rows: `*füllen* | Sie | das | Formular | aus` · `ich | *fülle* | das | Formular | aus` · `Sie | *können* | beginnen`
- Grammar: 28 `trennbare-verben`, 29 `imperativ`

**de-u17-l06 · همکارهای تازه** (`06-kollegen.txt`)
- Scene: First day; Lisa: «Hallo! Ich bin Lisa, deine Kollegin. Und das ist Tim, dein Kollege. Wir verkaufen Bücher.» Wanda: «Freut mich!» Tim: «Viel Glück!»
- Chunks (4): `Kollege`, `Kollegin`, `verkaufen`, `viel Glück`
- Small words: none
- Pattern: verkaufen — rows: `wir | *verkaufen*` · `ich | *verkaufe*` · `er | *verkauft*`
- Grammar: none (vocabulary lesson)

**de-u17-l07 · نترس!** (`07-angst.txt`)
- Scene: Evening; Wanda: «Ich habe Angst! Mein Deutsch ist nicht gut.» Mia: «Keine Angst! Bist du traurig? Der Chef gibt dir Zeit.»
- Chunks (4): `Angst`, `Angst haben`, `traurig`, `geben`
- Small words: none
- Pattern: geben: e در «تو» و «او» i می‌شود — rows: `ich | *gebe*` · `du | *gibst*` · `er | *gibt*`
- Grammar: 06 `vokalwechsel`

### Unit 18: پیش دکتر (`18-beim-arzt`)

- `unit.txt`: `title: پیش دکتر` · `can_do: بگویی کجایت درد می‌کند، پیش دکتر بروی، توصیه‌ها را بفهمی و دارو بگیری.`
- Situation: March: Wanda catches a flu; the doctor near the flat, the pharmacy, staying in bed, and Lukas with a football injury.

**de-u18-l01 · مریضم** (`01-krank.txt`)
- Scene: Mia: «Du bist krank?» Wanda: «Ja, ich habe Kopfschmerzen. Mein Kopf ...» Mia: «Du musst zur Ärztin gehen.» Wanda: «Ja, ich bin nicht gesund.»
- Chunks (4): `krank`, `gesund`, `Kopf`, `Kopfschmerzen haben`
- Small words: none
- Pattern: Kopfschmerzen: سردرد — rows: `ich | habe | *Kopfschmerzen*` · `du | *bist* | krank`
- Grammar: none (vocabulary lesson)

**de-u18-l02 · تب دارید؟** (`02-fieber.txt`)
- Scene: At the doctor's; Ärztin: «Haben Sie Fieber?» Wanda: «Ja, 39 Grad. Und Schmerzen.» Ärztin: «Nehmen Sie diese Tablette, dreimal am Tag.»
- Chunks (4): `Fieber`, `Fieber haben`, `Tablette`, `Schmerz`
- Small words: none
- Pattern: جمعِ Schmerz و Tablette — rows: `der | Schmerz | die | *Schmerzen*` · `die | Tablette | die | *Tabletten*` · `*dreimal* | am | Tag`
- Grammar: none (vocabulary lesson)

**de-u18-l03 · کجایت درد می‌کند؟** (`03-tut-weh.txt`)
- Scene: Ärztin: «Was tut weh?» Wanda: «Mein Bauch tut weh, und der Rücken.» Ärztin: «Und die Zähne?» Wanda: «Nein, der Zahn ist gut.»
- Chunks (4): `wehtun`, `Bauch`, `Rücken`, `Zahn`
- Small words: none
- Pattern: درد می‌کند: tut weh و tun weh — rows: `mein | Bauch | *tut* | weh` · `die | Zähne | *tun* | weh` · `der | Zahn | die | *Zähne*`
- Grammar: 28 `trennbare-verben`

**de-u18-l04 · چشم و گوش** (`04-augen-ohren.txt`)
- Scene: Ärztin: «Mund auf, bitte! Und die Augen ... die Ohren sind gut. Die Nase auch.»
- Chunks (4): `Mund`, `Auge`, `Ohr`, `Nase`
- Small words: none
- Pattern: جمع: Augen، Ohren — rows: `das | Auge | die | *Augen*` · `das | Ohr | die | *Ohren*`
- Grammar: none (vocabulary lesson)

**de-u18-l05 · پای لوکاس** (`05-hand-fuss.txt`)
- Scene: Lukas comes back from football: «Mein Bein tut weh! Und der Fuß!» Wanda: «Und die Hand? Der Arm?» Lukas: «Die Hand ist gut.»
- Chunks (4): `Hand`, `Arm`, `Bein`, `Fuß`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u18-l06 · زود خوب شو!** (`06-gute-besserung.txt`)
- Scene: Frau Becker phones: «Gute Besserung, Wanda! Sei ruhig und bleib im Bett!» Mia: «Trink viel Tee!»
- Chunks (1): `gute Besserung`
- Small words: none
- Pattern: دستور: sei، bleib، trink — rows: `*sei* | ruhig` · `*bleib* | im | Bett` · `*trink* | viel | Tee` · `*seien* | Sie | ruhig`
- Grammar: 29 `imperativ`

### Unit 19: سفر (`19-reisen`)

- `unit.txt`: `title: سفر` · `can_do: بلیت بخری، در ایستگاه و فرودگاه راهت را پیدا کنی و از سفر بگویی.`
- Situation: Easter holidays: Wanda's brother Amir flies in from Tehran; they take the train to Hamburg and the sea.

**de-u19-l01 · در ایستگاه قطار** (`01-bahnhof.txt`)
- Scene: At the Hauptbahnhof Wanda: «Eine Fahrkarte nach Hamburg, bitte.» Verkäufer: «Der Zug ist auf Gleis 5.» Wanda: «Danke! Die Bahn ist schnell. Der Bahnhof ist so groß!»
- Chunks (5): `Bahnhof`, `Zug`, `Bahn`, `Fahrkarte`, `Gleis`
- Small words: none
- Pattern: none
- Grammar: none (vocabulary lesson)

**de-u19-l02 · کی حرکت می‌کند؟** (`02-abfahren.txt`)
- Scene: Amir: «Wann fährt der Zug ab?» Wanda: «Um zehn Uhr. Und er kommt um zwölf Uhr in Hamburg an.» Amir: «Abfahrt zehn Uhr, Ankunft zwölf Uhr. Und das Ticket?»
- Chunks (5): `abfahren`, `ankommen`, `Abfahrt`, `Ankunft`, `Ticket`
- Small words: none
- Pattern: abfahren و ankommen: دوتکه — rows: `der | Zug | *fährt* | ab` · `er | *kommt* | an`
- Grammar: 28 `trennbare-verben`

**de-u19-l03 · عوض کنیم؟** (`03-umsteigen.txt`)
- Scene: On the platform; Wanda: «Steig ein, Amir!» Amir: «Müssen wir umsteigen?» Wanda: «Nein. Wir steigen in Hamburg aus.»
- Chunks (3): `einsteigen`, `aussteigen`, `umsteigen`
- Small words: none
- Pattern: einsteigen، aussteigen، umsteigen — rows: `*steig* | ein` · `wir | *steigen* | aus` · `wir | müssen | *umsteigen*`
- Grammar: 28 `trennbare-verben`, 29 `imperativ`

**de-u19-l04 · فرودگاه** (`04-flughafen.txt`)
- Scene: Wanda phones Mina: «Amir fliegt nach Berlin! Das Flugzeug kommt um acht Uhr an.» At the Flughafen: «Hast du den Pass, Amir?»
- Chunks (4): `Flugzeug`, `fliegen`, `Flughafen`, `Pass`
- Small words: none
- Pattern: fliegen — rows: `er | *fliegt*` · `ich | *fliege*`
- Grammar: none (vocabulary lesson)

**de-u19-l05 · سفر** (`05-reise.txt`)
- Scene: Amir: «Ich mache eine Reise! Reist du gern, Wanda?» Wanda: «Ja, sehr gern. Die Reise ist toll!»
- Chunks (3): `Reise`, `eine Reise machen`, `reisen`
- Small words: none
- Pattern: reisen — rows: `du | *reist*` · `ich | *reise*`
- Grammar: none (vocabulary lesson)

**de-u19-l06 · سفر بخیر!** (`06-gute-reise.txt`)
- Scene: Mina on the phone: «Gute Reise! Fahrt ihr Auto?» Wanda: «Nein, Mama, ich fahre nicht Auto. Wir fahren Zug!»
- Chunks (2): `gute Reise`, `Auto fahren`
- Small words: none
- Pattern: فعل با «شما» (جمع): ihr fahrt — rows: `ihr | *fahrt*` · `*fahrt* | ihr`
- Grammar: none (vocabulary lesson)

### Unit 20: آن روزها (`20-erinnerungen`)

- `unit.txt`: `title: آن روزها` · `can_do: بگویی دیروز، آخر هفته و در سفر چه کردی، کجا رفتی و کی برگشتی.`
- Situation: June, the end of Wanda's first year in Berlin: the friends tell their weekends, Wanda tells her mother about Amir's visit, and the year ends with a party in the courtyard.

**de-u20-l01 · دیروز کجا بودی؟** (`01-gestern.txt`)
- Scene: Monday morning; Lena: «Wo warst du gestern?» Wanda: «Ich war in Hamburg, mit Amir. Es war toll!» Lena: «Wir waren zu Hause.»
- Chunks (1): `gestern`
- Small words: none
- Pattern: war: بودم، بودی — rows: `ich | *war*` · `du | *warst*` · `es | *war*` · `wir | *waren*`
- Grammar: 12 `war-hatte`

**de-u20-l02 · داشتم** (`02-hatte.txt`)
- Scene: Amir on a video call: «Unser Großvater hatte ein Pferd!» Wanda: «Ja! Und ich hatte keine Zeit für das Pferd.» Paolo: «Hattest du am Wochenende Zeit?»
- Chunks (1): `Pferd`
- Small words: none
- Pattern: hatte: داشتم، داشتی — rows: `ich | *hatte*` · `du | *hattest*` · `er | *hatte*` · `wir | *hatten*`
- Grammar: 12 `war-hatte`

**de-u20-l03 · چه کار کردی؟** (`03-gemacht.txt`)
- Scene: Lukas: «Was hast du am Wochenende gemacht?» Wanda: «Ich habe viel fotografiert und Kuchen gekauft. Und du? Hast du gelernt?»
- Chunks (1): `fotografieren`
- Small words: none
- Pattern: گذشته با haben: ge…t — rows: `ich | habe | *gemacht*` · `ich | habe | *gekauft*` · `ich | habe | *fotografiert*` · `hast | du | *gelernt*`
- Grammar: 32 `perfekt-haben`

**de-u20-l04 · چه خوردید؟** (`04-gegessen.txt`)
- Scene: Wanda writes to Mina: «Wir waren am Meer. Wir haben Fisch gegessen und Tee getrunken. Amir hat viel gesehen!»
- Chunks (1): `Meer`
- Small words: none
- Pattern: گذشته با haben: ge…en — rows: `ich | habe | *gegessen*` · `ich | habe | *getrunken*` · `ich | habe | *gesehen*` · `ich | habe | *gelesen*` · `ich | habe | *geschrieben*`
- Grammar: 32 `perfekt-haben`

**de-u20-l05 · خرید کردم، زنگ زدم** (`05-eingekauft.txt`)
- Scene: Mia: «Hast du eingekauft?» Wanda: «Ja. Und Mama hat einmal angerufen. Dann haben wir ferngesehen.»
- Chunks (1): `einmal`
- Small words: none
- Pattern: گذشتهٔ فعل‌های دوتکه: ge وسطشان — rows: `ich | habe | *eingekauft*` · `sie | hat | *angerufen*` · `wir | haben | *ferngesehen*`
- Grammar: 32 `perfekt-haben`, 28 `trennbare-verben`

**de-u20-l06 · رفتیم!** (`06-gefahren.txt`)
- Scene: Wanda: «Am Samstag sind wir nach Hamburg gefahren. Am Sonntag sind wir auf einen Berg gegangen.» Lena: «Ein Berg in Hamburg?» Wanda: «Ja, ein Berg! Klein, aber ein Berg!»
- Chunks (1): `Berg`
- Small words: none
- Pattern: گذشته با sein: رفتن و آمدن — rows: `ich | *bin* | gefahren` · `wir | sind | *gefahren*` · `wir | sind | *gegangen*` · `er | ist | *gekommen*`
- Grammar: 33 `perfekt-sein`

**de-u20-l07 · ماندم** (`07-geblieben.txt`)
- Scene: Wanda to Mina: «Amir ist nach Teheran geflogen. Ich bin in Berlin geblieben. Er ist gut angekommen?» Mina: «Ja! Er ist gut angekommen.» Wanda: «In Hamburg sind wir auch in ein Dorf gefahren.»
- Chunks (1): `Dorf`
- Small words: none
- Pattern: گذشته با sein: پرواز کرد، ماند، رسید — rows: `er | ist | *geflogen*` · `ich | bin | *geblieben*` · `er | ist | *angekommen*` · `ich | bin | *aufgestanden*`
- Grammar: 33 `perfekt-sein`

**de-u20-l08 · جشن آخر سال** (`08-party.txt`)
- Scene: Party in the courtyard; Wanda: «Das Jahr war toll! Ich habe viel gelernt.» Frau Becker: «Alles Gute, Wanda!» Mia: «Ja, alles war super!»
- Chunks (1): `alles Gute`
- Small words: none
- Pattern: none
- Grammar: 12 `war-hatte`, 32 `perfekt-haben`, 33 `perfekt-sein`

## 4. Coverage

### 4a. Every card word of A1.tsv and the lesson that makes it a chunk

In the order and under the headings of A1.tsv. `u01` = unit 1 (written). Card words are the 660 lines without `no_card` and not colloquial; the six colloquial words (`Mama`, `Papa`, `Oma`, `Opa`, `Uni`, `Kuli`) have no card and can only be small words (`Mama` is one in de-u09-l01). The 37 `no_card` function words (der, die, das, ein, kein, nicht, ich … und) are small words or pattern cells; where each first comes is in section 5.

**first words: greeting, sein and haben, people, question words** (127): `hallo` u01; `ja` u01; `nein` u01; `sein` u03-l03; `haben` u04-l03; `heißen` u01; `Name` u03-l09; `Mann` u02-l05; `Frau` u02-l05; `Kind` u09-l03; `Herr` u03-l09; `wer` u03-l08; `was` u02-l01; `wo` u02-l04; `wie` u01; `woher` u03-l01; `kommen` u03-l01; `aus` u03-l01; `wohnen` u03-l06; `in` u03-l06; `danke` u01; `bitte` u01; `Deutsch` u03-l04; `sprechen` u03-l04; `Sprache` u15-l05; `Land` u03-l06; `Stadt` u03-l06; `gut` u01; `sehr` u01; `auch` u01; `hier` u02-l01; `dort` u02-l04; `da` u02-l04; `Haus` u02-l08; `zu Hause` u07-l07; `nach Hause` u07-l07; `groß` u02-l06; `klein` u02-l06; `neu` u02-l06; `alt` u02-l06; `jung` u09-l06; `machen` u06-l06; `gehen` u07-l01; `oder` u06-l07; `aber` u02-l06; `Freund` u02-l05; `Freundin` u02-l05; `lernen` u03-l07; `Buch` u02-l01; `lesen` u06-l04; `schreiben` u06-l04; `Wort` u03-l05; `verstehen` u03-l05; `wissen` u15-l05; `Tag` u08-l05; `heute` u06-l06; `morgen` u06-l06; `jetzt` u03-l06; `essen` u05-l07; `trinken` u05-l06; `Wasser` u05-l01; `Kaffee` u05-l01; `Tee` u05-l01; `Brot` u05-l02; `mit` u05-l08; `für` u02-l07; `Auto` u04-l07; `fahren` u07-l04; `nach` u07-l04; `arbeiten` u06-l03; `Arbeit` u06-l03; `Schule` u12-l04; `Mutter` u09-l01; `Vater` u09-l01; `Eltern` u09-l02; `möchten` u05-l01; `mögen` u06-l02; `wollen` u10-l04; `können` u10-l01; `müssen` u14-l04; `dürfen` u14-l07; `kaufen` u13-l01; `brauchen` u13-l01; `viel` u14-l05; `wenig` u14-l05; `Geld` u14-l04; `schön` u02-l08; `schlecht` u13-l04; `spielen` u06-l04; `hören` u06-l04; `sehen` u15-l08; `sagen` u15-l05; `fragen` u15-l03; `antworten` u15-l02; `geben` u17-l07; `es gibt` u04-l06; `nehmen` u05-l08; `kennen` u09-l07; `finden` u17-l03; `suchen` u17-l03; `Mensch` u03-l08; `Leute` u03-l08; `immer` u08-l08; `oft` u08-l08; `manchmal` u08-l08; `nie` u08-l08; `noch` u07-l08; `schon` u08-l07; `nur` u14-l05; `gern` u05-l06; `wann` u08-l08; `warum` u06-l05; `wohin` u07-l07; `welcher` u13-l08; `wie viel` u13-l02; `alle` u09-l08; `alles` u13-l10; `etwas` u13-l03; `nichts` u15-l08; `jeder` u12-l08; `tschüss` u01; `auf Wiedersehen` u01; `Entschuldigung` u02-l04; `okay` u10-l05; `guten Tag` u01; `Morgen` u08-l03; `guten Morgen` u01

**person: name, address, age, origin** (23): `Vorname` u03-l09; `Familienname` u03-l09; `Nachname` u03-l09; `Adresse` u06-l01; `Straße` u06-l01; `Nummer` u04-l02; `Telefon` u04-l03; `Telefonnummer` u04-l03; `Jahr` u04-l04; `Alter` u04-l04; `Jahre alt sein` u04-l04; `geboren` u09-l05; `ledig` u09-l05; `verheiratet` u09-l05; `Persisch` u03-l04; `Englisch` u03-l04; `deutsch` u15-l08; `Iraner` u03-l02; `Iranerin` u03-l02; `Person` u09-l06; `Junge` u09-l03; `Mädchen` u09-l03; `Baby` u09-l03

**family** (15): `Familie` u09-l01; `Bruder` u09-l01; `Schwester` u09-l01; `Geschwister` u09-l02; `Sohn` u09-l02; `Tochter` u09-l02; `Mann-2` u09-l05; `Frau-2` u09-l05; `Großmutter` u09-l04; `Großvater` u09-l04; `Großeltern` u09-l04; `Onkel` u09-l04; `Tante` u09-l04; `allein` u06-l07; `zusammen` u06-l07

**numbers** (34): `Zahl` u04-l05; `null` u04-l01; `eins` u04-l01; `zwei` u04-l01; `drei` u04-l01; `vier` u04-l01; `fünf` u04-l01; `sechs` u04-l02; `sieben` u04-l02; `acht` u04-l02; `neun` u04-l02; `zehn` u04-l02; `elf` u04-l04; `zwölf` u04-l04; `dreizehn` u04-l05; `vierzehn` u04-l05; `fünfzehn` u04-l05; `sechzehn` u04-l05; `siebzehn` u04-l06; `achtzehn` u04-l06; `neunzehn` u04-l06; `zwanzig` u04-l06; `dreißig` u05-l04; `vierzig` u05-l04; `fünfzig` u05-l04; `sechzig` u05-l04; `siebzig` u14-l06; `achtzig` u14-l06; `neunzig` u14-l06; `hundert` u14-l06; `tausend` u14-l06; `erste` u11-l07; `halb` u08-l01; `mehr` u14-l06

**time: clock, parts of the day, days, months, seasons** (66): `Zeit` u06-l08; `Zeit haben` u06-l08; `Uhr` u08-l01; `Stunde` u08-l02; `Minute` u08-l01; `Viertel` u08-l01; `Wie spät ist es?` u08-l01; `Woche` u08-l04; `Monat` u11-l04; `Wochenende` u08-l05; `Vormittag` u08-l03; `Mittag` u08-l03; `Nachmittag` u08-l03; `Abend` u08-l03; `Nacht` u08-l03; `guten Abend` u01; `gute Nacht` u01; `gestern` u20-l01; `bis` u08-l02; `später` u08-l07; `bald` u10-l08; `dann` u07-l03; `wieder` u12-l08; `einmal` u20-l05; `noch einmal` u03-l05; `gleich` u12-l01; `früh` u08-l07; `spät` u08-l07; `Montag` u08-l04; `Dienstag` u08-l04; `Mittwoch` u08-l04; `Donnerstag` u08-l04; `Freitag` u08-l04; `Samstag` u08-l05; `Sonntag` u08-l05; `Januar` u11-l05; `Februar` u11-l05; `März` u11-l05; `April` u11-l05; `Mai` u11-l05; `Juni` u11-l05; `Juli` u11-l06; `August` u11-l06; `September` u11-l06; `Oktober` u11-l06; `November` u11-l06; `Dezember` u11-l06; `Jahreszeit` u11-l04; `Frühling` u11-l04; `Sommer` u11-l04; `Herbst` u11-l03; `Winter` u11-l03; `Datum` u11-l07; `Geburtstag` u11-l07; `Geburtstag haben` u11-l07; `Geschenk` u11-l07; `herzlichen Glückwunsch` u11-l07; `Termin` u08-l06; `einen Termin haben` u08-l06; `einen Termin machen` u08-l06; `Pause` u12-l05; `Pause machen` u12-l05; `Moment` u08-l06; `dauern` u08-l02; `frei` u06-l06; `frei haben` u10-l08

**daily routine** (12): `schlafen` u12-l01; `aufstehen` u12-l01; `duschen` u12-l02; `frühstücken` u12-l03; `beginnen` u08-l02; `anfangen` u12-l04; `warten` u08-l07; `bleiben` u12-l08; `leben` u09-l08; `müde` u12-l01; `zur Schule gehen` u12-l04; `zur Arbeit gehen` u12-l04

**food and drink** (54): `Essen` u12-l05; `Frühstück` u12-l03; `Mittagessen` u12-l05; `Abendessen` u12-l06; `zu Mittag essen` u12-l05; `zu Abend essen` u12-l06; `kochen` u06-l07; `Kaffee kochen` u14-l08; `schmecken` u14-l03; `lecker` u05-l08; `Hunger` u04-l08; `Hunger haben` u04-l08; `Durst` u04-l08; `Durst haben` u04-l08; `Brötchen` u05-l02; `Butter` u12-l03; `Käse` u12-l03; `Wurst` u14-l05; `Fleisch` u13-l03; `Fisch` u13-l03; `Hähnchen` u13-l03; `Ei` u12-l03; `Reis` u13-l03; `Salat` u14-l02; `Suppe` u13-l04; `Nudel` u13-l04; `Pizza` u14-l02; `Obst` u05-l07; `Gemüse` u13-l01; `Apfel` u05-l07; `Banane` u05-l07; `Orange` u05-l07; `Tomate` u13-l01; `Kartoffel` u13-l02; `Kuchen` u05-l02; `Schokolade` u05-l08; `Eis` u05-l08; `Zucker` u05-l05; `Salz` u13-l04; `Milch` u05-l05; `Saft` u05-l05; `Cola` u05-l06; `Getränk` u05-l05; `Glas` u14-l03; `Tasse` u14-l03; `Flasche` u14-l03; `Teller` u14-l02; `Restaurant` u14-l01; `Speisekarte` u14-l01; `bestellen` u14-l02; `Café` u07-l02; `essen gehen` u14-l01; `ich hätte gern` u14-l01; `guten Appetit` u14-l03

**shopping and money** (27): `Euro` u05-l03; `Cent` u05-l03; `kosten` u05-l03; `Wie viel kostet das?` u05-l03; `Preis` u05-l03; `billig` u13-l09; `teuer` u13-l09; `zu-adv` u13-l09; `bezahlen` u05-l04; `Rechnung` u14-l04; `Kasse` u13-l09; `Geschäft` u13-l10; `Supermarkt` u07-l06; `Markt` u13-l01; `Bäckerei` u05-l02; `einkaufen` u12-l06; `einkaufen gehen` u12-l06; `verkaufen` u17-l06; `Kilo` u13-l02; `Gramm` u13-l02; `Liter` u13-l02; `Stück` u14-l05; `Karte` u14-l04; `offen` u13-l10; `geschlossen` u13-l10; `öffnen` u13-l10; `schließen` u13-l10

**home** (23): `Wohnung` u16-l01; `Zimmer` u02-l04; `Küche` u16-l01; `Bad` u12-l02; `Toilette` u12-l02; `Dusche` u12-l02; `Schlafzimmer` u16-l01; `Wohnzimmer` u16-l01; `Garten` u16-l02; `Balkon` u16-l02; `Tür` u02-l02; `Fenster` u02-l03; `Tisch` u02-l02; `Stuhl` u02-l02; `Bett` u02-l03; `ins Bett gehen` u12-l08; `Schrank` u02-l03; `Sofa` u02-l08; `Lampe` u02-l02; `Kühlschrank` u02-l08; `Bild` u02-l01; `Schlüssel` u02-l03; `Miete` u16-l01

**city and places** (27): `Dorf` u20-l07; `Platz` u07-l07; `Zentrum` u06-l01; `Bank` u07-l01; `Post` u07-l01; `Kino` u07-l02; `ins Kino gehen` u07-l02; `Museum` u07-l02; `Park` u11-l08; `Schwimmbad` u07-l06; `Polizei` u07-l06; `Krankenhaus` u07-l06; `Apotheke` u07-l01; `Hotel` u07-l06; `links` u07-l03; `rechts` u07-l03; `geradeaus` u07-l03; `weit` u06-l01; `nah` u06-l01; `auf` u16-l03; `unter` u16-l03; `über` u16-l04; `neben` u16-l03; `vor` u16-l04; `hinter` u16-l04; `zwischen` u16-l04; `ohne` u05-l05

**transport and travel** (36): `Bus` u07-l04; `Bus fahren` u07-l05; `Zug` u19-l01; `Bahn` u19-l01; `U-Bahn` u07-l04; `Taxi` u16-l06; `Fahrrad` u07-l05; `Fahrrad fahren` u07-l05; `Auto fahren` u19-l06; `Flugzeug` u19-l04; `fliegen` u19-l04; `Bahnhof` u19-l01; `Haltestelle` u07-l04; `Flughafen` u19-l04; `Fahrkarte` u19-l01; `Ticket` u19-l02; `Gleis` u19-l01; `abfahren` u19-l02; `ankommen` u19-l02; `einsteigen` u19-l03; `aussteigen` u19-l03; `umsteigen` u19-l03; `Abfahrt` u19-l02; `Ankunft` u19-l02; `schnell` u07-l05; `langsam` u07-l08; `Reise` u19-l05; `eine Reise machen` u19-l05; `reisen` u19-l05; `Urlaub` u10-l08; `Urlaub machen` u10-l08; `Ferien` u10-l08; `Koffer` u16-l06; `Pass` u19-l04; `Meer` u20-l04; `gute Reise` u19-l06

**work** (19): `Beruf` u06-l03; `Job` u06-l03; `Firma` u17-l03; `Büro` u17-l03; `Chef` u17-l05; `Kollege` u17-l06; `Kollegin` u17-l06; `Arzt` u17-l04; `Ärztin` u17-l04; `Lehrer` u03-l02; `Lehrerin` u03-l02; `Student` u03-l02; `Studentin` u03-l02; `Schüler` u15-l06; `Schülerin` u15-l06; `Verkäufer` u17-l04; `Ingenieur` u17-l04; `Kellner` u14-l02; `Koch` u17-l04

**school and course** (28): `Kurs` u03-l03; `Klasse` u03-l03; `Universität` u03-l07; `studieren` u03-l07; `Prüfung` u15-l04; `Test` u15-l04; `Frage` u03-l07; `eine Frage haben` u15-l05; `Antwort` u15-l02; `Hausaufgabe` u15-l01; `Hausaufgaben machen` u15-l01; `Heft` u02-l07; `Kugelschreiber` u02-l07; `Bleistift` u02-l07; `Papier` u15-l01; `Seite` u15-l01; `Text` u15-l01; `Satz` u15-l02; `Beispiel` u15-l02; `Buchstabe` u15-l02; `buchstabieren` u03-l09; `wiederholen` u07-l08; `Fehler` u15-l03; `Fehler machen` u15-l03; `richtig` u15-l03; `falsch` u15-l03; `auf Deutsch` u15-l05; `Wie bitte?` u03-l05

**body and health** (23): `Kopf` u18-l01; `Auge` u18-l04; `Ohr` u18-l04; `Nase` u18-l04; `Mund` u18-l04; `Zahn` u18-l03; `Haar` u09-l06; `Hand` u18-l05; `Arm` u18-l05; `Bauch` u18-l03; `Rücken` u18-l03; `Bein` u18-l05; `Fuß` u18-l05; `zu Fuß gehen` u07-l05; `krank` u18-l01; `gesund` u18-l01; `Schmerz` u18-l02; `Kopfschmerzen haben` u18-l01; `wehtun` u18-l03; `Fieber` u18-l02; `Fieber haben` u18-l02; `Tablette` u18-l02; `gute Besserung` u18-l06

**clothes and colours** (22): `Kleidung` u13-l05; `tragen` u13-l07; `Hose` u13-l05; `Hemd` u13-l05; `T-Shirt` u13-l05; `Pullover` u13-l05; `Jacke` u13-l08; `Mantel` u13-l08; `Kleid` u13-l08; `Rock` u13-l08; `Schuh` u13-l08; `Tasche` u13-l09; `Farbe` u13-l06; `rot` u13-l06; `blau` u13-l06; `grün` u13-l06; `gelb` u13-l06; `schwarz` u13-l06; `weiß` u13-l07; `grau` u13-l07; `braun` u13-l07; `orange` u13-l07

**weather and nature** (20): `Wetter` u11-l01; `Sonne` u11-l01; `scheinen` u11-l01; `Regen` u11-l02; `regnen` u11-l02; `Schnee` u11-l03; `schneien` u11-l03; `Wind` u11-l02; `warm` u11-l01; `kalt` u11-l02; `heiß` u11-l01; `Grad` u11-l02; `Berg` u20-l06; `Baum` u11-l08; `Blume` u11-l08; `Tier` u11-l08; `Hund` u04-l07; `Katze` u04-l07; `Vogel` u11-l08; `Pferd` u20-l02

**free time** (35): `Freizeit` u10-l02; `Hobby` u10-l02; `Sport` u06-l02; `Sport machen` u10-l02; `Fußball` u06-l02; `Fußball spielen` u10-l02; `Karten spielen` u10-l02; `Spiel` u10-l02; `Musik` u06-l02; `Musik hören` u10-l06; `Film` u10-l03; `Konzert` u10-l03; `schwimmen` u10-l01; `schwimmen gehen` u10-l01; `laufen` u10-l06; `spazieren gehen` u10-l06; `tanzen` u10-l01; `singen` u10-l06; `Foto` u09-l08; `Fotos machen` u09-l08; `fotografieren` u20-l03; `Party` u06-l08; `Spaß` u10-l04; `Spaß machen` u10-l04; `viel Spaß` u10-l04; `Glück` u16-l05; `viel Glück` u17-l06; `Angst` u17-l07; `Angst haben` u17-l07; `treffen` u10-l07; `besuchen` u10-l07; `einladen` u10-l07; `kennenlernen` u10-l07; `freut mich` u01; `mitkommen` u10-l03

**phone, mail, forms** (17): `Handy` u04-l03; `anrufen` u17-l01; `telefonieren` u17-l01; `E-Mail` u17-l02; `Brief` u17-l02; `Gruß` u17-l02; `schicken` u17-l02; `bekommen` u17-l02; `Computer` u12-l07; `Internet` u16-l05; `Zeitung` u12-l07; `Radio` u12-l07; `Fernseher` u12-l07; `fernsehen` u12-l07; `Information` u07-l08; `Formular` u17-l05; `ausfüllen` u17-l05

**everyday verbs and opinions** (42): `helfen` u15-l06; `zeigen` u15-l06; `bringen` u14-l08; `holen` u14-l08; `stehen` u16-l04; `sitzen` u14-l07; `liegen` u16-l03; `glauben` u15-l07; `denken` u15-l07; `stimmen` u15-l07; `finden-2` u15-l07; `gefallen` u16-l02; `lieben` u16-l02; `leidtun` u14-l07; `es tut mir leid` u14-l07; `Problem` u04-l07; `kein Problem` u04-l07; `das macht nichts` u10-l05; `vielleicht` u10-l03; `natürlich` u06-l05; `leider` u10-l05; `doch` u04-l08; `so` u12-l08; `in Ordnung` u10-l05; `toll` u06-l08; `super` u06-l08; `nett` u03-l08; `freundlich` u09-l07; `lustig` u09-l07; `ruhig` u09-l07; `glücklich` u09-l08; `traurig` u17-l07; `interessant` u06-l05; `langweilig` u15-l07; `leicht` u15-l04; `schwer` u15-l04; `einfach` u15-l04; `wichtig` u06-l05; `lang` u09-l06; `kurz` u09-l06; `fertig` u15-l08; `klar` u10-l05

**greetings and wishes for later in A1** (10): `willkommen` u16-l07; `vielen Dank` u14-l08; `danke schön` u16-l07; `bitte schön` u16-l07; `Wie geht's?` u01; `es geht` u17-l01; `bis bald` u01; `bis morgen` u01; `alles Gute` u20-l08; `schönes Wochenende` u08-l05

**Left to the usual engine after the path:** none. Every card word is a chunk once. Three pairs share a lemma and a card display on purpose: `Mann` (مرد, de-u02-l05) and `Mann-2` (شوهر, de-u09-l05), `Frau` (زن) and `Frau-2` (همسر), `finden` (پیدا کردن, de-u17-l03) and `finden-2` (به نظر رسیدن, de-u15-l07); each is taught in its own sense and scene.

### 4b. Old grammar units and where the path covers them

There are 34 old units in `content/de/grammar/A1/`. Each is covered by at least one pattern; most are split into small steps.

| # | Unit | Lessons (first step → last) |
| --- | --- | --- |
| 01 | `sein` (فعل sein (بودن) در زمان حال) | u01-l02, u01-l03, u01-l06, u03-l03 |
| 02 | `praesens` (فعل‌های باقاعده در زمان حال) | u01-l04, u01-l08, u03-l01, u03-l06, u06-l03, u06-l04, u08-l07, u15-l02 |
| 03 | `pronomen` (ضمیرهای فاعلی: er یا sie، du یا Sie) | u01-l03, u01-l06, u02-l05, u03-l03 |
| 04 | `haben` (فعل haben (داشتن) در زمان حال) | u04-l03 |
| 05 | `verbposition` (جای فعل: همیشه بخش دوم جمله) | u03-l08, u06-l06, u10-l01, u10-l03 |
| 06 | `vokalwechsel` (فعل‌هایی که حرف صدادارشان عوض می‌شود: du sprichst، er fährt) | u03-l04, u05-l07, u05-l08, u06-l04, u07-l04, u10-l06, u10-l07, u12-l01, u12-l07, u13-l07, u15-l08, u17-l07 |
| 07 | `moechten` (möchte: خواستن مؤدبانه) | u05-l01, u14-l01 |
| 08 | `w-fragen` (سؤال با کلمه پرسشی: wer، was، wo، woher …) | u01-l04, u02-l04, u03-l08, u06-l05 |
| 09 | `ja-nein-fragen` (سؤال بله و نه: فعل اول جمله) | u03-l07 |
| 10 | `aus-in-nach` (aus، in و nach با شهر و کشور؛ zu Hause و nach Hause) | u03-l01, u03-l06, u07-l04, u07-l07 |
| 11 | `der-die-das` (der، die، das: جنس اسم و حرف تعریف معین) | u02-l02 |
| 12 | `war-hatte` (war و hatte: «بود» و «داشت») | u20-l01, u20-l02, u20-l08 |
| 13 | `ein-eine` (ein و eine: حرف تعریف نامعین) | u02-l03 |
| 14 | `er-sie-es-sachen` (er، sie، es برای چیزها) | u02-l05 |
| 15 | `plural` (جمع اسم‌ها: Kinder، Frauen، Autos) | u02-l07, u04-l04, u05-l02, u09-l06, u11-l08 |
| 16 | `nicht` (منفی با nicht و جای آن در جمله) | u02-l08, u03-l05, u10-l05 |
| 17 | `kein` (kein و keine: منفی اسم) | u04-l07 |
| 18 | `ja-nein-doch` (ja، nein و doch: جواب به سؤال منفی) | u04-l08 |
| 19 | `koennen` (können و قاب جمله: Ich kann heute nicht kommen) | u10-l01 |
| 20 | `muessen-wollen` (müssen و wollen: باید و می‌خواهم) | u10-l04, u14-l04 |
| 21 | `duerfen` (dürfen: اجازه داشتن و «نباید») | u14-l07 |
| 22 | `akkusativ` (den، einen، keinen: مفعول مذکر) | u05-l01, u07-l06, u09-l03, u13-l05 |
| 23 | `personalpronomen-akkusativ` (mich، dich، ihn: ضمیر مفعولی) | u09-l07, u13-l09 |
| 24 | `dativ-praepositionen` (mit، zu، bei، von و حالت Dativ) | u07-l01, u16-l03, u16-l06 |
| 25 | `dativ-pronomen` (mir، dir، Ihnen: «به من»، «به تو») | u14-l03, u14-l07, u15-l06, u16-l02 |
| 26 | `possessiv` (mein، dein، sein، ihr: مال من، مال تو) | u09-l01, u09-l02, u09-l04, u09-l05 |
| 27 | `gern-moegen` (gern و mögen: دوست داشتن) | u05-l06, u06-l02 |
| 28 | `trennbare-verben` (فعل‌های جداشدنی: Ich stehe um 7 Uhr auf) | u10-l03, u10-l07, u12-l01, u12-l04, u12-l06, u12-l07, u17-l01, u17-l05, u18-l03, u19-l02, u19-l03, u20-l05 |
| 29 | `imperativ` (فعل امر: Komm! Kommt! Kommen Sie!) | u07-l03, u07-l08, u15-l01, u15-l02, u17-l05, u18-l06, u19-l03 |
| 30 | `zeitangaben` (um، am، im: کی؟) | u08-l02, u08-l03, u08-l08, u11-l03, u11-l07 |
| 31 | `wo-wohin` (im Park یا in den Park: کجا و به کجا) | u07-l02, u07-l07, u16-l03, u16-l04, u16-l05 |
| 32 | `perfekt-haben` (Perfekt با haben: Ich habe Pizza gegessen) | u20-l03, u20-l04, u20-l05, u20-l08 |
| 33 | `perfekt-sein` (Perfekt با sein: Ich bin nach Berlin gefahren) | u20-l06, u20-l07, u20-l08 |
| 34 | `und-aber-oder` (und، aber، oder و dann: وصل کردن دو جمله) | u06-l07 |

Where the path changes the old order, and why:
- **11 der/die/das and 13 ein/eine** come first (de-u02-l01 to l03) instead of 11th and 13th: every noun chunk's card shows its article, so they are needed from the first object Wanda names.
- **14 er/sie/es for things** comes right after (de-u02-l05): «Wo ist der Schlüssel? — Er ist hier!» is a first-week need, and it shows at once why the article matters.
- **15 plural** starts in de-u02-l07 and grows by need (Jahre, Brote, Tomaten, Kartoffeln, Bäume, Gärten…), each plural taught as a row.
- **01 sein** is spread over unit 1 (bin, bist, sind), unit 2 (ist) and the full table in de-u03-l03.
- **05 verb position** comes in three steps: W-questions (de-u03-l08), «Heute lerne ich» (de-u06-l06), and the frame with modal and separable verbs (de-u10-l01, l03).
- **06 vowel change** is never a table of its own: each verb brings its two changed forms when the story needs it (list in section 1).
- **12 war / hatte** moves from 12th to the end (de-u20-l01, l02), next to the Perfekt: until then Wanda speaks in the present, and the past comes as one block (as in the French path, its decision D6).
- **22 accusative** is a spiral: `einen` as a small word with `möchte` (de-u05-l01), `es gibt einen` (de-u07-l06), then the full contrast `einen / keinen / den` with the family (de-u09-l03), only after der/die/das, ein/eine, kein and plurals are solid (units 2 to 4). See decision D3.
- **24, 25 dative**: fixed pieces first (`Und dir?`, `zur`, `ins`, `am`, `im`, `Es tut mir leid`, `Schmeckt es dir?`), then the pronouns (de-u15-l06) and the prepositions with `dem` and `der` in the new flat (de-u16-l03 to l06).
- **26 possessives** all come in unit 9 with the family: mein (l01), dein (l02), sein / ihr (l04), unser / euer (l05).
- **27 gern** comes with drinks (de-u05-l06) before `mögen` (de-u06-l02).
- **28 separable verbs** start with `mitkommen` (de-u10-l03); the daily routine of unit 12 brings most of them.
- **29 imperative**: `Sie` forms with directions (de-u07-l03, l08), `du` and `ihr` in class (de-u15-l01, l02), `sei`, `bleib`, `trink` for the sick (de-u18-l06), `steig ein` on the train (de-u19-l03).
- **30 time words**: `um` (de-u08-l02), `am` (de-u08-l03), `im` with seasons and months (de-u11-l03), `am ersten` (de-u11-l07).
- **31 wo / wohin**: `ins Kino` (de-u07-l02), `zu Hause / nach Hause` (de-u07-l07), the full `in der / in die` in the new flat (de-u16-l03 to l05).
- **32, 33 Perfekt** stay last (unit 20), as in the old order and in the brief.

### 4c. Totals

- Units: 20 (unit 1 written + 19 planned). Lessons: 157 (149 planned, 6 to 10 per unit).
- Chunks: 660 (20 in unit 1 + 640 planned) = all 660 card words; none left to the engine.
- Average chunks per planned lesson: 4.30; per unit: u02 4.2, u03 4.3, u04 5.1, u05 4.5, u06 4.2, u07 4.4, u08 5.0, u09 4.6, u10 4.5, u11 5.1, u12 4.5, u13 5.2, u14 4.6, u15 4.8, u16 3.6, u17 4.0, u18 3.5, u19 3.7, u20 1.0. No lesson has more than 6.
- Lessons by number of chunks: 1 chunk: 9, 2 chunks: 3, 3 chunks: 8, 4 chunks: 58, 5 chunks: 57, 6 chunks: 14.

## 5. Order checks

What I checked, with a script over this plan's data (the same reading rule as `content:check`: a sentence is cut into pieces of letters, each piece lower-cased; a run of pieces may be read as one taught multi-word form or piece by piece; names of `names.txt` and digits are free; unit 1 is read from its files):

- Every chunk is a word code of A1.tsv with a review card, of level A1, and is a chunk only once in the whole path (none repeats a unit 1 chunk). All 660 card words are placed.
- Every German line quoted in the scenes reads with the forms taught up to that lesson: unit 1, then chunks (their dictionary form only), small words and pattern rows. Lines that failed were rewritten (for example «Ich spiele gern Karten» before `Karten` is a form of its own, «Wir gehen spazieren» before the row `wir | gehen | spazieren`, «Gesund ist besser» before `besser`, «Er ist in das Dorf gefahren, zu Oma» with the untaught `Oma`).
- Pattern rows are written one word per cell, because the checker counts each cell as one form: `der | Tisch | ist | groß` teaches `groß` on its own, `der Tisch | ist groß` would not.
- A noun chunk is shown with its article, so `das` (de-u02-l01), `der` and `die` (de-u02-l02) come before every noun chunk, and `die` before every plural-only noun (`Leute` de-u03-l08, `Eltern` and `Geschwister` de-u09-l02, `Großeltern` de-u09-l04, `Ferien` de-u10-l08). `Entschuldigung` (die) waits for de-u02-l04 for this reason; in unit 1 Wanda greets Frau Becker with `Guten Tag` instead.
- Split phrases get their pieces from a chunk or a row of the same or an earlier lesson: `Hunger haben` with the chunk `Hunger` (de-u04-l08), `es gibt` with the rows `es | gibt` and `gibt | es` (de-u04-l06), `zu Fuß gehen` with the row `ich | gehe | zu | Fuß` (de-u07-l05), `Spaß machen` with the row `das | macht | Spaß` (de-u10-l04), `frei haben` with `frei` (de-u06-l06), `Fotos machen` with the row of `Fotos` (de-u09-l08), `Kopfschmerzen haben` with the row `ich | habe | Kopfschmerzen` (de-u18-l01).
- No possessive (`mein`, `dein`…) before unit 9, no `dem` before de-u16-l03, no person form of a verb before its row or small word, no past tense before unit 20.
- What a script cannot see: forms written the same count as one (`ihr` «شما» and `ihr` «مالِ او»; `Sie` and `sie`; `das` «این» and the article; `der` as the dative of `die`). The checker accepts them as soon as one of them is taught, so I checked such lines by hand: «Ihr Familienname?» (de-u03-l09) became «Wie ist der Familienname?», and «in der Nacht» (de-u08-l03) was taken out. Writers should keep doing this.

How the big topics are spread:

- **Numbers:** 0–5 de-u04-l01, 6–10 de-u04-l02, 11–12 de-u04-l04 (age), 13–16 de-u04-l05, 17–20 de-u04-l06, 30–60 and «einundzwanzig» de-u05-l04 (prices), `erste` and dates de-u11-l07, 70–1000 de-u14-l06. Every later unit uses them (time, prices, rooms, rent, platforms, temperature).
- **Time and days:** `guten Morgen`, `guten Tag`, `guten Abend`, `gute Nacht`, `bis morgen`, `bis bald` (unit 1); `jetzt` de-u03-l06; `heute`, `morgen` de-u06-l06; the clock de-u08-l01; `um`, `beginnen`, `dauern` de-u08-l02; parts of the day de-u08-l03; days de-u08-l04/l05; appointments de-u08-l06; early and late de-u08-l07; frequency de-u08-l08; seasons and months de-u11-l03 to l06; `jeden Tag`, `wieder` de-u12-l08; `gestern`, `einmal` unit 20.
- **Family:** all of unit 9 (with the possessives), then Mina and Amir return in de-u11-l01, de-u12-l08, de-u15-l06, de-u17-l01, unit 19 and unit 20.
- **Food and drink:** `Kaffee` known in unit 1; café, bakery, prices, fruit and ice cream in unit 5; breakfast, lunch and dinner in unit 12; market and supermarket de-u13-l01 to l04; restaurant, Christmas market and an Iranian dinner in unit 14.
- **Places:** the room (unit 2), the language school (unit 3), street and quarter de-u06-l01, the city with directions and transport (unit 7), the flat-share (unit 16), the bookshop (unit 17), the station and the airport (unit 19).
- **Verbs in the present:** `sein` (ich bin u01-l02, du bist u01-l03, Sie sind u01-l06, ist de-u02-l01, full de-u03-l03); `heißen` u01-l04, l08; `kommen` de-u03-l01; `sprechen` de-u03-l04; `verstehen` de-u03-l05; `wohnen` de-u03-l06; `lernen`, `studieren` de-u03-l07; `haben` de-u04-l03; `möchten` de-u05-l01; `kosten` de-u05-l03; `trinken` de-u05-l06; `essen` de-u05-l07; `nehmen` de-u05-l08; `mögen` de-u06-l02; `arbeiten` de-u06-l03; `lesen`, `hören`, `spielen`, `schreiben` de-u06-l04; `machen` de-u06-l06; `kochen` de-u06-l07; `gehen` de-u07-l01; `fahren` de-u07-l04; `beginnen`, `dauern` de-u08-l02; `warten` de-u08-l07; `kennen` de-u09-l07; `leben` de-u09-l08; `können` de-u10-l01; `wollen` de-u10-l04; `laufen` de-u10-l06; `einladen`, `besuchen`, `treffen` de-u10-l07; `scheinen`, `regnen`, `schneien` unit 11; `aufstehen`, `schlafen` de-u12-l01; `duschen`, `frühstücken`, `anfangen`, `einkaufen`, `fernsehen`, `bleiben` unit 12; `brauchen`, `kaufen` de-u13-l01; `tragen` de-u13-l07; `öffnen`, `schließen` de-u13-l10; `schmecken` de-u14-l03; `müssen` de-u14-l04; `dürfen` de-u14-l07; `holen`, `bringen` de-u14-l08; `antworten`, `fragen`, `wissen`, `sagen`, `helfen`, `zeigen`, `finden`, `glauben`, `denken`, `stimmen`, `sehen` unit 15; `gefallen`, `lieben`, `liegen`, `stehen` unit 16; `anrufen`, `telefonieren`, `schicken`, `bekommen`, `suchen`, `ausfüllen`, `verkaufen`, `geben` unit 17; `wehtun` de-u18-l03; `abfahren`, `ankommen`, `einsteigen`, `aussteigen`, `umsteigen`, `fliegen`, `reisen` unit 19.
- **Negation:** `nein` u01-l03; `nicht` after `ist` de-u02-l08; `nicht` at the end de-u03-l05; `kein`/`keine` de-u04-l07; `doch` de-u04-l08; `ohne` de-u05-l05; `keinen` de-u09-l03; `nie` de-u08-l08; `leider nicht` de-u10-l05; `nichts` de-u15-l08.
- **Questions:** rising voice (unit 1); `wie` u01-l04; `was` de-u02-l01; `wo` de-u02-l04; `woher` de-u03-l01; verb first de-u03-l07; `wer` and verb second de-u03-l08; `wie alt` de-u04-l04; `Wie viel kostet das?` de-u05-l03; `warum` de-u06-l05; `wohin` de-u07-l07; `wann` de-u08-l08; `welcher` de-u13-l08.
- **Articles and cases:** `das` (this) and `ein` de-u02-l01; `der`, `die` de-u02-l02; `eine` de-u02-l03; plural `die` de-u02-l07; `kein`, `keine` de-u04-l07; `einen` de-u05-l01; `zur` de-u07-l01; `ins` de-u07-l02; `am` de-u08-l03; `einen / keinen / den` de-u09-l03; `im` de-u11-l03; `dieser` de-u13-l08; `ihn / sie / es` for things de-u13-l09; `mir`, `dir` de-u14-l03, l07; `Ihnen` de-u15-l06; `dem / der` de-u16-l03 to l06; `bei` de-u16-l06; `von` de-u17-l02.
- **Possessives:** `mein/meine` de-u09-l01, `dein/deine` de-u09-l02, `sein/ihr` de-u09-l04, `unser/euer` de-u09-l05.
- **Perfekt:** `war` de-u20-l01, `hatte` de-u20-l02, with `haben` and `ge…t` de-u20-l03, `ge…en` de-u20-l04, separable verbs de-u20-l05, with `sein` de-u20-l06/l07, review de-u20-l08.


## 6. Decisions for the owner

What the French plan already settled holds here too (DECISIONS.md, 6 Dec 2026): the full length (every card word a chunk), extra verb forms under «یاد می‌دهد» with their own card and question, and the past tense last. Open for German:

- **D1. How Wanda's name is written.** The PRD (§8ج) and DECISIONS.md (5 Dec 2026) write her name «Vanda» and let the machine voice say it with «و». This plan, as asked in its brief, writes «Wanda» in every German line (German spelling, so the voice and any German reader say «وندا» by themselves); Persian text says «وندا». Options: (a) «Wanda» in German text; (b) «Vanda» in German text, with `characters.txt` telling the voice to say «Wanda». **Recommendation: (a)**: a learner sees the name the way Germans would write it, and the voice needs no trick. `characters.txt` has the voice cell «Wanda» either way, so (b) would only change the text.
- **D2. German culture words that are not A1.** The owner asked for real German culture (Bier, Weihnachtsmarkt, Kirche…). Of these only `Markt` and `Wurst` are A1; `Weihnachten`, `Bier`, `Wein` and `Kirche` are A2 words, and the 100% rule lets a lesson write only A1 words. So the Christmas market (de-u14-l05, l06) shows its culture in the Persian scene and the picture (lights, a stall, a Currywurst, gingerbread), while its German lines use `Wurst`, `Kuchen`, `Stück`, `Geld`. Options: (a) keep it so; (b) move `Weihnachten` (and perhaps `Kirche`) from A2 to A1 and give it a chunk in de-u14-l05. **Recommendation: (a)**: A1 already has 660 card words; Weihnachten arrives early in A2.
- **D3. `einen` before the accusative lesson.** Ordering politely is a day-one need, and German orders with the accusative («Ich möchte einen Tee»). The plan gives `einen` as one small word in the café (de-u05-l01, explained as «یک، برای اسم‌های der، وقتی چیزی را می‌خواهی یا داری») and teaches the whole `einen / keinen / den` table only in unit 9, after the nominative is solid; unit 1 orders with «Kaffee, bitte» without an article. Options: (a) as planned; (b) no accusative before unit 9 (Wanda orders only das and die things: «ein Wasser», «eine Cola»). **Recommendation: (a)**: it is how Germans speak, and one small word is easy to hold.
- **D4. New recurring people:** Frau Neumann (teacher), Paolo (Italian classmate), Mina and Amir (mother and brother), Chef, Lisa and Tim (bookshop), and the labels Bäckerin, Verkäufer, Ärztin, Arzthelferin, Passant, Passantin, each with a line in `characters.txt` and a look for the pictures. **Recommendation: yes**; `Wanda`, `Paolo`, `Italien`, `Kreuzberg`, `Neukölln` and `Potsdam` were added to `names.txt`, the other names were there.
- **D5. How a plural-only noun looks on the path.** A German card shows `die Eltern (Pl.)`: «Pl.» is a Latin abbreviation the learner was never taught. Options: (a) on the path show `die Eltern` and say «(جمع)» in Persian beside it; (b) keep «(Pl.)». **Recommendation: (a)** (a small change in `displayFor`, `src/engine/build.ts`); it concerns `Leute`, `Eltern`, `Geschwister`, `Großeltern` and `Ferien`.
