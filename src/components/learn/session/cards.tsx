"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { genderClass } from "@/components/learn/gender";
import { GlossText, useGlossBubble } from "@/components/learn/gloss";
import { Icon } from "@/components/learn/icons";
import { Mixed } from "@/components/learn/mixed";
import { squish } from "@/components/learn/motion";
import { sfx } from "@/components/learn/sfx";
import { Sheet } from "@/components/learn/sheet";
import { say, usePlaying } from "@/components/learn/speak";
import { useToast } from "@/components/learn/toast";
import type { Speak } from "@/engine/content";
import type { Gloss, SentenceView, WordView } from "@/engine/ex";
import type { PhonicsView } from "@/engine/phonics";
import type { LessonView, TableView, WordCard } from "@/engine/session";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { glossPieces } from "./sentence";

/**
 * The cards without a score (PRD §9.2): a new word, a grammar lesson, a new conjugation table,
 * «این دو را قاطی می‌کنی» and the start of a phonics round. The same word card opens from «کلمه‌های من»
 * (PRD §3.10), the same phonics lesson from «الفبا و تلفظ».
 */

export { genderClass };

/** The word as written, with its article in the colour of its gender (DESIGN.md, «Gender»). */
export function WordText({ word }: { word: WordView }) {
  return (
    <span className="lat" lang={word.speak.lang}>
      {word.article ? <i className={cn("art", genderClass(word.gender))}>{word.article} </i> : null}
      {word.lemma}
    </span>
  );
}

export function Headword({ word, animate }: { word: WordView; animate?: boolean }) {
  const letters = [...word.lemma];
  return (
    <p
      className="headword lat"
      lang={word.speak.lang}
      dir="ltr"
      aria-label={word.display}
      style={{ "--len": Math.max(4, letters.length + (word.article ? 2 : 0)) } as CSSProperties}
    >
      {word.article ? <span className={cn("art", genderClass(word.gender))}>{word.article}</span> : null}
      {letters.map((char, index) => (
        <span key={index} aria-hidden="true" style={animate ? { animationDelay: `${0.06 + index * 0.05}s` } : undefined}>
          {char === " " ? " " : char}
        </span>
      ))}
    </p>
  );
}

export function PlayButton({ id, speak, big, slow, label, autoplay }: { id: string; speak: Speak; big?: boolean; slow?: boolean; label?: string; autoplay?: boolean }) {
  const playing = usePlaying(id);
  const started = useRef(false);
  useEffect(() => {
    if (!autoplay || started.current) return;
    started.current = true;
    const timer = window.setTimeout(() => say(id, speak, slow), 380);
    return () => window.clearTimeout(timer);
  }, [autoplay, id, speak, slow]);
  return (
    <button
      type="button"
      className={cn("play jelly-press", big && "big", playing && "playing")}
      aria-label={label ?? t("learn.session.playAgain")}
      onPointerDown={(event) => squish(event.currentTarget)}
      onClick={() => say(id, speak, slow)}
    >
      <Icon name="l-spk" />
    </button>
  );
}

export function MiniPlay({ id, speak, label }: { id: string; speak: Speak; label?: string }) {
  const playing = usePlaying(id);
  return (
    <button type="button" className={cn("mini-play", playing && "playing")} aria-label={label ?? t("learn.session.playSentence")} onClick={() => say(id, speak)}>
      <Icon name="l-spk1" className="i s" />
    </button>
  );
}

/** A sentence with the learned word in italics, its translation and its sound. */
/** A sentence that shows a word in use, the word in italics and every word touchable for its meaning here (PRD §5.9). */
export function Example({ id, sentence, wordId, label, onTap }: { id: string; sentence: SentenceView; wordId?: number; label?: string; onTap?: (gloss: Gloss) => void }) {
  const bubble = useGlossBubble();
  const parts = glossPieces(sentence.text, 0, sentence.glosses, bubble, sentence.speak.lang, onTap, (gloss) => wordId !== undefined && gloss.wordId === wordId);
  return (
    <div className="example">
      <div className="h">
        <span>{label ?? t("learn.session.example")}</span>
        <MiniPlay id={`${id}:ex`} speak={sentence.speak} />
      </div>
      <p className="tl lat" lang={sentence.speak.lang} dir="ltr">
        {parts}
      </p>
      {sentence.translation ? <p className="fa">{sentence.translation}</p> : null}
      {bubble.bubble}
    </div>
  );
}

