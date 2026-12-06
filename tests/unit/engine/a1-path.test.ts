/**
 * The A1 path (PRD §8ج): who follows it, what a lesson brings into a session and in which order, that a path learner reads
 * only taught forms (the 100% rule, §8ج.1, §8ج.5), and that a lesson's end card finishes it.
 */
import { describe, expect, it } from "vitest";
import { displayFor } from "@/engine/build";
import type { Content, PathLessonC, SentenceC, WordC } from "@/engine/content";
import { formKey } from "@/engine/pathforms";
import { seeded } from "@/engine/random";
import { buildSession, type BuildOptions } from "@/engine/session/build";
import { pathInfo, pathReader } from "@/engine/session/lesson-path";
import { shownEx } from "@/engine/session/play";
import type { Card, SessionPlan } from "@/engine/session/types";
import { tehranDate } from "@/engine/time";
import { always, playSession } from "../../../fixtures/synthetic/drive";
import { freshLearner } from "../../../fixtures/synthetic/learner";
import { content as kitContent, sentence, settings, word } from "./kit";

const NOW = new Date("2026-12-05T08:00:00Z");
const TODAY = tehranDate(NOW);
const s = settings();
const opts = (over: Partial<BuildOptions> = {}): BuildOptions => ({ scope: "mixed", lengthMin: 15, noAudio: false, cap: null, seed: "a1-path", ...over });

// ── a two-lesson path, every sentence written only with forms its lesson or an earlier one teaches ──
const words: WordC[] = [
  word(1, "bonjour", "سلام", { pos: "interj" }),
  word(2, "merci", "ممنون", { pos: "interj" }),
  word(3, "café", "قهوه", { gender: "m" }),
  word(4, "s'il vous plaît", "لطفاً", { pos: "phrase" }),
  word(5, "taxi", "تاکسی", { gender: "m" }),
  word(6, "un", "یک", { pos: "det", noCard: true }),
  word(7, "voilà", "بفرما", { pos: "adv", noCard: true }),
  word(8, "au revoir", "خداحافظ", { pos: "phrase" }),
  word(9, "salut", "سلام (خودمانی)", { pos: "interj" }),
  word(10, "hôtel", "هتل", { gender: "m" }),
  // A word no lesson teaches: a path learner never meets it.
  word(11, "maison", "خانه", { gender: "f" }),
];
const at = (ids: number[]) => ids.map((id) => words.find((item) => item.id === id)!);
const S = (id: number, text: string, fa: string) => sentence(id, text, fa, words);
const sentences: SentenceC[] = [
  S(101, "Taxi !", "تاکسی!"),
  S(102, "Hôtel !", "هتل!"),
  S(103, "Bonjour !", "سلام!"),
  S(104, "Bonjour ! Un café, s'il vous plaît.", "سلام! یک قهوه، لطفاً."),
  S(105, "Voilà !", "بفرمایید!"),
  S(106, "Merci !", "ممنون!"),
  S(107, "Bonjour ! Un taxi, s'il vous plaît.", "سلام! یک تاکسی، لطفاً."),
  S(108, "Merci ! Un hôtel, s'il vous plaît.", "ممنون! یک هتل، لطفاً."),
  S(109, "Un café !", "یک قهوه!"),
  S(110, "Un", "یک"),
  S(111, "Un taxi, s'il vous plaît !", "یک تاکسی، لطفاً!"),
  S(112, "Voilà un café !", "این هم یک قهوه!"),
  S(113, "Un hôtel, s'il vous plaît.", "یک هتل، لطفاً."),
  S(114, "Voilà ! Merci !", "بفرمایید! ممنون!"),
  S(115, "Un café ? Merci !", "یک قهوه؟ ممنون!"),
  S(116, "Un taxi !", "یک تاکسی!"),
  // Lesson 2
  S(201, "Salut !", "سلام!"),
  S(202, "Au revoir !", "خداحافظ!"),
  S(203, "Salut ! Au revoir !", "سلام! خداحافظ!"),
  S(204, "Merci ! Au revoir !", "ممنون! خداحافظ!"),
  S(205, "Bonjour ! Au revoir !", "سلام! خداحافظ!"),
  S(206, "Un café, merci ! Au revoir !", "یک قهوه، ممنون! خداحافظ!"),
  // Never readable on the path: «maison» is taught by no lesson.
  S(301, "Une maison !", "یک خانه!"),
];
const unit = { no: 1, titleFa: "سلام، لیون!", canDoFa: "سلام کنی و قهوه بخواهی." };
const lessons: PathLessonC[] = [
  {
    id: 1,
    code: "fr-u01-l01",
    unit,
    no: 1,
    titleFa: "یک قهوه، لطفاً!",
    canDoFa: "یک قهوه سفارش بدهی.",
    known: [101, 102],
    scene: {
      fa: "سارا در کافه است.",
      image: null,
      lines: [
        { speaker: "Serveur", speakerFa: "گارسون", sentenceId: 103, wrong: [], whyFa: null },
        { speaker: "Sara", speakerFa: "سارا", sentenceId: 104, wrong: [107, 108], whyFa: "سارا قهوه می‌خواهد." },
        { speaker: "Serveur", speakerFa: "گارسون", sentenceId: 105, wrong: [], whyFa: null },
        { speaker: "Sara", speakerFa: "سارا", sentenceId: 106, wrong: [103, 116], whyFa: "وقت تشکر است." },
      ],
    },
    role: "Sara",
    chunks: [
      { wordId: 1, sayId: 103, useFa: "برای سلام کردن به هر کس.", tipFa: "n آخر شنیده نمی‌شود." },
      { wordId: 2, sayId: 106, useFa: null, tipFa: null },
      { wordId: 3, sayId: 109, useFa: null, tipFa: null },
      { wordId: 4, sayId: 104, useFa: null, tipFa: null },
    ],
    teaches: [
      { id: 110, exampleId: 109, noteFa: "un یعنی «یک». پیش از اسم می‌آید." },
      { id: 105, exampleId: 112, noteFa: "voilà یعنی «بفرما» یا «این هم»." },
    ],
    pattern: null,
    practice: [104, 111, 112, 113, 114, 115],
    forms: ["taxi", "hôtel", "bonjour", "merci", "café", "s'il vous plaît", "un", "voilà"].map(formKey),
  },
  {
    id: 2,
    code: "fr-u01-l02",
    unit,
    no: 2,
    titleFa: "خداحافظ!",
    canDoFa: "خداحافظی کنی.",
    known: [],
    scene: {
      fa: "سارا از کافه می‌رود.",
      image: null,
      lines: [
        { speaker: "Serveur", speakerFa: "گارسون", sentenceId: 106, wrong: [], whyFa: null },
        { speaker: "Sara", speakerFa: "سارا", sentenceId: 202, wrong: [116, 109], whyFa: "سارا می‌رود." },
      ],
    },
    role: "Sara",
    chunks: [
      { wordId: 9, sayId: 201, useFa: null, tipFa: null },
      { wordId: 8, sayId: 202, useFa: null, tipFa: null },
    ],
    teaches: [],
    pattern: { titleFa: "دو جور سلام", askFa: "فرقشان چیست؟", see: [103, 201], notesFa: ["bonjour برای همه است."], rows: [] },
    practice: [203, 204, 205, 206],
    forms: ["salut", "au revoir"].map(formKey),
  },
];
const withPath = (extra: Partial<Content> = {}): Content => ({ ...kitContent({ words, sentences }), path: lessons, ...extra });

