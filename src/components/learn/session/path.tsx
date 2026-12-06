"use client";

import { useEffect, useRef, useState } from "react";
import { GlossText, useGlossBubble } from "@/components/learn/gloss";
import { Icon } from "@/components/learn/icons";
import { pop, squish } from "@/components/learn/motion";
import { sfx } from "@/components/learn/sfx";
import { hush, say, usePlaying } from "@/components/learn/speak";
import type { RawAnswer, SentenceView } from "@/engine/ex";
import type { Card, PathLessonView, PathLineView, PathSmallView } from "@/engine/session";
import { t } from "@/i18n";
import { cn } from "@/lib/utils";
import { MiniPlay, PlayButton } from "./cards";
import { glossPieces } from "./sentence";
import { DialogueStage, GlossedLine, Primary, RecordButtons, useRecorder } from "./speaking";

/**
 * The screens of an A1 path lesson (PRD §8ج.3): words the learner knows already, the scene, the small words, the
 * pattern found by looking first, «بگو و مقایسه کن», the role play and the lesson's end. The chunks are word cards
 * and the exercises are ordinary exercise screens; everything here is seen, never scored.
 */

type Finish = (raw: RawAnswer) => void;

/** Plays sentences one after another; a sound the learner starts by hand stops the run. */
function useSequence(id: string, sentences: SentenceView[], autoplay: boolean) {
  const run = useRef(0);
  const play = (from = 0) => {
    const token = ++run.current;
    const step = (index: number) => {
      if (token !== run.current || index >= sentences.length) return;
      say(`${id}:${index}`, sentences[index].speak, false, () => window.setTimeout(() => step(index + 1), 420));
    };
    step(from);
  };
  useEffect(() => {
    if (!autoplay || sentences.length === 0) return;
    const timer = window.setTimeout(() => play(0), 520);
    const runs = run;
    return () => {
      window.clearTimeout(timer);
      runs.current++;
      hush();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return play;
}

/** The lesson's name, with where it stands in its unit under it. */
function LessonHead({ lesson }: { lesson: PathLessonView }) {
  return (
    <header className="path-head">
      <h1>{lesson.title}</h1>
      <p className="path-meta num">{t("learn.path.meta", { unit: lesson.unit.no, no: lesson.no, total: lesson.unit.lessons })}</p>
    </header>
  );
}

/** A sentence to hear and read, every word touchable for its meaning in it (PRD §5.9). */
function HeardLine({ id, sentence, className }: { id: string; sentence: SentenceView; className?: string }) {
  const playing = usePlaying(id);
  const bubble = useGlossBubble();
  return (
    <div className={cn("heard", playing && "playing", className)}>
      <div className="heard-row" dir="ltr">
        <MiniPlay id={id} speak={sentence.speak} />
        <p className="tl lat" lang={sentence.speak.lang}>
          {glossPieces(sentence.text, 0, sentence.glosses, bubble, sentence.speak.lang)}
        </p>
      </div>
      {sentence.translation ? <p className="fa">{sentence.translation}</p> : null}
      {bubble.bubble}
    </div>
  );
}

function KnownTile({ id, sentence }: { id: string; sentence: SentenceView }) {
  const playing = usePlaying(id);
  return (
    <button
      type="button"
      className={cn("known-tile jelly-press", playing && "playing")}
      onPointerDown={(event) => squish(event.currentTarget)}
      onClick={() => say(id, sentence.speak)}
    >
      <span className="tl lat" lang={sentence.speak.lang} dir="ltr">
        {sentence.text}
      </span>
      <span className="fa">{sentence.translation}</span>
      <Icon name="l-spk1" className="i s" />
    </button>
  );
}

function SceneLine({ id, line, me }: { id: string; line: PathLineView; me: boolean }) {
  const playing = usePlaying(id);
  const bubble = useGlossBubble();
  const sentence = line.line;
  return (
    <li className={cn("scene-line", me && "me", playing && "playing")}>
      <span className="who">{line.speakerFa}</span>
      <div className="bubble">
        <div className="heard-row" dir="ltr">
          <MiniPlay id={id} speak={sentence.speak} />
          <p className="tl lat" lang={sentence.speak.lang}>
            {glossPieces(sentence.text, 0, sentence.glosses, bubble, sentence.speak.lang)}
          </p>
        </div>
        <p className="fa">{sentence.translation}</p>
      </div>
      {bubble.bubble}
    </li>
  );
}

const Continue = ({ onFinish }: { onFinish: Finish }) => <Primary label={t("learn.session.continue")} onClick={() => onFinish({ seen: true })} />;

function KnownPart({ id, lesson, languageName, onFinish }: { id: string; lesson: PathLessonView; languageName: string; onFinish: Finish }) {
  return (
    <>
      <div className="screen-body path" data-card={id}>
        <LessonHead lesson={lesson} />
        <section className="path-part">
          <h2 className="path-title">{t("learn.path.knownTitle")}</h2>
          <p className="path-lead">{t("learn.path.knownLead", { language: languageName })}</p>
          <div className="known-grid">
            {lesson.known.map((sentence, index) => (
              <KnownTile key={sentence.id} id={`${id}:k${index}`} sentence={sentence} />
            ))}
          </div>
        </section>
      </div>
      <Continue onFinish={onFinish} />
    </>
  );
}

function ScenePart({ id, lesson, first, sound, onFinish }: { id: string; lesson: PathLessonView; first: boolean; sound: boolean; onFinish: Finish }) {
  const scene = lesson.scene!;
  const lang = scene.lines[0]?.line.speak.lang;
  const play = useSequence(`${id}:l`, scene.lines.map((line) => line.line), sound);
  return (
    <>
      <div className="screen-body path" data-card={id}>
        {first ? <LessonHead lesson={lesson} /> : null}
        {scene.image ? <img className="scene-img" src={scene.image} alt="" /> : null}
        <p className="situation">
          <GlossText text={scene.fa} glossary={lesson.glossary} lang={lang} />
        </p>
        <p className="path-lead">{t("learn.path.sceneLead")}</p>
        <ol className="scene-lines">
          {scene.lines.map((line, index) => (
            <SceneLine key={index} id={`${id}:l:${index}`} line={line} me={!!lesson.role && line.speaker === lesson.role} />
          ))}
        </ol>
        {sound ? (
          <button type="button" className="act scene-again" onClick={() => play(0)}>
            <Icon name="l-spk1" className="i s" />
            {t("learn.path.scenePlay")}
          </button>
        ) : null}
      </div>
      <Continue onFinish={onFinish} />
    </>
  );
}

/**
 * One small word explained before anything asks about it (owner, 6 Dec 2026): the word with its sound and meaning, what it is
 * and when we say it in plain Persian, and an example to hear. Its question comes on the next screen.
 */
function SmallPart({ id, lesson, small, sound, onFinish }: { id: string; lesson: PathLessonView; small: PathSmallView; sound: boolean; onFinish: Finish }) {
  const { word, example, note } = small;
  const lang = word.speak.lang;
  return (
    <>
      <div className="screen-body path" data-card={id}>
        <section className="path-part small-card">
          <p className="path-kicker">{t("learn.path.smallKicker")}</p>
          <div className="small-head" dir="ltr">
            <h2 className="small-word-text lat" lang={lang}>
              {word.text}
            </h2>
            <PlayButton id={`${id}:w`} speak={word.speak} autoplay={sound} />
          </div>
          {word.translation ? <p className="small-meaning">{word.translation}</p> : null}
          {note ? (
            <div className="ear-tip use-note">
              <Icon name="l-info" className="i s" />
              <p>
                <b>{t("learn.path.smallWhat")}</b>
                <GlossText text={note} glossary={lesson.glossary} lang={lang} />
              </p>
            </div>
          ) : null}
          {example ? (
            <div className="small-example">
              <p className="path-lead">{t("learn.path.smallExample")}</p>
              <HeardLine id={`${id}:e`} sentence={example} />
            </div>
          ) : null}
        </section>
      </div>
      <Primary label={t("learn.path.smallGot")} onClick={() => onFinish({ seen: true })} />
    </>
  );
}

/** A plan made before 6 Dec 2026: the small words on one screen, as they were then. */
function TeachesPart({ id, lesson, onFinish }: { id: string; lesson: PathLessonView; onFinish: Finish }) {
  const words = (lesson.teaches as (PathSmallView | SentenceView)[]).map((item) => ("word" in item ? item.word : item));
  return (
    <>
      <div className="screen-body path" data-card={id}>
        <section className="path-part">
          <h2 className="path-title">{t("learn.path.teachesTitle")}</h2>
          <p className="path-lead">{t("learn.path.teachesLead")}</p>
          <div className="heard-list">
            {words.map((sentence, index) => (
              <HeardLine key={sentence.id} id={`${id}:t${index}`} sentence={sentence} className="small-word" />
            ))}
          </div>
        </section>
      </div>
      <Continue onFinish={onFinish} />
    </>
  );
}

function PatternPart({ id, lesson, sound, onFinish }: { id: string; lesson: PathLessonView; sound: boolean; onFinish: Finish }) {
  const pattern = lesson.pattern!;
  const [shown, setShown] = useState(!pattern.ask);
  const reveal = useRef<HTMLDivElement>(null);
  const lang = (pattern.see[0] ?? pattern.rows[0]?.sentence)?.speak.lang;
  const text = (value: string) => <GlossText text={value} glossary={lesson.glossary} lang={lang} />;
  useSequence(`${id}:s`, pattern.see, sound && !!pattern.ask);
  useEffect(() => {
    if (shown && pattern.ask) reveal.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [shown]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="screen-body path" data-card={id}>
        <section className="path-part">
          <h2 className="path-title">{text(pattern.title)}</h2>
          {pattern.ask ? <p className="pattern-ask">{text(pattern.ask)}</p> : null}
          {pattern.see.length > 0 ? (
            <div className="heard-list">
              {pattern.see.map((sentence, index) => (
                <HeardLine key={sentence.id} id={`${id}:s:${index}`} sentence={sentence} />
              ))}
            </div>
          ) : null}
        </section>
        {shown ? (
          <div className="pattern-found" ref={reveal}>
            {pattern.notes.map((note, index) => (
              <p key={index}>{text(note)}</p>
            ))}
            {pattern.rows.length > 0 ? (
              <div className="pattern-rows">
                {pattern.rows.map((row, index) => (
                  <PatternRow key={index} id={`${id}:r${index}`} cells={row.cells} mark={row.mark ?? row.cells.length - 1} sentence={row.sentence} />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      {shown ? (
        <Primary label={t("learn.path.patternGot")} onClick={() => onFinish({ seen: true })} />
      ) : (
        <Primary label={t("learn.path.patternShow")} onClick={() => setShown(true)} />
      )}
    </>
  );
}

/** A row of a pattern: the forms side by side, the one that changes in colour, the Persian and the sound. */
function PatternRow({ id, cells, mark, sentence }: { id: string; cells: string[]; mark: number; sentence: SentenceView }) {
  const playing = usePlaying(id);
  return (
    <div className={cn("pattern-row", playing && "playing")}>
      <div className="heard-row" dir="ltr">
        <MiniPlay id={id} speak={sentence.speak} />
        <p className="cells lat" lang={sentence.speak.lang}>
          {cells.map((cell, index) => (
            <span key={index} className={cn(index === mark && "changes")}>
              {cell}
            </span>
          ))}
        </p>
      </div>
      <p className="fa">{sentence.translation}</p>
    </div>
  );
}

/** «بگو و مقایسه کن» (M8): hear it, say it aloud, hear yourself beside it. Nothing is sent or scored. */
function SayPart({ id, card, muted, onFinish }: { id: string; card: Card; muted: boolean; onFinish: Finish }) {
  const recorder = useRecorder();
  const [slow, setSlow] = useState(false);
  const sentence = card.path!.say!.sentence;
  return (
    <>
      <div className="screen-body path" data-card={id}>
        <section className="path-part">
          <h2 className="path-title">{t("learn.path.sayTitle")}</h2>
          <p className="path-lead">{t("learn.path.sayLead")}</p>
        </section>
        <div className="say-card">
          <div className="say-sound">
            <PlayButton id={`${id}:say`} speak={sentence.speak} slow={slow} big autoplay={!muted} />
            <button
              type="button"
              className="act"
              aria-pressed={slow}
              onClick={() => {
                setSlow(!slow);
                sfx("toggle", 0.4);
                say(`${id}:say`, sentence.speak, !slow);
              }}
            >
              <Icon name="l-tempo" className="i s" />
              {t("learn.session.slow")}
            </button>
          </div>
          <GlossedLine sentence={sentence} className="tl" />
          <p className="fa">{sentence.translation}</p>
        </div>
        <RecordButtons recorder={recorder} />
      </div>
      <div className="cta">
        <button
          type="button"
          className="primary jelly-press"
          onPointerDown={(event) => squish(event.currentTarget)}
          onClick={() => {
            recorder.stop();
            hush();
            sfx("release", 0.45);
            onFinish({ self: recorder.url ? "ok" : "near" });
          }}
        >
          {t("learn.session.continue")}
        </button>
        <button
          type="button"
          className="ghost"
          onClick={() => {
            recorder.stop();
            hush();
            onFinish({ self: "no" });
          }}
        >
          {t("learn.path.sayCant")}
        </button>
      </div>
    </>
  );
}

/** A soft round star; its fill and line come from the stylesheet (on, new, the big one). */
const Star = () => (
  <svg viewBox="0 0 24 24" className="star" aria-hidden="true" focusable="false">
    <path d="M12 3.6c.4 0 .8.2 1 .6l2.1 4.3 4.7.7c.9.1 1.3 1.2.6 1.9l-3.4 3.3.8 4.7c.2.9-.8 1.6-1.6 1.2L12 18.1l-4.2 2.2c-.8.4-1.8-.3-1.6-1.2l.8-4.7-3.4-3.3c-.7-.7-.3-1.8.6-1.9l4.7-.7 2.1-4.3c.2-.4.6-.6 1-.6z" />
  </svg>
);

/** The end of a lesson: a star, what the learner can do now, and the unit's row of stars. */
function EndPart({ id, lesson, onFinish }: { id: string; lesson: PathLessonView; onFinish: Finish }) {
  const star = useRef<HTMLDivElement>(null);
  const total = lesson.unit.lessons;
  useEffect(() => {
    pop(star.current);
    sfx("success", 0.4);
  }, []);
  return (
    <>
      <div className="screen-body path path-end" data-card={id}>
        <div className="end-star" ref={star} aria-hidden="true">
          <Star />
        </div>
        <h1 className="num">{t("learn.path.endTitle", { no: lesson.no })}</h1>
        <p className="can-do">
          <b>{t("learn.path.canDo")}</b> {lesson.canDo}
        </p>
        {lesson.unitEnd ? (
          <div className="unit-done">
            <h2 className="num">{t("learn.path.unitDone", { unit: lesson.unit.no })}</h2>
            <p>
              <b>{t("learn.path.unitCanDo")}</b> {lesson.unit.canDo}
            </p>
          </div>
        ) : null}
        <div className="unit-stars" role="img" aria-label={t("learn.path.stars", { done: lesson.no, total })}>
          {Array.from({ length: total }, (_, index) => (
            <span key={index} className={cn(index < lesson.no && "on", index === lesson.no - 1 && "new")}>
              <Star />
            </span>
          ))}
        </div>
      </div>
      <Continue onFinish={onFinish} />
    </>
  );
}

export function PathStage({
  card,
  lesson,
  languageName,
  muted,
  sound,
  onFinish,
}: {
  card: Card;
  lesson: PathLessonView;
  languageName: string;
  muted: boolean;
  /** Sound can play: not muted, the session has sound, and the phone can say it. */
  sound: boolean;
  onFinish: Finish;
}) {
  const info = card.path!;
  const id = card.id;
  switch (info.part) {
    case "known":
      return <KnownPart id={id} lesson={lesson} languageName={languageName} onFinish={onFinish} />;
    case "scene":
      return lesson.scene ? <ScenePart id={id} lesson={lesson} first={lesson.known.length === 0} sound={sound} onFinish={onFinish} /> : <Skip onFinish={onFinish} />;
    case "small": {
      const small = lesson.teaches[info.small ?? -1];
      return small && "word" in small ? <SmallPart key={id} id={id} lesson={lesson} small={small} sound={sound} onFinish={onFinish} /> : <Skip onFinish={onFinish} />;
    }
    case "teaches":
      return <TeachesPart id={id} lesson={lesson} onFinish={onFinish} />;
    case "pattern":
      return lesson.pattern ? <PatternPart id={id} lesson={lesson} sound={sound} onFinish={onFinish} /> : <Skip onFinish={onFinish} />;
    case "say":
      return info.say ? <SayPart id={id} card={card} muted={muted} onFinish={onFinish} /> : <Skip onFinish={onFinish} />;
    case "role":
      return info.role ? <DialogueStage id={id} view={info.role} attempt={1} sound={sound} path={{ roleFa: lesson.roleFa }} onFinish={onFinish} /> : <Skip onFinish={onFinish} />;
    case "end":
      return <EndPart id={id} lesson={lesson} onFinish={onFinish} />;
    default:
      return <Skip onFinish={onFinish} />;
  }
}

/** A part this phone cannot draw passes on without a score. */
function Skip({ onFinish }: { onFinish: Finish }) {
  return (
    <>
      <div className="screen-body path" />
      <Continue onFinish={onFinish} />
    </>
  );
}