/** «صدای خودت» (PRD §5.2): up to five seconds from the microphone, played back at once and kept nowhere. */
const unchanging = () => () => {};
function micAvailable() {
  try {
    return typeof MediaRecorder !== "undefined" && sessionStorage.getItem("polyra.mic") !== "denied";
  } catch {
    return false;
  }
}

function Recorder({ seconds = 5 }: { seconds?: number }) {
  const toast = useToast();
  const [state, setState] = useState<"idle" | "recording">("idle");
  // The server cannot know about the microphone, so the button appears after the page has loaded.
  const available = useSyncExternalStore(unchanging, micAvailable, () => false);
  const [denied, setDenied] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  if (denied || !available) return null;

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      media.ondataavailable = (event) => chunks.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setState("idle");
        const url = URL.createObjectURL(new Blob(chunks, { type: media.mimeType }));
        const audio = new Audio(url);
        audio.onended = () => URL.revokeObjectURL(url);
        void audio.play().catch(() => URL.revokeObjectURL(url));
      };
      recorder.current = media;
      media.start();
      setState("recording");
      sfx("toggle", 0.4);
      timer.current = window.setTimeout(() => media.state === "recording" && media.stop(), seconds * 1000);
    } catch {
      try {
        sessionStorage.setItem("polyra.mic", "denied");
      } catch {
        // Hidden for this visit only.
      }
      setDenied(true);
      toast(t("learn.session.micDenied"));
    }
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  return state === "recording" ? (
    <button type="button" className="act" aria-pressed="true" onClick={stop}>
      <Icon name="l-stop" className="i s" />
      {t("learn.session.recording")}
    </button>
  ) : (
    <button type="button" className="act" onClick={() => void start()}>
      <Icon name="l-mic" className="i s" />
      {t("learn.session.record")}
    </button>
  );
}

export function ConjTable({ table }: { table: TableView }) {
  const lang = table.speak?.lang;
  return (
    <div className="conj" dir="ltr">
      {table.rows.map((row) => (
        <div key={row.pronoun}>
          <span className="p lat" lang={lang}>
            <GlossText text={row.pronoun} glossary={table.glossary} lang={lang} latin />
          </span>
          <span className="f lat" lang={lang}>
            <GlossText text={row.form} glossary={table.glossary} lang={lang} latin />
          </span>
        </div>
      ))}
    </div>
  );
}

