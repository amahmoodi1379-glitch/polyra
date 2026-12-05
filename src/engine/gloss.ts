/**
 * The meaning a touched word shows (PRD §5.9) is its meaning in that sentence, not the first meaning of its list
 * entry: «au» in «Montréal est au Canada. | مونترال در کاناداست.» is «در», not «به» (owner, 5 Dec 2026).
 *
 * A word of the lists has up to three Persian meanings («به، در»). The sentence's own Persian translation says
 * which one the sentence uses, so the meaning shown is the one the translation has; when it has none of them, or
 * the word has one meaning, the whole list is shown, never one meaning that may be the wrong one. A content file
 * may also name the meaning of a word in its sentence (`au{=در}`, content/README.md): that one always wins.
 */

import { displayWord, nounArticle, type Content, type WordC } from "./content";
import type { Lang } from "./text";
import { fold, splitPieces, type Piece } from "./tokens";

/** Persian folded for matching: Arabic letters as Persian ones, no short vowels, tatweel or hamza above. */
export function foldFa(text: string): string {
  return text
    .replace(/ي/gu, "ی")
    .replace(/ى/gu, "ی")
    .replace(/ك/gu, "ک")
    .replace(/ۀ/gu, "ه")
    .replace(/[ً-ٰٟـ]/gu, "")
    .replace(/[أإ]/gu, "ا");
}

