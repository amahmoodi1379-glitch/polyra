import { describe, expect, it } from "vitest";
import { glossesOf } from "@/engine/build";
import { glossaryOf, glossMatches, meaningInContext, sentenceMeanings } from "@/engine/gloss";
import { lessonView, tableView } from "@/engine/session/views";
import { content, env, sentence, unit, word } from "./kit";

/** A touched word shows its meaning in that sentence, and every French or German word of a lesson is touchable (owner, 5 Dec 2026). */
describe("a word's meaning in its sentence", () => {
  it("is the meaning the sentence's translation uses, not the first of the list", () => {
    expect(meaningInContext(["به", "در (ترکیب à و le)"], "مونترال در کاناداست.")).toBe("در (ترکیب à و le)");
    expect(meaningInContext(["به", "در (ترکیب à و le)"], "به موزه می‌رویم.")).toBe("به");
    expect(meaningInContext(["کوچک", "قدکوتاه"], "پل قدبلند است و ماری قدکوتاه.")).toBe("قدکوتاه");
  });

  it("finds a word with its endings and a verb by its stem", () => {
    expect(meaningInContext(["هدیه", "کادو"], "بچه‌ها کادوهایشان را باز می‌کنند.")).toBe("کادو");
    expect(meaningInContext(["گرفتن", "برداشتن"], "کتاب را برداشتم.")).toBe("برداشتن");
    expect(meaningInContext(["گرفتن", "برداشتن"], "اینجا عکس نمی‌گیریم.")).toBe("گرفتن");
    expect(meaningInContext(["حرف زدن", "صحبت کردن"], "با معلم صحبت می‌کنیم.")).toBe("صحبت کردن");
    // «کردن» is inside «درست کردن»: the longer meaning wins.
    expect(meaningInContext(["انجام دادن", "کردن", "درست کردن"], "غذا درست می‌کنم.")).toBe("درست کردن");
  });

  it("never takes a short word inside a longer one", () => {
    // «بهتر» is not «به».
    expect(meaningInContext(["به", "در"], "این بهتر است.")).toBe("به، در");
  });

  it("shows the whole list when the translation has none of them", () => {
    expect(meaningInContext(["از", "ـِ (مالکیت)"], "کتاب ماری اینجاست.")).toBe("از، ـِ (مالکیت)");
    expect(meaningInContext(["ماشین"], "خودرو قرمز است.")).toBe("ماشین");
  });

  it("keeps a meaning the content file named, and leaves two words that claim one meaning undecided", () => {
    const das = ["حرف تعریف معین (خنثی)", "این"];
    // The stored first meaning is the loader's default; another one is the file's own (`{=…}`).
    expect(sentenceMeanings([{ stored: "به", meanings: ["به", "در"] }], "در پاریس است.")).toEqual(["در"]);
    expect(sentenceMeanings([{ stored: "تا", meanings: ["به", "در"] }], "در پاریس است.")).toEqual(["تا"]);
    // «Das ist das Buch.» | «این کتاب است.»: one «این» for two «das».
    expect(sentenceMeanings([{ stored: null, meanings: das }, { stored: null, meanings: das }], "این کتاب است.")).toEqual([das.join("، "), das.join("، ")]);
  });

  it("goes into a sentence's glosses with the word's dictionary form", () => {
    const words = [word(1, "à", ["به", "در"], { pos: "prep" }), word(2, "être", "بودن", { pos: "verb" }), word(3, "maison", "خانه", { gender: "f" })];
    const montreal = sentence(1, "Montréal est à la maison", "مونترال در خانه است.", words);
    montreal.tokens[1] = { ...montreal.tokens[1], wordId: 2, surface: "est" };
    const glosses = glossesOf(montreal, content({ words, sentences: [montreal] }));
    const at = (surface: string) => glosses.find((gloss) => montreal.text.slice(gloss.start, gloss.end) === surface);
    expect(at("à")).toMatchObject({ meaning: "در" });
    expect(at("est")).toMatchObject({ meaning: "بودن", lemma: "être" });
    expect(at("maison")).toMatchObject({ meaning: "خانه", lemma: "une maison" });
  });
});

describe("French or German words inside Persian text", () => {
  const words = [word(1, "être", "بودن", { pos: "verb" }), word(2, "je", "من", { pos: "pron" }), word(3, "il y a", "هست، وجود دارد", { pos: "phrase" }), word(4, "à", ["به", "در"], { pos: "prep" })];
  const suis = sentence(1, "Je suis ici", "من اینجا هستم.", words);
  suis.tokens[1] = { ...suis.tokens[1], wordId: 1, surface: "suis" };
  const data = content({ words, sentences: [suis], units: [unit(1, { lessonFa: "être یعنی «بودن»: je suis. il y a یعنی «هست». à Paris", buildTable: [["ضمیر", "être"], ["je", "suis"]] })] });

  it("finds the forms the content's sentences use, the lemmas and the phrases", () => {
    const glossary = glossaryOf(data, ["je suis", "il y a", "à"]);
    expect(glossary["suis"]).toMatchObject({ meaning: "بودن", lemma: "être", wordId: 1 });
    expect(glossary["je"]).toMatchObject({ meaning: "من", lemma: null });
    expect(glossary["il y a"]).toMatchObject({ meaning: "هست، وجود دارد" });
    // Outside a sentence nothing tells the meanings apart: all of them.
    expect(glossary["à"]).toMatchObject({ meaning: "به، در" });
  });

  it("puts a lesson's words in its glossary, and the screen finds the same words again", () => {
    const view = lessonView(env(data), data.units[0]);
    expect(Object.keys(view.glossary ?? {}).sort()).toEqual(["il y a", "je", "suis", "à", "être"].sort());
    expect(glossMatches("il y a une table", (key) => key in (view.glossary ?? {})).map((match) => match.key)).toEqual(["il y a"]);
  });

  it("names a table's forms as its verb", () => {
    const view = tableView(data, { id: 1, wordId: 1, tense: "présent", level: "A1", forms: { je: "suis", nous: "sommes" } } as never);
    expect(view.glossary?.["sommes"]).toMatchObject({ meaning: "بودن", lemma: "être", wordId: 1 });
    expect(view.glossary?.["je"]).toMatchObject({ meaning: "من" });
  });
});