/** The word card: meaning, sound, an example, collocations and its tables (PRD §5.2, §3.10). */
export function WordFace({ id, card, muted, autoplay, animate }: { id: string; card: WordCard; muted: boolean; autoplay: boolean; animate?: boolean }) {
  const [slow, setSlow] = useState(false);
  const [tables, setTables] = useState(false);
  const { word } = card;
  return (
    <>
      <div className={cn("word", animate && "enter")}>
        {card.knownMeaning ? <p className="known-as">{t("learn.session.knownAs", { meaning: card.knownMeaning })}</p> : null}
        <Headword word={word} animate={animate} />
        {word.register && word.register !== "standard" ? <p className="known-as">{t(`learn.session.register.${word.register}`)}</p> : null}
        <p className="meaning">{word.meaning}</p>
        {word.meanings.length > 1 ? <p className="note">{word.meanings.slice(1).join("، ")}</p> : null}
        {word.noteFa ? (
          <p className="note">
            <GlossText text={word.noteFa} glossary={card.glossary} lang={word.speak.lang} />
          </p>
        ) : null}
        {word.image ? <img className="word-img" src={word.image} alt="" /> : null}
        <div className="aud">
          <PlayButton id={`${id}:word`} speak={word.speak} slow={slow} autoplay={autoplay && !muted} />
          <button
            type="button"
            className="act"
            aria-pressed={slow}
            onClick={() => {
              setSlow(!slow);
              sfx("toggle", 0.4);
              say(`${id}:word`, word.speak, !slow);
            }}
          >
            <Icon name="l-tempo" className="i s" />
            {t("learn.session.slow")}
          </button>
          {muted ? null : <Recorder />}
          {card.tables.length > 0 ? (
            <button type="button" className="act" onClick={() => setTables(true)}>
              <Icon name="l-table" className="i s" />
              {t("learn.session.conjugation")}
            </button>
          ) : null}
        </div>
      </div>
      {card.useFa ? (
        <div className="ear-tip use-note">
          <Icon name="l-info" className="i s" />
          <p>
            <b>{t("learn.path.use")}</b>
            <GlossText text={card.useFa} glossary={card.glossary} lang={word.speak.lang} />
          </p>
        </div>
      ) : null}
      {card.tipFa ? (
        <div className="ear-tip">
          <Icon name="l-spk1" className="i s" />
          <p>
            <b>{t("learn.path.tip")}</b>
            <GlossText text={card.tipFa} glossary={card.glossary} lang={word.speak.lang} />
          </p>
        </div>
      ) : null}
      {card.example ? <Example id={id} sentence={card.example} wordId={word.id} /> : null}
      {card.collocations.length > 0 ? (
        <div className="coll">
          <p>{t("learn.session.collocations")}</p>
          {card.collocations.map((item) => (
            <div key={item.text}>
              <span className="lat" lang={word.speak.lang} dir="ltr">
                <GlossText text={item.text} glossary={card.glossary} lang={word.speak.lang} latin />
              </span>
              <span>{item.translation_fa}</span>
            </div>
          ))}
        </div>
      ) : null}
      {card.tables.length > 0 ? (
        <Sheet open={tables} onClose={() => setTables(false)} labelledBy={`${id}-tables`}>
          <h2 id={`${id}-tables`}>{t("learn.session.tableTitle", { verb: word.lemma })}</h2>
          {card.tables.map((table) => (
            <div key={table.id} className="field">
              <span>{table.tense}</span>
              <ConjTable table={table} />
            </div>
          ))}
          <button type="button" className="ghost" onClick={() => setTables(false)}>
            {t("learn.skillSheet.close")}
          </button>
        </Sheet>
      ) : null}
    </>
  );
}