/** Pieces of Persian text: words cut at spaces, punctuation and the half-space (می‌خورم: می، خورم). */
export function faPieces(text: string): string[] {
  return foldFa(text)
    .split(/[\s‌‍.,،؛;:!?؟«»"'()[\]{}…\-–—/]+/u)
    .filter((piece) => /\p{L}/u.test(piece));
}

/** What a meaning says without its note: «در (ترکیب à و le)» → «در»; «ـَم» → «م». */
const bareSense = (sense: string) => sense.replace(/\([^)]*\)/gu, " ").replace(/\s+/gu, " ").trim();

/** Endings a Persian word takes without a half-space: a plural, then a possessive or «است» (کتابم، کادوهایشان، کاناداست، بزرگتر). */
const ENDING = /^(?:ها|های|ان|گان)?(?:ی|یی|ای|م|ت|ش|ام|ات|اش|مان|تان|شان|یم|یت|یش|یمان|یتان|یشان|ید|ند|ست|اند|تر|ترین|ه)?$/u;

const sameWord = (piece: string, sense: string, last: boolean) => {
  if (piece === sense) return true;
  // Short words (به، در، از، با، او) only as they are: «بهتر» is not «به».
  if (!last || sense.length < 3 || !piece.startsWith(sense)) return false;
  return ENDING.test(piece.slice(sense.length));
};

/** Present stems of Persian verbs that are not the infinitive without «یدن» (خوردن: خور). */
const PRESENT: Record<string, string[]> = {
  آمدن: ["آ", "آی", "یا"],
  آوردن: ["آور", "یاور"],
  آموختن: ["آموز"],
  آراستن: ["آرا"],
  آزمودن: ["آزما"],
  آفریدن: ["آفرین"],
  افتادن: ["افت", "یفت"],
  افزودن: ["افزا"],
  انداختن: ["انداز", "ینداز"],
  ایستادن: ["ایست"],
  باختن: ["باز"],
  بردن: ["بر"],
  بستن: ["بند"],
  بودن: ["باش", "هست", "است"],
  بریدن: ["بر"],
  پختن: ["پز"],
  پرداختن: ["پرداز"],
  پیوستن: ["پیوند"],
  توانستن: ["توان"],
  جستن: ["جو"],
  چیدن: ["چین"],
  خاستن: ["خیز"],
  خریدن: ["خر"],
  خواستن: ["خواه"],
  خواندن: ["خوان"],
  خوردن: ["خور"],
  دادن: ["ده"],
  داشتن: ["دار"],
  دانستن: ["دان"],
  دوختن: ["دوز"],
  دویدن: ["دو"],
  دیدن: ["بین"],
  رفتن: ["رو"],
  ریختن: ["ریز"],
  زدن: ["زن"],
  زیستن: ["زی"],
  ساختن: ["ساز"],
  سوختن: ["سوز"],
  شدن: ["شو"],
  شستن: ["شوی", "شور"],
  شکستن: ["شکن"],
  شناختن: ["شناس"],
  شنیدن: ["شنو"],
  فرستادن: ["فرست"],
  فرمودن: ["فرما"],
  فروختن: ["فروش"],
  کاشتن: ["کار"],
  کردن: ["کن"],
  کشتن: ["کش"],
  گذاشتن: ["گذار"],
  گذشتن: ["گذر"],
  گرفتن: ["گیر"],
  گریختن: ["گریز"],
  گریستن: ["گری"],
  گشتن: ["گرد"],
  گفتن: ["گو", "گوی"],
  ماندن: ["مان"],
  مردن: ["میر"],
  نشستن: ["نشین"],
  نمودن: ["نما"],
  نهادن: ["نه"],
  نوشتن: ["نویس"],
  یافتن: ["یاب"],
};

const isInfinitive = (piece: string) => piece.length >= 3 && /(دن|تن)$/u.test(piece);

/** The stems a Persian verb shows in a sentence: the past stem (خورد) and the present stem (خور). */
function stems(infinitive: string): string[] {
  const past = infinitive.slice(0, -1);
  const present = PRESENT[infinitive] ?? (infinitive.endsWith("یدن") ? [infinitive.slice(0, -3)] : infinitive.endsWith("اندن") ? [infinitive.slice(0, -2)] : []);
  return [past, ...present].filter((stem) => stem.length >= 2);
}

/** Does this piece of the translation hold the verb (خوردم، می‌خورد: «خورد» after «می»، بخور، نمی‌خورند)? */
const holdsVerb = (piece: string, verbStems: string[]) => verbStems.some((stem) => [stem, `ب${stem}`, `ن${stem}`, `نمی${stem}`, `می${stem}`, `بی${stem}`].some((form) => piece.startsWith(form)));

/** How many times this meaning stands in the translation's pieces. */
function occurrences(sense: string, pieces: string[]): number {
  const words = faPieces(bareSense(sense));
  if (words.length === 0 || words.join("").length < 2) return 0;
  const verb = isInfinitive(words[words.length - 1]) ? words[words.length - 1] : null;
  // A compound verb is found by its other words (حرف زدن: «حرف»), a simple one by its stems.
  const rest = verb ? words.slice(0, -1) : words;
  if (rest.length === 0) {
    const verbStems = stems(verb!);
    return pieces.filter((piece) => holdsVerb(piece, verbStems)).length;
  }
  let count = 0;
  for (let i = 0; i + rest.length <= pieces.length; i++) {
    if (rest.every((word, k) => sameWord(pieces[i + k], word, k === rest.length - 1))) count++;
  }
  return count;
}

/** The pieces of a meaning, for «a meaning inside another»: کردن is inside درست کردن. */
const inside = (small: string, big: string) => {
  const a = faPieces(bareSense(small));
  const b = faPieces(bareSense(big));
  return a.length < b.length && a.every((word) => b.includes(word));
};

/** The meanings of a word that the translation has (the longest when one is inside another). */
function sensesFound(meanings: readonly string[], pieces: string[]): string[] {
  const hits = meanings.filter((sense) => occurrences(sense, pieces) > 0);
  return hits.filter((sense) => !hits.some((other) => other !== sense && inside(sense, other)));
}

/**
 * The meaning of a word with these meanings in a sentence with this translation: the meanings the translation
 * has, or the whole list when it has none.
 */
export function meaningInContext(meanings: readonly string[], translationFa: string | null | undefined): string | null {
  if (meanings.length === 0) return null;
  if (meanings.length === 1 || !translationFa) return meanings.join("، ");
  const kept = sensesFound(meanings, faPieces(translationFa));
  return (kept.length > 0 ? kept : meanings).join("، ");
}

/** A token as `sentenceMeanings` reads it: what its file stored and its word's meanings. */
export type MeaningToken = { stored: string | null; meanings: readonly string[] | undefined };

/**
 * Each token's meaning in its sentence: the one its content file named, else the one its sentence's translation
 * uses. The loader stores the first meaning of the word for a token whose file names none (`meaning_fa_ctx`), so a
 * stored meaning that is not the word's first one is one the file named. A meaning two words claim that the
 * translation has only once («Das ist das Buch.» | «این کتاب است.»: both «das» would be «این») tells neither apart:
 * those words show their whole list.
 */
export function sentenceMeanings(tokens: readonly MeaningToken[], translationFa: string | null | undefined): (string | null)[] {
  const pieces = translationFa ? faPieces(translationFa) : [];
  const claims = new Map<string, number[]>();
  const out = tokens.map(({ stored, meanings }, index) => {
    if (!meanings || meanings.length === 0) return stored;
    if (stored && stored !== meanings[0]) return stored;
    if (meanings.length === 1 || pieces.length === 0) return meanings.join("، ");
    const kept = sensesFound(meanings, pieces);
    if (kept.length === 1) claims.set(kept[0], [...(claims.get(kept[0]) ?? []), index]);
    return (kept.length > 0 ? kept : meanings).join("، ");
  });
  for (const [sense, at] of claims) {
    if (at.length <= occurrences(sense, pieces)) continue;
    for (const index of at) out[index] = tokens[index].meanings!.join("، ");
  }
  return out;
}

// ───────────────────────────── words inside other text ─────────────────────────────

/**
 * What a touched word shows outside a sentence of the content (a lesson's text, a table's forms, a word's note):
 * its meanings and, when the word is written in another form, its dictionary form (suis: être).
 */
export type GlossEntry = { meaning: string; lemma: string | null; wordId: number | null; name?: true };
/** Entries by folded surface (`fold`): one word (suis, l'), a phrase of the lists (il y a) or a whole form (ai mangé). */
export type Glossary = Record<string, GlossEntry>;

/** A word's dictionary form as a learner meets it (la maison, der Tisch), when the surface is not already that. */
export function lemmaLine(word: WordC, surface: string, lang: Lang): string | null {
  const shown = displayWord(word, lang);
  const written = fold(surface.replace(/\s*(?:\.{3}|…)\s*/gu, " "));
  // A noun shows its article even when written as it is (maison: la maison), so its gender is there too.
  if (fold(shown) === written || (fold(word.lemma) === written && !nounArticle(word, lang))) return null;
  return shown;
}

/** The pieces of a Latin text a glossary is looked up by: a French elided word keeps its apostrophe (l', qu'). */
export function glossPieces(text: string): Piece[] {
  return splitPieces(text)
    .filter((piece) => !/^\p{Nd}/u.test(piece.text))
    .map((piece) => (/['’]/u.test(text[piece.end] ?? "") && /\p{L}/u.test(text[piece.end + 1] ?? "") ? { ...piece, text: text.slice(piece.start, piece.end + 1), end: piece.end + 1 } : piece));
}

/** Most pieces a looked-up phrase may have (à tout à l'heure). */
const LONGEST = 5;

/**
 * The words and phrases of a text that `has` knows, longest first: only pieces side by side (a space, an apostrophe
 * or a hyphen between them) make a phrase, so «à» … «Paris» across Persian words do not. The server builds a
 * glossary with it and the screen finds the same words again.
 */
export function glossMatches(text: string, has: (key: string) => boolean): { start: number; end: number; key: string }[] {
  const pieces = glossPieces(text).filter((piece) => /\p{Script=Latin}/u.test(piece.text));
  const out: { start: number; end: number; key: string }[] = [];
  for (let i = 0; i < pieces.length; i++) {
    let last = i;
    while (last + 1 < pieces.length && last - i < LONGEST - 1 && /^[\s'’-]*$/u.test(text.slice(pieces[last].end, pieces[last + 1].start))) last++;
    for (let j = last; j >= i; j--) {
      const key = fold(text.slice(pieces[i].start, pieces[j].end));
      if (!has(key)) continue;
      out.push({ start: pieces[i].start, end: pieces[j].end, key });
      i = j;
      break;
    }
  }
  return out;
}

type Index = Map<string, { wordId: number | null; name: boolean }>;
const indexes = new WeakMap<Content, Index>();

/**
 * Every written form of the content's sentences, with the word it is most often read as (sentence_word), and every
 * lemma and plural of the lists: what a word written inside Persian text most likely is.
 */
function surfaceIndex(content: Content): Index {
  const kept = indexes.get(content);
  if (kept) return kept;
  const counts = new Map<string, Map<number, number>>();
  const names = new Set<string>();
  const add = (key: string, id: number, weight: number) => {
    const byWord = counts.get(key) ?? new Map<number, number>();
    byWord.set(id, (byWord.get(id) ?? 0) + weight);
    counts.set(key, byWord);
  };
  for (const sentence of content.sentences.values()) {
    for (const token of sentence.tokens) {
      if (token.spans.length !== 1) continue;
      const key = fold(token.surface);
      if (token.kind === "name") names.add(key);
      else if (token.kind === "word" && token.wordId !== null) add(key, token.wordId, 1);
    }
  }
  for (const word of content.words.values()) {
    add(fold(word.lemma), word.id, 0.5);
    if (word.plural) add(fold(word.plural), word.id, 0.5);
  }
  const index: Index = new Map();
  for (const [key, byWord] of counts) {
    let best: number | null = null;
    let most = 0;
    for (const [id, count] of byWord) if (count > most || (count === most && best !== null && id < best)) [best, most] = [id, count];
    index.set(key, { wordId: best, name: false });
  }
  for (const key of names) if (!index.has(key)) index.set(key, { wordId: null, name: true });
  indexes.set(content, index);
  return index;
}

const nameEntry = (): GlossEntry => ({ meaning: "", lemma: null, wordId: null, name: true });

export function entryOf(word: WordC, surface: string, lang: Lang): GlossEntry {
  return { meaning: word.meanings.join("، "), lemma: lemmaLine(word, surface, lang), wordId: word.id };
}

/**
 * The glossary of some texts: every French or German word in them that the content knows, and the phrases of the
 * lists written whole. `extra` names words for whole forms the index cannot know (a table's «ai mangé»).
 */
export function glossaryOf(content: Content, texts: (string | null | undefined)[], extra: Glossary = {}): Glossary {
  const index = surfaceIndex(content);
  const out: Glossary = {};
  for (const text of texts) {
    if (!text) continue;
    for (const { start, end, key } of glossMatches(text, (key) => key in extra || index.has(key))) {
      if (key in out) continue;
      const hit = index.get(key);
      const word = hit?.wordId != null ? content.words.get(hit.wordId) : undefined;
      if (extra[key]) out[key] = extra[key];
      else if (hit?.name) out[key] = nameEntry();
      else if (word) out[key] = entryOf(word, text.slice(start, end), content.language);
    }
  }
  return out;
}
