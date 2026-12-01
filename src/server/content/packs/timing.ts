/**
 * «Grammar before its lesson» (owner, 24 Nov 2026): a word's sentence should not lean on a grammar point
 * whose unit a learner meets only much later. The word lists only check words; this check looks for the
 * marks of a few grammar points (war/hatte, mir/dir, modal verbs, du pain, passé composé …) in each word
 * sentence, outside its gap, and names the sentences whose word comes before the unit that teaches it.
 *
 * When a unit comes is estimated from the engine's pace: grammar opens after `gate.grammar_words` card
 * words and then moves with vocabulary, so unit k of n at a level arrives about (k − 1) × (card words ÷ n)
 * words later. It is a warning for the writer, never an error: a chunk like «Wie geht es dir?» is fine early.
 *
 * The A2 points (weil, dass, the adjective endings, the Präteritum, the French object pronouns, imparfait,
 * futur simple …) are looked for only in the sentences of their own level's words: the A1 sentences were
 * written before these marks and a loaded sentence is not replaced from the files.
 */
import type { LanguageCode } from "../languages";
import type { PackWord } from "./words";

/** `stop`: a full stop, comma or other clause mark stands between this token and the one before it. */
export type TimingToken = { surface: string; code: string | null; inGap: boolean; stop?: boolean };

/** The timing tokens of an analysed line, with the clause marks between them. */
export const timingTokens = (text: string, tokens: { surface: string; code: string | null; start: number; end: number; inGap: number | null }[], withGaps: boolean): TimingToken[] =>
  tokens.map((token, index) => ({
    surface: token.surface,
    code: token.code,
    inGap: withGaps && token.inGap !== null,
    stop: index > 0 && /[.,;:!?…–—]/u.test(text.slice(tokens[index - 1].end, token.start)),
  }));
export type TimingLine = { file: string; line: number; target: PackWord; text: string; tokens: TimingToken[] };
export type TimingUnit = { unit_code: string; level: string; order: number };
export type TimingNote = { file: string; line: number; word: string; wordIndex: number; unit: string; arrives: number; text: string };

/** What the marks may look at besides the tokens: the verbs, each word's part of speech, a tense's forms. */
export type TimingContext = {
  verbs: Set<string>;
  pos: Map<string, string>;
  /** A tense's verb forms (the verb word only: «levais» of «me levais», «kaufte» of «kaufte ein»). */
  tenseForms: Map<string, Set<string>>;
};

/** A grammar point's marks: word codes (any form), surfaces, two surfaces side by side, a tense's forms, or a rule. */
type Marker = {
  unit: string;
  label: string;
  codes?: string[];
  forms?: string[];
  pairs?: [string[], string[]];
  /** French passé composé: a form of avoir or être, then (after ne/pas/déjà …) a participle-shaped verb. */
  perfect?: boolean;
  /** Any form of this tense (`conjugation.tenses`), less the forms in `except`. */
  tense?: string;
  except?: string[];
  /** A rule on the token at `index` and its neighbours. */
  match?: (tokens: TimingToken[], index: number, context: TimingContext) => boolean;
};

