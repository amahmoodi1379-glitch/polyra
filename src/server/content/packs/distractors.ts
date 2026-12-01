import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as frenchVerbs from "french-verbs";
import type { VerbsInfo as FrenchVerbs } from "french-verbs-lefff";
import { fold, splitPieces } from "@/engine/tokens";
import { isCardRegister } from "@/engine/content";
import { levelRank } from "../languages";
import { germanVerb } from "../german-verbs";
import { closedForms } from "./closed";
import { bareLemma, germanAdjectiveForms, type Morph } from "./morph";
import type { PackWord } from "./words";

/**
 * The three wrong options of a word's gap (W3b, PRD §5.5), when the author gives none:
 * - a verb in a conjugated form: other forms of the same verb (the P-S rule), with its infinitive as hint;
 * - a verb phrase in a conjugated form: the phrase with other forms of its verb, with the phrase as hint;
 * - any other word: other words of the same part of speech and topic, in the same form (same gender and
 *   number for a noun, the same ending for an adjective), so only the meaning tells them apart. Words the
 *   learner met before come first. Never a word of the same concept (a second right answer), never a
 *   homophone, never a word already in the sentence, never one that the article before the gap rules out.
 */

let lefff: FrenchVerbs | null = null;
const frenchData = (root: string) => (lefff ??= JSON.parse(readFileSync(join(root, "node_modules", "french-verbs-lefff", "dist", "conjugations.json"), "utf8")) as FrenchVerbs);

const FRENCH_TENSES: frenchVerbs.Tense[] = ["PRESENT", "IMPARFAIT", "FUTUR", "CONDITIONNEL_PRESENT", "SUBJONCTIF_PRESENT", "PASSE_SIMPLE"];

/** Conjugated forms of a verb, grouped: each group is one tense's six persons (or the participles). */
export function verbFormGroups(language: string, lemma: string, root = process.cwd()): { name: string; forms: string[] }[] {
  const verb = bareLemma(lemma);
  const groups: { name: string; forms: string[] }[] = [];
  if (language === "fr") {
    const data = frenchData(root);
    if (!(verb in data)) return [];
    const get = (tense: frenchVerbs.Tense, person: number, options: frenchVerbs.ComposedTenseOptions = {}) => {
      try {
        return frenchVerbs.getConjugation(data, verb, tense, person, options, false, undefined, undefined, "Act");
      } catch {
        return "";
      }
    };
    for (const tense of FRENCH_TENSES) groups.push({ name: tense, forms: [0, 1, 2, 3, 4, 5].map((person) => get(tense, person)) });
    const participles = (["M", "F"] as const).flatMap((agreeGender) => (["S", "P"] as const).map((agreeNumber) => get("PARTICIPE_PASSE", 0, { agreeGender, agreeNumber })));
    groups.push({ name: "PARTICIPE", forms: participles });
    groups.push({ name: "INFINITIF", forms: [verb] });
  } else {
    const info = germanVerb(verb, { root, weak: true })?.entry;
    if (!info) return [];
    const cell = (value: unknown) => (Array.isArray(value) ? String(value[0]) : String(value ?? ""));
    for (const tense of ["PRÄ", "PRT", "KJ2", "KJ1"]) {
      const table = info[tense] as { S: Record<string, unknown>; P: Record<string, unknown> } | undefined;
      if (table) groups.push({ name: tense, forms: ["S", "P"].flatMap((number) => ["1", "2", "3"].map((person) => cell((table as Record<string, Record<string, unknown>>)[number][person]))) });
    }
    groups.push({ name: "PA2", forms: (info.PA2 as string[] | undefined) ?? [] });
    groups.push({ name: "INF", forms: [verb] });
  }
  return groups.map((group) => ({ ...group, forms: group.forms.filter(Boolean) }));
}

/**
 * A verb's imperative forms, folded: French tu, nous and vous (supprime, supprimons, supprimez); German du
 * with and without its e and ihr (mache, mach, macht). The Sie form is the infinitive with «Sie» after it.
 */