export function LessonFace({ id, lesson, lang }: { id: string; lesson: LessonView; lang?: string }) {
  const [head, ...rows] = lesson.buildTable ?? [];
  // Every French or German word of the lesson is touchable for its meaning (owner, 5 Dec 2026).
  const text = (value: string) => <GlossText text={value} glossary={lesson.glossary} lang={lang ?? lesson.examples[0]?.speak.lang} />;
  return (
    <div className="lesson">
      <h1>
        {text(lesson.title)}
      </h1>
      {lesson.lesson
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index} className="body">
            {text(paragraph)}
          </p>
        ))}
      {head ? (
        <div className="build">
          <table>
            <thead>
              <tr>
                {head.map((cell, index) => (
                  <th key={index}>
                    {text(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={index}>
                  {row.map((cell, column) => (
                    <td key={column}>
                      {text(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <p className="rule">
        {text(lesson.ruleLine)}
      </p>
      {lesson.examples.length > 0 ? (
        <div className="examples">
          {lesson.examples.map((sentence, index) => (
            <Example key={sentence.id} id={`${id}:${index}`} sentence={sentence} label={t("learn.session.examples")} />
          ))}
        </div>
      ) : null}
      {lesson.commonMistake ? (
        <p className="mistake">
          <Icon name="l-info" className="i s" />
          <span>
            <b>{t("learn.session.commonMistake")}: </b>
            {text(lesson.commonMistake)}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function TableFace({ id, table, muted }: { id: string; table: TableView; muted: boolean }) {
  return (
    <div className="lesson">
      <div className="verb-head" dir="ltr">
        <span className="lat" lang={table.speak?.lang}>
          {table.verb}
        </span>
        <span className="tense" lang={table.speak?.lang}>
          {table.tense}
        </span>
      </div>
      <ConjTable table={table} />
      {table.speak ? (
        <div className="aud">
          <PlayButton id={`${id}:table`} speak={table.speak} label={t("learn.session.playTable")} autoplay={!muted} />
        </div>
      ) : null}
    </div>
  );
}

export function ConfusionFace({ id, words }: { id: string; words: [WordCard, WordCard] }) {
  return (
    <div className="lesson">
      <h1>{t("learn.session.confusionTitle")}</h1>
      <p className="lead">{t("learn.session.confusionLead")}</p>
      <div className="duo">
        {words.map((card) => (
          <div key={card.word.id}>
            <WordText word={card.word} />
            <p>{card.word.meaning}</p>
            <MiniPlay id={`${id}:${card.word.id}`} speak={card.word.speak} label={t("learn.session.play")} />
          </div>
        ))}
      </div>
      {words.map((card) => (card.example ? <Example key={card.word.id} id={`${id}:x${card.word.id}`} sentence={card.example} wordId={card.word.id} /> : null))}
    </div>
  );
}

/** A liaison sentence with its ties drawn (PRD §8.2): «Les‿amis arrivent.» */
export function LiaisonLine({ words, ties, language }: { words: string[]; ties: number[]; language: string }) {
  return (
    <span className="lat" lang={language} dir="ltr">
      {words.map((word, index) => (
        <span key={index}>
          {word}
          {index === words.length - 1 ? null : ties.includes(index) ? <i className="tie-mark">‿</i> : " "}
        </span>
      ))}
    </span>
  );
}

/**
 * A phonics lesson as it teaches (PRD §8.3, round 1): the sound, the letters that write it, the tip
 * and every example word to hear, or two sample sentences with their ties. Round 2 shows the same
 * lesson as a reminder before its questions; «الفبا و تلفظ» shows it whole, pairs too, to read and hear again.
 */
export function PhonicsFace({ id, view, kicker, note }: { id: string; view: Pick<PhonicsView, "label" | "graphemes" | "tip" | "words" | "samples" | "pairs">; kicker: string; note?: string | null }) {
  const language = view.words[0]?.speak.lang ?? view.samples[0]?.speak.lang;
  return (
    <div className="lesson phon">
      <p className="phon-k">{kicker}</p>
      <h1>
        <Mixed text={view.label} />
      </h1>
      {view.graphemes.length > 0 ? (
        <div className="graphemes">
          <span>{t("learn.phonics.letters")}</span>
          <p className="lat" lang={language} dir="ltr">
            {view.graphemes.map((grapheme) => (
              <b key={grapheme}>{grapheme}</b>
            ))}
          </p>
        </div>
      ) : null}
      {view.tip
        .split(/\n{2,}/)
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index} className="body">
            <Mixed text={paragraph} />
          </p>
        ))}
      {view.words.length > 0 ? (
        <div className="phon-list">
          <p className="phon-h">{t("learn.phonics.examples")}</p>
          <ul>
            {view.words.map((word, index) => (
              <li key={index}>
                <MiniPlay id={`${id}:w${index}`} speak={word.speak} label={t("learn.session.play")} />
                <span className="lat" lang={word.speak.lang} dir="ltr">
                  {word.text}
                </span>
                {word.meaning ? <span className="fa">{word.meaning}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {view.samples.length > 0 ? (
        <div className="phon-list">
          <p className="phon-h">{t("learn.phonics.samples")}</p>
          <ul>
            {view.samples.map((sample, index) => (
              <li key={index}>
                <MiniPlay id={`${id}:s${index}`} speak={sample.speak} label={t("learn.session.playSentence")} />
                <LiaisonLine words={sample.words} ties={sample.liaisonAfter} language={sample.speak.lang} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {view.pairs.length > 0 ? (
        <div className="phon-list">
          <p className="phon-h">{t("learn.phonics.pairs")}</p>
          <ul>
            {view.pairs.map((pair, index) => (
              <li key={index} className="pair">
                {[pair.a, pair.b].map((side, which) => (
                  <span key={which} className="side">
                    <MiniPlay id={`${id}:p${index}${which}`} speak={side.speak} label={t("learn.session.play")} />
                    <span className="lat" lang={side.speak.lang} dir="ltr">
                      {side.text}
                    </span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {note ? <p className="phon-n">{note}</p> : null}
    </div>
  );
}