const lower = (token: TimingToken | undefined) => token?.surface.toLowerCase() ?? "";
const isVerb = (token: TimingToken | undefined, context: TimingContext) => !!token?.code && context.verbs.has(token.code);
const posOf = (token: TimingToken | undefined, context: TimingContext) => (token?.code ? context.pos.get(token.code) : undefined);
/** «ne» or «n'» among the few tokens before `index`. */
const negatedBefore = (tokens: TimingToken[], index: number) => tokens.slice(Math.max(0, index - 4), index).some((token) => /^(ne|n')$/u.test(lower(token)));

const DE_DEFINITE = ["der", "die", "das", "dem", "den", "des", "im", "am", "zum", "zur", "beim", "vom", "ins", "ans", "dieser", "diese", "dieses", "diesem", "diesen", "jeder", "jede", "jedes", "jedem", "jeden", "welcher", "welche", "welches", "welchem", "welchen"];
const DE_INDEFINITE = /^(ein|kein|mein|dein|sein|ihr|unser|euer|eur|Ihr)(e|er|es|em|en)?$/iu;
/** A German adjective with an ending right before a noun (ein kleines Kind, mit dem alten Auto). */
const attributive = (tokens: TimingToken[], index: number, context: TimingContext) =>
  posOf(tokens[index], context) === "adj" && /(e|en|er|es|em)$/u.test(lower(tokens[index])) && !tokens[index + 1]?.inGap && posOf(tokens[index + 1], context) === "noun";
/** The article before an attributive adjective (one more adjective may stand between). */
const articleBefore = (tokens: TimingToken[], index: number, context: TimingContext) => {
  let at = index - 1;
  if (posOf(tokens[at], context) === "adj") at--;
  return tokens[at];
};
const FR_SUBJECTS = new Set(["je", "j'", "tu", "il", "ils", "elle", "elles", "on", "nous", "vous"]);
const FR_ETRE_PRESENT = ["suis", "es", "est", "sommes", "êtes", "sont"];
/** The A2 polite forms (je voudrais, vous pourriez, ce serait …): the conditionnel's own unit is B1. */
const FR_POLITE_A2 = ["voudrais", "voudrait", "voudrions", "voudriez", "voudraient", "pourrais", "pourrait", "pourriez", "pourrions", "pourraient", "serait", "serais", "seraient", "faudrait", "aimerais", "aimerait", "aimeriez", "aimerions"];
const DE_MODAL_PAST = ["wollte", "wolltest", "wollten", "wolltet", "konnte", "konntest", "konnten", "konntet", "musste", "musstest", "mussten", "musstet", "durfte", "durftest", "durften", "durftet", "mochte", "mochtest", "mochten", "mochtet"];
const DE_POLITE = ["hätte", "hättest", "hätten", "hättet", "würde", "würdest", "würden", "würdet", "könnte", "könntest", "könnten", "könntet", "wäre", "wärst", "wären", "wärt"];

/** Greetings and wishes learned as chunks: Liebe Grüße, Gute Reise, Schönes Wochenende, Lieber Herr Wolf. */
const DE_CHUNK_NOUNS = ["grüße", "grüßen", "tag", "morgen", "abend", "nacht", "reise", "fahrt", "besserung", "wochenende", "weihnachten", "ostern", "glückwunsch", "appetit", "spaß", "glück", "frau", "herr", "herrn", "freunde", "kollegen", "kolleginnen"];
const DE_TIME_NOUNS = ["woche", "monat", "jahr", "mal", "tag", "wochenende", "sommer", "winter", "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"];
const DE_DATIVE_ARTICLES = ["dem", "einem", "meinem", "deinem", "seinem", "ihrem", "unserem", "einer", "meiner", "deiner", "seiner", "ihrer", "unserer"];

/** German B1 (DECISIONS.md, 1 Dec 2026). The linking words of the list (obwohl, nachdem, sowohl …) are cards, taught early. */
const DE_RELATIVE = ["der", "die", "das", "den", "dem", "denen"];
const DE_WERDEN = ["werde", "wirst", "wird", "werden", "werdet"];
const DE_WURDE = ["wurde", "wurdest", "wurden", "wurdet"];
const DE_PAST_AUX = ["hatte", "hattest", "hatten", "hattet", "war", "warst", "waren", "wart"];
/** An infinitive: a verb token written as its lemma (kommen, anrufen). */
const infinitive = (token: TimingToken | undefined, context: TimingContext) => !!token && isVerb(token, context) && lower(token) === token.code?.toLowerCase();
/** A participle: a verb token not written as its lemma, with a participle's ending (gemacht, verkauft, gegangen, repariert). */
const participle = (token: TimingToken | undefined, context: TimingContext) =>
  !!token && !token.inGap && isVerb(token, context) && !infinitive(token, context) && /(t|en)$/u.test(lower(token)) && !/ /u.test(token.surface);
/** A zu-infinitive: «zu» before an infinitive (zu kommen), or one word with zu inside (anzurufen). */
const zuInfinitive = (tokens: TimingToken[], index: number, context: TimingContext) =>
  (lower(tokens[index]) === "zu" && infinitive(tokens[index + 1], context) && !tokens[index + 1].inGap) ||
  (isVerb(tokens[index], context) && /.zu./u.test(lower(tokens[index])) && lower(tokens[index]).replace("zu", "") === tokens[index].code?.toLowerCase());
/** A later token in the sentence that matches. */
const later = (tokens: TimingToken[], index: number, test: (at: number) => boolean) => tokens.some((_, at) => at > index && test(at));
/** A later token of the same clause that matches: the search stops at a conjunction (und, weil, dass …) or a comma or full stop. */
const laterInClause = (tokens: TimingToken[], index: number, context: TimingContext, test: (at: number) => boolean) => {
  for (let at = index + 1; at < tokens.length; at++) {
    if (tokens[at].stop || posOf(tokens[at], context) === "conj" || /^(und|aber|oder|denn|sondern)$/u.test(lower(tokens[at]))) return false;
    if (test(at)) return true;
  }
  return false;
};
/** A relative pronoun: der/die/das … after a noun (or after a preposition after a noun) and not before a noun or adjective of its own. */
const relativeAfter = (tokens: TimingToken[], index: number, context: TimingContext, forms: string[]) => {
  // A capital opens a sentence (Den trinke ich gern): a demonstrative, as is «das ist» after a comma.
  if (!tokens[index] || !forms.includes(tokens[index].surface) || tokens[index].inGap) return false;
  if (tokens[index].surface === "das" && tokens[index + 1]?.code === "sein") return false;
  const next = posOf(tokens[index + 1], context);
  if (next === "noun" || next === "adj" || next === "num" || /^\p{Lu}/u.test(tokens[index + 1]?.surface ?? "")) return false;
  return posOf(tokens[index - 1], context) === "noun";
};

export const TIMING_MARKERS: Record<LanguageCode, Marker[]> = {
  de: [
    { unit: "de-a1-vokalwechsel", label: "isst، sprichst، fährt", forms: ["isst", "sprichst", "spricht", "liest", "fährst", "fährt", "siehst", "sieht", "nimmst", "nimmt", "gibst", "weißt", "weiß"] },
    { unit: "de-a1-war-hatte", label: "war، hatte", forms: ["war", "warst", "waren", "wart", "hatte", "hattest", "hatten", "hattet"] },
    { unit: "de-a1-akkusativ", label: "einen، keinen", forms: ["einen", "keinen", "meinen", "deinen", "seinen", "unseren"] },
    { unit: "de-a1-personalpronomen-akkusativ", label: "mich، dich، ihn", forms: ["mich", "dich", "ihn"] },
    { unit: "de-a1-dativ-praepositionen", label: "mit dem، zu meinem", pairs: [["mit", "zu", "bei", "von"], DE_DATIVE_ARTICLES] },
    { unit: "de-a1-dativ-pronomen", label: "mir، dir، Ihnen", forms: ["mir", "dir", "ihm", "ihnen"] },
    { unit: "de-a1-moechten", label: "möchte", forms: ["möchte", "möchtest", "möchten", "möchtet"] },
    { unit: "de-a1-koennen", label: "kann، kannst", forms: ["kann", "kannst", "können", "könnt"] },
    { unit: "de-a1-muessen-wollen", label: "muss، will", forms: ["muss", "musst", "müssen", "müsst", "will", "willst", "wollen", "wollt"] },
    { unit: "de-a1-duerfen", label: "darf", forms: ["darf", "darfst", "dürfen", "dürft"] },
    { unit: "de-a2-reflexive-verben", label: "sich", codes: ["sich"] },
    { unit: "de-a2-weil", label: "weil", codes: ["weil"] },
    { unit: "de-a2-dass", label: "dass", codes: ["dass"] },
    {
      unit: "de-a2-adjektiv-bestimmt",
      label: "der kleine Hund",
      match: (tokens, index, context) => attributive(tokens, index, context) && DE_DEFINITE.includes(lower(articleBefore(tokens, index, context))),
    },
    {
      unit: "de-a2-adjektiv-unbestimmt",
      label: "ein kleiner Hund",
      match: (tokens, index, context) => attributive(tokens, index, context) && DE_INDEFINITE.test(lower(articleBefore(tokens, index, context))),
    },
    { unit: "de-a2-praeteritum-modal", label: "wollte، konnte، musste", forms: DE_MODAL_PAST },
    { unit: "de-a2-wenn", label: "wenn", codes: ["wenn"] },
    { unit: "de-a2-komparativ", label: "besser، lieber", forms: ["besser", "lieber"] },
    { unit: "de-a2-superlativ", label: "am besten", match: (tokens, index) => lower(tokens[index]) === "am" && /sten$/u.test(lower(tokens[index + 1])) && !tokens[index + 1]?.inGap },
    { unit: "de-a2-denn-deshalb-trotzdem", label: "deshalb، trotzdem", codes: ["deshalb", "trotzdem"] },
    { unit: "de-a2-werden", label: "wird، werde", match: (tokens, index) => tokens[index].code === "werden" && !/^würd/u.test(lower(tokens[index])) },
    { unit: "de-a2-indirekte-fragen", label: "ob", codes: ["ob"] },
    {
      unit: "de-a2-praeteritum-regelmaessig",
      label: "machte، ging",
      tense: "Präteritum",
      except: ["war", "warst", "waren", "wart", "hatte", "hattest", "hatten", "hattet", ...DE_MODAL_PAST, "sollte", "solltest", "sollten", "solltet"],
    },
    { unit: "de-a2-wechselpraepositionen", label: "legen، stellen، hängen", codes: ["legen", "stellen", "setzen", "hängen"] },
    {
      unit: "de-a2-adjektiv-ohne-artikel",
      label: "frischer Kaffee",
      match: (tokens, index, context) => {
        if (!attributive(tokens, index, context)) return false;
        // viele Leute, wenig Zeit and nächste Woche, letztes Jahr are learned as words and chunks in A1.
        if (["viel", "wenig"].includes(tokens[index].code ?? "")) return false;
        if (["nächste", "letzte"].includes(tokens[index].code ?? "") && DE_TIME_NOUNS.includes(lower(tokens[index + 1]))) return false;
        // Lieber Opa, Liebe Kollegen: «lieb» without an article opens a letter or a greeting.
        if (tokens[index].code === "lieb" || DE_CHUNK_NOUNS.includes(lower(tokens[index + 1]))) return false;
        const before = articleBefore(tokens, index, context);
        return !DE_DEFINITE.includes(lower(before)) && !DE_INDEFINITE.test(lower(before));
      },
    },
    { unit: "de-a2-sollen", label: "soll، sollte", codes: ["sollen"] },
    // «Ich hätte gern …» is an A1 chunk (ordering, shopping); the other polite forms wait for their unit.
    {
      unit: "de-a2-hoeflich",
      label: "würde، könnten، hätten Sie",
      match: (tokens, index) => DE_POLITE.includes(lower(tokens[index])) && !(/^hätten?$/u.test(lower(tokens[index])) && tokens.slice(index + 1, index + 4).some((token) => /^gerne?$/u.test(lower(token)))),
    },
    { unit: "de-a2-sondern", label: "sondern", codes: ["sondern"] },
    // B1 (DECISIONS.md, 1 Dec 2026): the structures; the linking words are cards of the list.
    { unit: "de-b1-relativsatz", label: "der Mann, der …", match: (tokens, index, context) => relativeAfter(tokens, index, context, ["der", "die", "das", "den"]) },
    {
      unit: "de-b1-konjunktiv-ii",
      label: "wäre، hätte، käme",
      // The A2 polite forms (hätte gern, würde, könnten, wäre) have their own unit; these are the other verbs.
      tense: "Konjunktiv II",
      except: DE_POLITE,
    },
    { unit: "de-b1-zu-infinitiv", label: "zu kommen، anzurufen", match: (tokens, index, context) => zuInfinitive(tokens, index, context) },
    { unit: "de-b1-um-zu-damit", label: "um … zu", match: (tokens, index, context) => lower(tokens[index]) === "um" && later(tokens, index, (at) => zuInfinitive(tokens, at, context)) },
    { unit: "de-b1-relativsatz-dativ", label: "denen", forms: ["denen"] },
    {
      unit: "de-b1-irreale-bedingung",
      label: "wenn ich … hätte",
      match: (tokens, index) => lower(tokens[index]) === "wenn" && later(tokens, index, (at) => DE_POLITE.includes(lower(tokens[at])) && !tokens[at].inGap),
    },
    { unit: "de-b1-passiv-praesens", label: "wird gemacht", match: (tokens, index, context) => DE_WERDEN.includes(lower(tokens[index])) && laterInClause(tokens, index, context, (at) => participle(tokens[at], context)) },
    {
      unit: "de-b1-futur",
      label: "ich werde … kommen",
      // Not the werden of a passive with a modal (muss repariert werden).
      match: (tokens, index, context) =>
        DE_WERDEN.includes(lower(tokens[index])) && !participle(tokens[index - 1], context) && laterInClause(tokens, index, context, (at) => infinitive(tokens[at], context) && !tokens[at].inGap),
    },
    { unit: "de-b1-plusquamperfekt", label: "hatte gemacht، war gegangen", match: (tokens, index, context) => DE_PAST_AUX.includes(lower(tokens[index])) && laterInClause(tokens, index, context, (at) => participle(tokens[at], context)) },
    {
      unit: "de-b1-relativsatz-praeposition",
      label: "die Stadt, in der …",
      match: (tokens, index, context) => posOf(tokens[index], context) === "prep" && posOf(tokens[index - 1], context) === "noun" && relativeAfter([tokens[index - 1], ...tokens.slice(index + 1)], 1, context, DE_RELATIVE),
    },
    {
      unit: "de-b1-passiv-vergangenheit",
      label: "wurde gemacht، ist … worden",
      match: (tokens, index, context) => lower(tokens[index]) === "worden" || (DE_WURDE.includes(lower(tokens[index])) && laterInClause(tokens, index, context, (at) => participle(tokens[at], context))),
    },
    { unit: "de-b1-vermutung", label: "dürfte، müsste", forms: ["dürfte", "dürften", "müsste", "müsstest", "müssten", "müsstet"] },
    { unit: "de-b1-da-wo-woerter", label: "darauf، worüber", codes: ["darauf", "daran", "dafür", "davon", "dazu", "darüber", "damit", "daraus", "darin", "worauf", "woran", "wofür", "wovon", "worüber", "womit"] },
    { unit: "de-b1-genitiv", label: "des Mannes", forms: ["des"] },
    {
      unit: "de-b1-lassen",
      label: "reparieren lassen",
      match: (tokens, index, context) =>
        tokens[index].code === "lassen" && !/^lasst?$/u.test(lower(tokens[index])) && laterInClause(tokens, index, context, (at) => infinitive(tokens[at], context) && !tokens[at].inGap && tokens[at].code !== "lassen"),
    },
    { unit: "de-b1-relativsatz-wo-was", label: "alles, was", pairs: [["alles", "nichts", "etwas", "vieles", "einiges"], ["was"]] },
    { unit: "de-b1-passiv-modal", label: "muss repariert werden", match: (tokens, index, context) => lower(tokens[index]) === "werden" && participle(tokens[index - 1], context) },
    { unit: "de-b1-indem-ohne-statt", label: "ohne … zu", match: (tokens, index, context) => /^(ohne|statt|anstatt)$/u.test(lower(tokens[index])) && later(tokens, index, (at) => zuInfinitive(tokens, at, context)) },
    { unit: "de-b1-relativsatz-genitiv", label: "dessen، deren", codes: ["dessen", "deren"] },
    {
      unit: "de-b1-brauchen-scheinen",
      label: "braucht nicht zu kommen",
      match: (tokens, index, context) => /^(brauchen|scheinen)$/u.test(tokens[index].code ?? "") && later(tokens, index, (at) => zuInfinitive(tokens, at, context)),
    },
  ],
  fr: [
    { unit: "fr-a1-comparatif", label: "plus … que", pairs: [["plus", "moins", "aussi"], []] },
    { unit: "fr-a1-partitif", label: "du pain", codes: ["du"] },
    { unit: "fr-a1-vouloir-pouvoir-devoir", label: "veux، peux، dois", codes: ["vouloir", "pouvoir", "devoir"] },
    { unit: "fr-a1-venir", label: "viens، vient", codes: ["venir"] },
    { unit: "fr-a1-prendre", label: "prends، prend", codes: ["prendre"] },
    { unit: "fr-a1-faire", label: "fais، fait", codes: ["faire"] },
    { unit: "fr-a1-passe-compose-avoir", label: "j'ai mangé، il est arrivé", perfect: true },
    { unit: "fr-a2-pronoms-cod", label: "je le vois", codes: ["le-pron", "la-pron", "les-pron"] },
    { unit: "fr-a2-pronoms-coi", label: "je lui parle", match: (tokens, index, context) => (lower(tokens[index]) === "lui" || tokens[index].code === "leur") && isVerb(tokens[index + 1], context) },
    {
      unit: "fr-a2-y",
      label: "j'y vais",
      // Not «il y a» (and «il n'y a pas», «il y avait»): that is A1.
      match: (tokens, index) => tokens[index].code === "y" && !tokens.slice(Math.max(0, index - 2), index).some((token) => lower(token) === "il"),
    },
    { unit: "fr-a2-en", label: "j'en veux", codes: ["en-pron"] },
    { unit: "fr-a2-imparfait-formes", label: "j'étais، il faisait", tense: "imparfait" },
    { unit: "fr-a2-ne-plus-jamais", label: "ne … plus، ne … jamais", match: (tokens, index) => /^(plus|jamais)$/u.test(lower(tokens[index])) && negatedBefore(tokens, index) },
    {
      unit: "fr-a2-ne-rien-personne",
      label: "ne … rien، ne … personne",
      match: (tokens, index) => /^(rien|personne)$/u.test(lower(tokens[index])) && (negatedBefore(tokens, index) || /^(ne|n')$/u.test(lower(tokens[index + 1]))),
    },
    { unit: "fr-a2-passe-compose-pronominaux", label: "je me suis levé", pairs: [["me", "m'", "te", "t'", "se", "s'"], FR_ETRE_PRESENT] },
    { unit: "fr-a2-relatif-qui", label: "l'homme qui parle", match: (tokens, index, context) => lower(tokens[index]) === "qui" && ["noun", "pron"].includes(posOf(tokens[index - 1], context) ?? "") },
    { unit: "fr-a2-relatif-que", label: "le livre que je lis", match: (tokens, index, context) => /^(que|qu')$/u.test(lower(tokens[index])) && posOf(tokens[index - 1], context) === "noun" },
    { unit: "fr-a2-relatif-ou", label: "la ville où j'habite", match: (tokens, index, context) => lower(tokens[index]) === "où" && posOf(tokens[index - 1], context) === "noun" },
    { unit: "fr-a2-superlatif", label: "le plus grand", pairs: [["le", "la", "les"], ["plus", "moins"]] },
    { unit: "fr-a2-meilleur-mieux", label: "meilleur، mieux", codes: ["meilleur", "mieux"] },
    { unit: "fr-a2-futur-simple", label: "je ferai، il sera", tense: "futur simple" },
    { unit: "fr-a2-si-present", label: "si tu veux، s'il fait beau", match: (tokens, index) => (lower(tokens[index]) === "si" && FR_SUBJECTS.has(lower(tokens[index + 1]))) || (lower(tokens[index]) === "s'" && /^ils?$/u.test(lower(tokens[index + 1]))) },
    { unit: "fr-a2-indefinis", label: "plusieurs، quelque part", codes: ["plusieurs", "quelque part"] },
    { unit: "fr-a2-celui-celle", label: "celui، celle", codes: ["celui", "celle", "ceux", "celles"] },
    // «je voudrais» is a chunk from the first dialogues on; the other polite forms wait for their unit.
    { unit: "fr-a2-conditionnel-politesse", label: "pourriez-vous، ce serait", forms: ["pourrais", "pourrait", "pourriez", "pourrions", "pourraient", "serait", "serais", "seraient", "faudrait", "aimerais", "aimerait", "aimeriez", "aimerions"] },
    { unit: "fr-a2-cause-consequence", label: "car، donc", codes: ["car", "donc"] },
    {
      unit: "fr-a2-temps",
      label: "avant de، pendant que",
      match: (tokens, index) => (lower(tokens[index]) === "avant" && /^(de|d')$/u.test(lower(tokens[index + 1]))) || (lower(tokens[index]) === "pendant" && /^(que|qu')$/u.test(lower(tokens[index + 1]))),
    },
    // B1 (DECISIONS.md, 28 Nov 2026). Linking words (puisque, lorsque, malgré …) are words of the list, taught early.
    { unit: "fr-b1-plus-que-parfait", label: "j'avais mangé، il était parti", match: (tokens, index, context) => pluperfect(tokens, index, context) },
    { unit: "fr-b1-conditionnel", label: "je ferais، il viendrait", tense: "conditionnel présent", except: FR_POLITE_A2 },
    { unit: "fr-b1-ne-que", label: "ne … que", match: (tokens, index) => /^(que|qu')$/u.test(lower(tokens[index])) && onlyNegation(tokens, index) },
    { unit: "fr-b1-relatif-dont", label: "dont", codes: ["dont"] },
    {
      unit: "fr-b1-subjonctif",
      label: "qu'il soit، que je fasse",
      // Always after a que (il faut que, pour que …): «Sois sage», «Sachez que …» are imperatives.
      match: (tokens, index, context) =>
        isVerb(tokens[index], context) && !!context.tenseForms.get("subjonctif présent")?.has(lower(tokens[index]).split(" ")[0]) && tokens.slice(0, index).some((token) => /^(que|qu')$/u.test(lower(token))),
    },
    {
      unit: "fr-b1-ce-qui-ce-que",
      label: "ce qui، ce que",
      // Not «jusqu'à ce que» (its own unit) and not «est-ce que» (a chunk of A1).
      match: (tokens, index) => lower(tokens[index]) === "ce" && /^(qui|que|qu'|dont)$/u.test(lower(tokens[index + 1])) && !untilBefore(tokens, index),
    },
    { unit: "fr-b1-but", label: "pour que، afin que", codes: ["pour que", "afin que"] },
    {
      unit: "fr-b1-subjonctif-conjonctions",
      label: "avant que، sans que، jusqu'à ce que",
      codes: ["à condition que"],
      match: (tokens, index) =>
        (/^(avant|sans)$/u.test(lower(tokens[index])) && /^(que|qu')$/u.test(lower(tokens[index + 1]))) ||
        (lower(tokens[index]) === "ce" && untilBefore(tokens, index) && /^(que|qu')$/u.test(lower(tokens[index + 1]))),
    },
    { unit: "fr-b1-gerondif", label: "en marchant", match: (tokens, index, context) => lower(tokens[index]) === "en" && isVerb(tokens[index + 1], context) && /ant$/u.test(lower(tokens[index + 1])) },
    { unit: "fr-b1-infinitif-passe", label: "après avoir mangé", pairs: [["après"], ["avoir", "être"]] },
    { unit: "fr-b1-doubles-pronoms", label: "je te le donne، il le lui dit", match: (tokens, index) => doublePronoun(tokens, index) },
    { unit: "fr-b1-relatif-lequel", label: "lequel، auquel", codes: ["lequel", "laquelle", "lesquels", "lesquelles", "auquel", "duquel", "auxquels"] },
    { unit: "fr-b1-possessifs", label: "le mien، la tienne", codes: ["mien", "mienne", "tien", "sien", "sienne", "nôtre", "vôtre"] },
    { unit: "fr-b1-demonstratifs", label: "celui-ci، ceci", codes: ["celui-ci", "celui-là", "celle-ci", "celle-là", "ceci"] },
    { unit: "fr-b1-indefinis", label: "chacune، quelques-uns", codes: ["chacune", "quelques-uns"] },
    {
      unit: "fr-b1-faire-infinitif",
      label: "faire réparer",
      // faire + an infinitive (je fais réparer, se faire couper); «faire faire» counts once.
      match: (tokens, index, context) => tokens[index].code === "faire" && isVerb(tokens[index + 1], context) && lower(tokens[index + 1]) === tokens[index + 1].code,
    },
  ],
};

const FR_AUX_IMPARFAIT = new Set(["avais", "avait", "avions", "aviez", "avaient", "étais", "était", "étions", "étiez", "étaient"]);
/** French plus-que-parfait: an imparfait of avoir or être, then (after ne/pas/déjà …) a participle-shaped verb. */
function pluperfect(tokens: TimingToken[], index: number, context: TimingContext): boolean {
  if (!tokens[index].code || !FR_AUX.has(tokens[index].code!) || !FR_AUX_IMPARFAIT.has(lower(tokens[index]).replace(/^\p{L}'/u, ""))) return false;
  let at = index + 1;
  while (tokens[at] && FR_PERFECT_GAP.has(lower(tokens[at]))) at++;
  const next = tokens[at];
  return !!next && !next.inGap && !!next.code && context.verbs.has(next.code) && FR_PARTICIPLE.test(lower(next));
}
/** «jusqu'à» right before `index` (one token when the list's jusqu'à is read, else jusqu' + à): jusqu'à ce que, not «pense à ce que». */
const untilBefore = (tokens: TimingToken[], index: number) => lower(tokens[index - 1]) === "jusqu'à" || (lower(tokens[index - 1]) === "à" && lower(tokens[index - 2]) === "jusqu'");
/** «ne … que»: ne or n' a few tokens before, with no pas, plus, jamais, rien or personne between. */
function onlyNegation(tokens: TimingToken[], index: number): boolean {
  const before = tokens.slice(Math.max(0, index - 4), index).map(lower);
  const ne = Math.max(before.lastIndexOf("ne"), before.lastIndexOf("n'"));
  return ne >= 0 && !before.slice(ne + 1).some((surface) => /^(pas|plus|jamais|rien|personne|aucun|aucune|ni)$/u.test(surface));
}
/** Two object pronouns side by side: me/te/se/nous/vous + le/la/les (after a subject), le/la/les + lui/leur, m'/t'/lui/leur + en. */
function doublePronoun(tokens: TimingToken[], index: number): boolean {
  const here = lower(tokens[index]);
  const next = lower(tokens[index + 1]);
  if (!next || tokens[index + 1].inGap) return false;
  if (/^(le|la|les)$/u.test(here) && /^(lui|leur)$/u.test(next)) return true;
  if (/^(m'|t'|lui|leur)$/u.test(here) && next === "en") return true;
  // «nous les avons vus» is a subject and one pronoun: me, te and se are never subjects; nous and vous only after one.
  if (/^(me|te|se)$/u.test(here) && /^(le|la|les|l')$/u.test(next)) return true;
  return /^(nous|vous)$/u.test(here) && /^(le|la|les|l')$/u.test(next) && FR_SUBJECTS.has(lower(tokens[index - 1]));
}

const FR_PERFECT_GAP = new Set(["ne", "n'", "pas", "déjà", "jamais", "bien", "beaucoup", "encore", "tout", "rien", "plus"]);
const FR_PARTICIPLE = /(é|ée|és|ées|i|ie|is|it|u|ue|us|ert|erte|eint|ort|enu|enue|enus)$/u;
const FR_AUX = new Set(["avoir", "être"]);

/** The comparative needs «que» two or three words after plus, moins or aussi. */
function comparative(tokens: TimingToken[], index: number): boolean {
  const next = tokens.slice(index + 2, index + 4).map((token) => token.surface.toLowerCase());
  return next.some((surface) => surface === "que" || surface === "qu'");
}

/** Whether the sentence's tokens outside the gap carry this grammar point. */
export function carries(marker: Marker, tokens: TimingToken[], context: TimingContext): boolean {
  const { verbs } = context;
  return tokens.some((token, index) => {
    if (token.inGap) return false;
    const surface = token.surface.toLowerCase();
    if (marker.codes && token.code && marker.codes.includes(token.code)) return true;
    if (marker.forms?.includes(surface)) return true;
    if (marker.match) return marker.match(tokens, index, context);
    if (marker.tense) {
      // A separable verb's token is «kaufte ... ein»: its verb is the first piece.
      const verb = surface.split(" ")[0];
      return isVerb(token, context) && !!context.tenseForms.get(marker.tense)?.has(verb) && !marker.except?.includes(verb);
    }
    if (marker.pairs) {
      const [first, second] = marker.pairs;
      if (!first.includes(surface)) return false;
      if (second.length === 0) return comparative(tokens, index);
      const next = tokens[index + 1];
      return !!next && !next.inGap && second.includes(next.surface.toLowerCase());
    }
    if (marker.perfect && token.code && FR_AUX.has(token.code)) {
      let at = index + 1;
      while (tokens[at] && FR_PERFECT_GAP.has(tokens[at].surface.toLowerCase())) at++;
      const next = tokens[at];
      return !!next && !next.inGap && !!next.code && verbs.has(next.code) && FR_PARTICIPLE.test(next.surface.toLowerCase());
    }
    return false;
  });
}

/**
 * A tense's forms for the `tense` marks, from the pack's conjugation tables: only the verb word of each form
 * («levais» of «me levais», «habillais» of «m'habillais», «kaufte» of «kaufte ein»), and never a form that the
 * same verbs also have in another tense of the tables (so a present form is never taken for an imparfait).
 */
export function tenseForms(language: LanguageCode, tables: { tense: string; forms: Record<string, string> }[]): Map<string, Set<string>> {
  const verbWord = (form: string) => {
    const pieces = form.toLowerCase().split(" ");
    const word = language === "de" ? pieces[0] : pieces[pieces.length - 1];
    return word.replace(/^\p{L}'/u, "");
  };
  const byTense = new Map<string, Set<string>>();
  /** German participles of the compound tenses (habe verloren): «verloren» is not taken for a Präteritum. */
  const lastWords = new Map<string, Set<string>>();
  for (const table of tables) {
    const set = byTense.get(table.tense) ?? new Set<string>();
    const last = lastWords.get(table.tense) ?? new Set<string>();
    for (const form of Object.values(table.forms)) {
      set.add(verbWord(form));
      if (language === "de") last.add(form.toLowerCase().split(" ").pop()!);
    }
    byTense.set(table.tense, set);
    lastWords.set(table.tense, last);
  }
  const out = new Map<string, Set<string>>();
  for (const [tense, forms] of byTense) {
    const elsewhere = new Set([...byTense, ...lastWords].filter(([other]) => other !== tense).flatMap(([, set]) => [...set]));
    out.set(tense, new Set([...forms].filter((form) => !elsewhere.has(form))));
  }
  return out;
}

/**
 * The sentences that use a grammar point before its unit. `cardOrder` is every card word of the language in
 * teaching order (levels in order, then the list order); `gate` is `gate.grammar_words`. `words` (every word,
 * also those without a card) gives the parts of speech the rules read, `forms` the tenses' forms.
 */
export function grammarTiming(
  language: LanguageCode,
  lines: TimingLine[],
  units: TimingUnit[],
  cardOrder: PackWord[],
  gate: number,
  extra: { words?: PackWord[]; forms?: Map<string, Set<string>> } = {},
): TimingNote[] {
  const index = new Map(cardOrder.map((word, i) => [word, i + 1]));
  const all = extra.words ?? cardOrder;
  const verbs = new Set(all.filter((word) => word.word.pos === "verb").map((word) => word.word.code));
  const context: TimingContext = { verbs, pos: new Map(all.map((word) => [word.word.code, word.word.pos])), tenseForms: extra.forms ?? new Map() };
  const unitLevel = new Map(units.map((unit) => [unit.unit_code, unit.level]));
  const arrives = new Map<string, number>();
  let before = 0;
  for (const level of [...new Set(cardOrder.map((word) => word.level))]) {
    const cards = cardOrder.filter((word) => word.level === level).length;
    const levelUnits = units.filter((unit) => unit.level === level).sort((a, b) => a.order - b.order);
    const step = levelUnits.length ? cards / levelUnits.length : 0;
    for (const [k, unit] of levelUnits.entries()) arrives.set(unit.unit_code, before + Math.max(gate, Math.round(gate + k * step)));
    before += cards;
  }
  const notes: TimingNote[] = [];
  for (const line of lines) {
    const wordIndex = index.get(line.target);
    if (!wordIndex) continue;
    for (const marker of TIMING_MARKERS[language]) {
      const when = arrives.get(marker.unit);
      if (when === undefined || wordIndex >= when) continue;
      // A1 marks look at every sentence; a later level's marks only at that level's sentences (see the top).
      const level = unitLevel.get(marker.unit);
      if (level && level !== "A1" && level !== line.target.level) continue;
      if (carries(marker, line.tokens, context)) {
        notes.push({ file: line.file, line: line.line, word: line.target.word.code, wordIndex, unit: marker.unit, arrives: when, text: `«${marker.label}» before its unit ${marker.unit} (word ${wordIndex}, unit about word ${when}): ${line.text}` });
      }
    }
  }
  return notes;
}