export function imperativeForms(language: string, lemma: string, root = process.cwd()): Set<string> {
  const verb = bareLemma(lemma);
  const out = new Set<string>();
  if (language === "fr") {
    const data = frenchData(root);
    if (!(verb in data)) return out;
    for (const person of [1, 3, 4]) {
      try {
        out.add(fold(frenchVerbs.getConjugation(data, verb, "IMPERATIF_PRESENT", person, {}, false, undefined, undefined, "Act")));
      } catch {
        // A verb without this person (falloir, pleuvoir).
      }
    }
    return out;
  }
  const info = germanVerb(verb, { root, weak: true })?.entry;
  if (!info) return out;
  const cell = (value: unknown) => (Array.isArray(value) ? String(value[0]) : typeof value === "string" ? value : "");
  const imperative = info.IMP as { S?: unknown; P?: unknown } | undefined;
  const present = verbFormGroups(language, lemma, root).find((group) => group.name === "PRÄ")?.forms ?? [];
  const singular = cell(imperative?.S) || present[0] || "";
  const plural = cell(imperative?.P) || present[4] || "";
  for (const form of [singular, singular.endsWith("e") && singular.length > 2 ? singular.slice(0, -1) : "", plural]) if (form) out.add(fold(form));
  return out;
}

/**
 * Wrong options for a verb in the imperative (DECISIONS.md, 29 Nov 2026). The imperative's other persons are
 * no wrong options when the sentence does not show who is told (Supprime ce message, Mach das Fenster zu: the
 * vous or ihr form is right too), so they are forms an imperative never takes: the present's tu or du form
 * (or its il or er form when that one is an imperative too), then the il or er form of the imparfait and the
 * futur, or of the Präteritum and its du form: Supprimes, Supprimait, Supprimera; Machst, Machte, Machtest.
 */
export function imperativeDistractors(language: string, lemma: string, surface: string, root = process.cwd()): string[] {
  const groups = verbFormGroups(language, lemma, root);
  const forms = (...names: string[]) => groups.find((group) => names.includes(group.name))?.forms ?? [];
  const imperatives = imperativeForms(language, lemma, root);
  const right = fold(surface);
  const fits = (form: string | undefined): form is string => !!form && fold(form) !== right && !imperatives.has(fold(form));
  const present = forms("PRESENT", "PRÄ");
  const out: string[] = [];
  const own = [present[1], present[2]].find(fits);
  if (own) out.push(own);
  const later =
    language === "fr"
      ? [forms("IMPARFAIT")[2], forms("FUTUR")[2], forms("CONDITIONNEL_PRESENT")[2], forms("IMPARFAIT")[1]]
      : [forms("PRT")[2], forms("PRT")[1], forms("PRT")[3], forms("PRT")[4]];
  for (const form of later) if (fits(form) && !out.some((item) => fold(item) === fold(form))) out.push(form);
  return out.slice(0, 3);
}