const planOf = (content: Content, learner = freshLearner("fr")): SessionPlan => {
  const result = buildSession(content, learner, s, NOW, TODAY, opts());
  if (result.kind !== "plan") throw new Error(`no plan: ${result.kind}`);
  return result.plan;
};
const lessonCards = (plan: SessionPlan, lessonId: number) => plan.queue.filter((card) => card.path?.lessonId === lessonId || (card.t === "intro" && plan.path?.[lessonId]?.chunks.includes(Number(card.item.slice(2)))));
const textsOf = (plan: SessionPlan, card: Card): string[] => {
  const ex = shownEx(plan, card);
  if (!ex) return [];
  const options = ex.a.kind === "choice" ? ex.a.options.filter((option) => option.lang === "target").map((option) => option.text) : [];
  const pairs = ex.a.kind === "pairs" ? [...ex.a.left, ...ex.a.right].filter((option) => option.lang === "target").map((option) => option.text) : [];
  const tiles = ex.a.kind === "tiles" && ex.code !== "M6" ? ex.a.orders[0] : [];
  return [ex.q.sentence?.text, ...options, ...pairs, ...tiles].filter((text): text is string => !!text);
};

describe("the A1 path (PRD §8ج)", () => {
  it("who follows it: a learner from zero while lessons are left; not one placed above A1, nor without a path", () => {
    const content = withPath();
    expect(pathInfo(kitContent({ words, sentences }), freshLearner("fr"))).toBeNull();
    const info = pathInfo(content, freshLearner("fr"));
    expect(info?.left.map((lesson) => lesson.id)).toEqual([1, 2]);
    expect(pathInfo(content, freshLearner("fr", { vocabLevel: "A2", knownBelow: "A2" }))).toBeNull();
    // Every lesson done: an unfinished path keeps the learner on it (reviews only); a complete one hands over (§8ج.2).
    const done = { ...freshLearner("fr"), pathDone: [1, 2] };
    expect(pathInfo(content, done)?.left).toEqual([]);
    expect(pathInfo(withPath({ pathComplete: true }), done)).toBeNull();
  });

  it("a lesson's cards come in its order: known words, scene, each chunk, each small word and its question, practice, say, role play, end", () => {
    const plan = planOf(withPath());
    const cards = lessonCards(plan, 1);
    const parts = cards.map((card) => (card.t === "intro" ? `intro:${card.item}` : card.t === "pathq" ? "practice" : card.path!.part));
    expect(parts[0]).toBe("known");
    expect(parts[1]).toBe("scene");
    const intros = parts.filter((part) => part.startsWith("intro:"));
    expect(intros).toEqual(["intro:w:1", "intro:w:2", "intro:w:3", "intro:w:4"]);
    // Each small word is explained on its own card, and its question comes right after it (owner, 6 Dec 2026).
    const smalls = parts.flatMap((part, i) => (part === "small" ? [i] : []));
    expect(smalls).toHaveLength(2);
    expect(smalls[0]).toBeGreaterThan(parts.lastIndexOf("intro:w:4"));
    for (const at of smalls) expect(parts[at + 1]).toBe("practice");
    const checks = cards.filter((card) => card.t === "pathq" && card.ex?.code === "M10");
    expect(checks.length).toBeGreaterThanOrEqual(1);
    for (const card of checks) {
      const ex = card.ex!;
      expect(ex.a.kind).toBe("choice");
      expect(ex.q.sentence?.segments.some((segment) => segment.t === "blank")).toBe(true);
    }
    expect(parts.filter((part) => part === "practice").length).toBeGreaterThanOrEqual(4);
    expect(parts.at(-1)).toBe("end");
    expect(parts.indexOf("role")).toBeGreaterThan(parts.lastIndexOf("practice"));
    expect(plan.path?.[1]?.roleFa).toBe("سارا");
    expect(plan.path?.[1]?.unit).toMatchObject({ no: 1, lessons: 2 });
    // The chunk's word card carries its listening tip and plays the lesson's sentence.
    const bonjour = plan.words[1];
    expect(bonjour.tipFa).toBe("n آخر شنیده نمی‌شود.");
    expect(bonjour.useFa).toBe("برای سلام کردن به هر کس.");
    expect(bonjour.example?.id).toBe(103);
  });

  it("no type of lesson exercise twice in a row, and every sentence in them is one the learner can read after the lesson", () => {
    const content = withPath();
    const plan = planOf(content);
    const practice = plan.queue.filter((card) => card.t === "pathq" && card.path?.lessonId === 1);
    // The questions right after an explanation (M10) stand beside their card; the rest never repeats a type in a row.
    const codes = practice.map((card) => shownEx(plan, card)!.code).filter((code) => code !== "M10");
    codes.slice(1).forEach((code, i) => expect(code).not.toBe(codes[i]));
    const reader = pathReader(content, [lessons[0]]);
    for (const card of practice)
      for (const text of textsOf(plan, card)) {
        const found = [...content.sentences.values()].find((item) => item.text === text);
        if (found) expect(reader.readable(found), text).toBe(true);
      }
    expect(reader.readable(content.sentences.get(301)!)).toBe(false);
  });

  it("a session from zero teaches the lessons, the end card finishes each, and the next day brings the next one after reviews", () => {
    const content = withPath();
    const first = playSession(content, freshLearner("fr"), s, NOW, opts(), always(true), seeded("day0"));
    const ended = first.results.filter((result) => result.path).map((result) => result.path!.lessonId);
    expect(ended.length).toBeGreaterThan(0);
    expect(first.learner.pathDone).toEqual(ended);
    // Nothing of a word no lesson teaches.
    expect(first.learner.items.some((item) => item.itemType === "word" && item.itemId === 11)).toBe(false);
    if (ended.length < lessons.length) {
      const next = new Date(NOW.getTime() + 86_400_000);
      const second = playSession(content, first.learner, s, next, opts(), always(true), seeded("day1"));
      expect(second.learner.pathDone).toEqual([1, 2]);
    }
  });
});

describe("a noun with no plural on the A1 path (owner, 6 Dec 2026)", () => {
  it("is shown with le, la or l', never un or une", () => {
    const show = displayFor("fr", true);
    expect(show(word(901, "riz", "برنج", { gender: "m", number: "sg_only" }))).toBe("le riz");
    expect(show(word(902, "viande", "گوشت", { gender: "f", number: "sg_only" }))).toBe("la viande");
    expect(show(word(903, "argent", "پول", { gender: "m", number: "sg_only" }))).toBe("l'argent");
    expect(show(word(904, "café", "قهوه", { gender: "m" }))).toBe("un café");
  });
});

describe("a German plural-only noun on the A1 path", () => {
  it("is shown with die and no «(Pl.)»; off the path it keeps «(Pl.)»", () => {
    const eltern = word(905, "Eltern", "پدر و مادر", { gender: "die", number: "pl_only" });
    expect(displayFor("de", true)(eltern)).toBe("die Eltern");
    expect(displayFor("de", false)(eltern)).toBe("die Eltern (Pl.)");
  });
});