const SUBJECTS: Record<string, RegExp> = {
  fr: /^(-?)(je|j'|tu|il|elle|on|nous|vous|ils|elles|t-il|t-elle|t-on)$/u,
  de: /^(ich|du|er|sie|es|wir|ihr|man)$/u,
};

/**
 * Does the gap hold a verb in the imperative? Its form is an imperative one, it opens the sentence (or comes
 * after «bitte», or after the «ne» of a negative imperative), no subject follows it and its sentence is no
 * question: «[Macht] das Spaß?» and «[Macht] ihr mit?» are not imperatives, «[Macht] das Fenster zu!» is.
 */
export function isImperativeGap(language: string, lemma: string, surface: string, context: Pick<GapContext, "after" | "first" | "lead" | "rest">): boolean {
  if (!imperativeForms(language, lemma).has(fold(surface))) return false;
  // What stands between the start of the gap's sentence and the gap: nothing, «Ne» / «N'», or «Bitte».
  const opening = fold((context.lead ?? "").split(/[.!?…:–—]/u).pop() ?? "").trim();
  const opens = context.first || (language === "fr" ? /^(ne|n')$/u : /^bitte,?$/u).test(opening);
  if (!opens) return false;
  const after = context.after ? fold(context.after) : null;
  if (after && SUBJECTS[language]?.test(after)) return false;
  // The punctuation that ends the gap's sentence: a question is no imperative.
  const end = /[.!?…]/u.exec(context.rest ?? "")?.[0];
  return end !== "?";
}

const PARTICIPLES = ["PARTICIPE", "PA2"];
const NOT_FINITE = [...PARTICIPLES, "INFINITIF", "INF"];
const AUXILIARIES: Record<string, string[]> = { fr: ["avoir", "être"], de: ["haben", "sein", "werden"] };

/** Is this word a form of an auxiliary (ai, est, habe, bin)? Then a participle may follow. */
export const isAuxiliary = (morph: Morph, surface: string) => morph.candidates(surface).some((candidate) => (AUXILIARIES[morph.language] ?? []).includes(candidate.word.word.lemma));

/**
 * Other forms of the same verb that are wrong where this form stands. A form that is both finite and a
 * participle («fait», «gemacht» is not) is read as a participle only after an auxiliary.
 */
export function verbDistractors(language: string, lemma: string, surface: string, root = process.cwd(), afterAuxiliary?: boolean): string[] {
  const groups = verbFormGroups(language, lemma, root);
  const right = fold(surface);
  const holding = groups.filter((group) => group.forms.some((form) => fold(form) === right));
  if (holding.length === 0) return [];
  const out: string[] = [];
  const push = (form: string | undefined) => {
    if (form && fold(form) !== right && !out.some((item) => fold(item) === fold(form))) out.push(form);
  };
  const finite = holding.some((group) => !NOT_FINITE.includes(group.name));
  const participle = holding.some((group) => PARTICIPLES.includes(group.name)) && (afterAuxiliary ?? !finite);
  if (participle) {
    // After an auxiliary: the infinitive and finite forms are wrong, other agreements may not be.
    const present = groups.find((group) => group.name === "PRESENT" || group.name === "PRÄ")?.forms ?? [];
    const past = groups.find((group) => group.name === "IMPARFAIT" || group.name === "PRT")?.forms ?? [];
    push(groups.find((group) => group.name === "INFINITIF" || group.name === "INF")?.forms[0]);
    push(present[2]);
    // German Präteritum forms of strong verbs can be old ones (buk); another person of the present comes first.
    if (language === "de") push(present[1]);
    push(past[2]);
    push(present[5]);
    return out.slice(0, 3);
  }
  // Other persons of the same tense first, then other persons of another tense: the same person in another
  // tense is often right too (Ich überwies die Miete), and so is any form it shares (er überwies, ich überwies).
  const main = holding.find((group) => !NOT_FINITE.includes(group.name)) ?? holding[0];
  const persons = main.forms.map((form, index) => (fold(form) === right ? index : -1)).filter((index) => index >= 0);
  for (const form of main.forms) push(form);
  for (const group of groups) {
    if (group === main || group.forms.length !== 6) continue;
    const same = new Set(persons.map((index) => fold(group.forms[index])));
    for (const [index, form] of group.forms.entries()) if (!persons.includes(index) && !same.has(fold(form))) push(form);
  }
  return out.slice(0, 3);
}

/**
 * A verb phrase in a conjugated form (suis d'accord, habe Hunger): the same phrase with other forms of
 * its verb (es d'accord, est d'accord, sommes d'accord), so only the person tells them apart.
 */
export function phraseDistractors(morph: Morph, words: PackWord[], target: PackWord, surface: string, afterAuxiliary = false): string[] {
  const verbs = (target.word.parts ?? []).map((code) => codesOf(words).get(code)).filter((item): item is PackWord => item?.word.pos === "verb");
  for (const piece of splitPieces(surface)) {
    const verb = verbs.find((item) => morph.candidates(piece.text).some((candidate) => candidate.word === item));
    if (!verb) continue;
    const capital = piece.start === 0 && /^\p{Lu}/u.test(surface);
    return verbDistractors(morph.language, verb.word.lemma, piece.text, undefined, piece.start === 0 ? afterAuxiliary : isAuxiliary(morph, surface.slice(0, piece.start).trim().split(/\s+/).pop() ?? "")).map((form) => {
      const written = capital ? form.charAt(0).toUpperCase() + form.slice(1) : form;
      return `${surface.slice(0, piece.start)}${written}${surface.slice(piece.end)}`;
    });
  }
  return [];
}

/** Pieces of a Persian meaning, without the notes in brackets: «خواستن (مؤدبانه)، میل داشتن» → خواستن, میل داشتن. */
const meaningPieces = (meaning: string) =>
  meaning
    .replace(/\([^)]*\)/gu, " ")
    .split(/[،,;؛]/u)
    .map((piece) => piece.replace(/[\s\u200c]+/gu, " ").trim())
    .filter(Boolean);

/**
 * Two meanings that are near enough for both words to fit the gap: one piece the same as a piece of the
 * other, or a piece of two words or more inside it (دوست داشتن, خیلی دوست داشتن), or an infinitive and its
 * compound (خریدن, خرید کردن).
 */
export function nearMeaning(a: string, b: string) {
  // Containment needs two words at least: «چه» is inside «چه کسی» (que, qui), yet the two are not near.
  const inside = (x: string, y: string) => x === y || (y.includes(" ") && ` ${x} `.includes(` ${y} `));
  const stem = (x: string, y: string) => !x.includes(" ") && x.endsWith("ن") && y.split(" ")[0] === x.slice(0, -1);
  return meaningPieces(a).some((x) => meaningPieces(b).some((y) => inside(x, y) || inside(y, x) || stem(x, y) || stem(y, x)));
}

const byCode = new WeakMap<PackWord[], Map<string, PackWord>>();
/** The words of a list by code, made once per list. */
function codesOf(words: PackWord[]) {
  let map = byCode.get(words);
  if (!map) byCode.set(words, (map = new Map(words.map((item) => [item.word.code, item]))));
  return map;
}

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

const VOWEL_LETTER = /^[aeiouyàâäéèêëîïôöùûüœæh]/iu;
/** Words with an h aspiré take no elision and no liaison: le hasard, la haine, ne hurle pas, cette hauteur. */
const H_ASPIRE = /^(hasard|haut|hausse|hausser|haine|ha[iï]r|ha[iï]ss|hai[ts]|haricot|hall|hamburger|handica|handball|hangar|harcel|harc[eè]le|hache|hamac|hanche|harpe|hareng|halte|haleter|h[aâ]te|h[aâ]ter|hérisson|héros|hibou|hiérarchie|hippie|hockey|hors|homard|honte|hongr|hoquet|housse|hublot|hutte|huer|huée|huit|hurl|hollande)/iu;
const VOWEL = { test: (form: string) => VOWEL_LETTER.test(form) && !H_ASPIRE.test(form) };

/**
 * Whether a French option can follow the word before the gap, so the form alone does not rule it out: after
 * l', d', qu' only a vowel or h; after le, de, que, je only a consonant; ma, ta, sa only before a consonant;
 * cet, nouvel, bel, vieil only before a vowel, and mon, ton, son before a feminine noun (mon amie) too.
 * `before` is folded (lower case); `word` is the gap's word.
 */
export function fitsAfter(language: string, before: string | null, form: string, word: { pos: string; gender?: string | null }) {
  if (language !== "fr" || !before) return true;
  if (/'$/.test(before)) return VOWEL.test(form);
  if (/^(le|la|de|ce|je|me|te|se|ne|que|si|ma|ta|sa)$/.test(before)) return !VOWEL.test(form);
  if (/^(cet|nouvel|bel|vieil)$/.test(before)) return VOWEL.test(form);
  if (/^(mon|ton|son)$/.test(before) && word.pos === "noun" && word.gender === "f") return VOWEL.test(form);
  return true;
}
const capital = (form: string) => form.charAt(0).toUpperCase() + form.slice(1);

/** The gap's surroundings that limit which forms fit. */
export type GapContext = {
  sentence: string;
  /** Words of the sentence (they are never wrong options). */
  used: Set<PackWord>;
  /** The tokens right before and after the gap. */
  before: string | null;
  after?: string | null;
  /** The text before and after the gap: what opens its sentence, and the mark that ends it («?», «!»). */
  lead?: string;
  rest?: string;
  /** Is the gap the first word of the sentence (a capital)? */
  first: boolean;
  /** The order a learner meets words in: candidates met before the target come first. */
  knownBefore: (word: PackWord) => boolean;
  level: string;
};

/** The form of another word that matches the target's form in the gap, or null when it cannot be made. */
function matchingForm(morph: Morph, language: string, target: PackWord, surface: string, other: PackWord): string | null {
  const word = target.word;
  const lemma = word.lemma;
  // A French adjective takes the gap's gender and number, read from Lexique: «jaune» has no gender
  // (any «s» adjective fits), «vert» is masculine (a masculine or genderless form fits).
  if (word.pos === "adj" && language === "fr") {
    const reading = morph.frenchReadings(surface).find((item) => fold(item.lemma) === fold(lemma) && item.tag === "ADJ");
    return reading ? morph.frenchForm(other.word.lemma, "ADJ", reading.gn) : fold(surface) === fold(lemma) ? other.word.lemma : null;
  }
  if (fold(surface) === fold(lemma)) return other.word.lemma;
  if (word.pos === "noun") {
    const plural = (item: PackWord) => item.word.plural ?? (language === "fr" ? morph.frenchForm(item.word.lemma, "NOM", `${item.word.gender === "mf" ? "m" : item.word.gender}p`) : null);
    const mine = plural(target);
    if (mine && fold(surface) === fold(mine)) return other.word.number === "sg_only" || other.word.number === "pl_only" ? null : plural(other);
    // German dative plural: Kindern.
    if (language === "de" && word.plural && fold(surface) === fold(`${word.plural}n`)) {
      const form = plural(other);
      return form && !/[ns]$/.test(form) ? `${form}n` : form;
    }
    return null;
  }
  if (word.pos === "adj") {
    const mine = germanAdjectiveForms(lemma).find((item) => fold(item.form) === fold(surface));
    if (!mine) return null;
    return germanAdjectiveForms(other.word.lemma).find((item) => item.ending === mine.ending && item.degree === mine.degree)?.form ?? null;
  }
  return null;
}

/**
 * Words of faith are never another word's wrong option (DECISIONS.md 29 Nov 2026): «une religion très drôle»
 * or «Mein Gott ist teuer» can read as mockery. Places of worship stay, as any other building, and so do
 * soul and paradise (âme, Seele, paradis), which everyday speech uses without faith.
 */
const NEVER_OPTION: Record<string, Set<string>> = {
  fr: new Set(["dieu", "religion", "religieux", "prière", "prier", "foi", "prêtre", "enfer", "diable", "ange", "péché", "saint", "messe", "bible"]),
  de: new Set(["gott", "gott sei dank", "religion", "religiös", "gebet", "beten", "glaube", "pfarrer", "priester", "hölle", "teufel", "engel", "sünde", "bibel", "heilig"]),
};
export const neverOption = (language: string, lemma: string) => NEVER_OPTION[language]?.has(fold(bareLemma(lemma))) ?? false;

/**
 * Three wrong options for the gap holding `surface` (a form of `target`), or an explanation of why
 * the author must write them.
 */
export function autoDistractors(morph: Morph, words: PackWord[], target: PackWord, surface: string, context: GapContext): { options: string[]; hint: string | null } | { error: string } {
  const language = morph.language;
  const word = target.word;
  // German wir/sie/Sie forms are the infinitive: next to such a pronoun the gap is finite (Wir [haben] …, Was [möchten] Sie …).
  const finiteInfinitive = language === "de" && [context.before, context.after].some((token) => token !== null && token !== undefined && /^(wir|sie)$/u.test(fold(token)));
  if (word.pos === "verb" && fold(surface) !== fold(word.lemma) && isImperativeGap(language, word.lemma, surface, context)) {
    const options = imperativeDistractors(language, word.lemma, surface);
    if (options.length < 3) return { error: `cannot make three wrong forms of the imperative «${surface}»: write d: a, b, c` };
    return { options: context.first ? options.map(capital) : options, hint: `(${bareLemma(word.lemma)})` };
  }
  if (word.pos === "verb" && (fold(surface) !== fold(word.lemma) || finiteInfinitive)) {
    const options = verbDistractors(language, word.lemma, surface, undefined, context.before ? isAuxiliary(morph, context.before) : false);
    if (options.length < 3) return { error: `cannot make three other forms of «${word.lemma}» for «${surface}»: write d: a, b, c` };
    return { options: context.first ? options.map(capital) : options, hint: `(${bareLemma(word.lemma)})` };
  }
  if (word.pos === "phrase" && fold(surface) !== fold(word.lemma)) {
    const options = phraseDistractors(morph, words, target, surface, context.before ? isAuxiliary(morph, context.before) : false);
    if (options.length < 3) return { error: `cannot make three other forms of «${word.lemma}» for «${surface}»: write d: a, b, c` };
    return { options, hint: `(${word.lemma})` };
  }
  // A function word with forms (quel, quelle, quels, quelles; tout, toute, tous, toutes): its other forms.
  if (word.pos === "det" || word.pos === "pron") {
    const others = closedForms(language, word.lemma).filter((form) => fold(form) !== fold(surface));
    if (others.length >= 3) return { options: others.slice(0, 3).map((form) => (context.first ? capital(form) : form)), hint: null };
  }
  const homophones = new Set([...word.homophones.map(fold), fold(word.lemma)]);
  const right = fold(surface);
  // A phrase with a verb (faire les courses) and one without (merci beaucoup) are never each other's options.
  const codes = codesOf(words);
  const verbPhrase = (item: PackWord) => (item.word.parts ?? []).some((code) => codes.get(code)?.word.pos === "verb");
  const targetVerbPhrase = word.pos === "phrase" && verbPhrase(target);
  const before = context.before ? fold(context.before) : null;
  const pool: { item: PackWord; form: string; tier: number; key: number }[] = [];
  for (const item of words) {
    const other = item.word;
    if (item === target || other.pos !== word.pos || other.no_card || !isCardRegister(other.register)) continue;
    if (levelRank(item.level) > levelRank(context.level) || context.used.has(item) || neverOption(language, other.lemma)) continue;
    if (other.concept_fa === word.concept_fa || fold(other.lemma) === fold(word.lemma) || homophones.has(fold(other.lemma)) || other.homophones.map(fold).includes(fold(word.lemma))) continue;
    if (nearMeaning(other.meaning_fa, word.meaning_fa)) continue;
    if (word.pos === "noun" && other.gender !== word.gender) continue;
    if (word.pos === "phrase" && (other.pos !== "phrase" || verbPhrase(item) !== targetVerbPhrase)) continue;
    let form = matchingForm(morph, language, target, surface, item);
    if (!form || fold(form) === right) continue;
    if (!fitsAfter(language, before, form, word)) continue;
    if (context.first) form = capital(form);
    const sameTopic = item.topic === target.topic;
    const known = context.knownBefore(item);
    const tier = sameTopic && known ? 0 : sameTopic ? 1 : known ? 2 : 3;
    pool.push({ item, form, tier, key: hash(`${context.sentence}|${other.code}`) });
  }
  pool.sort((a, b) => a.tier - b.tier || a.key - b.key);
  const options: string[] = [];
  for (const entry of pool) {
    if (options.some((option) => fold(option) === fold(entry.form))) continue;
    options.push(entry.form);
    if (options.length === 3) break;
  }
  if (options.length < 3) return { error: `only ${options.length} wrong options of the same kind and form for «${surface}»: write d: a, b, c` };
  return { options, hint: null };
}
