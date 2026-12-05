"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/learn/icons";
import { pop, shake, squish } from "@/components/learn/motion";
import { buzz, sfx } from "@/components/learn/sfx";
import { say, usePlaying } from "@/components/learn/speak";
import type { Speak } from "@/engine/content";
import { scoreDictation } from "@/engine/dictation";
import { findExerciseDef } from "@/engine/exercises";
import { GlossText } from "@/components/learn/gloss";
import type { AnswerSpec, Choice, Ex, Gloss, RawAnswer } from "@/engine/ex";
import type { Graded } from "@/engine/grade";
import { cleanAnswer, matchAny, type Lang } from "@/engine/text";
import { t, tRich, type MessageKey } from "@/i18n";
import { cn } from "@/lib/utils";
import { Headword, PlayButton } from "./cards";
import { Keyboard, SpecialRow, useTouchKeyboard } from "./keyboard";
import { SentenceLine, type Fill } from "./sentence";

/**
 * One exercise (PRD §3.5, §5.6, §6.5): the question from `ex.q`, the answer from `ex.a`. The parent
 * grades with the engine; a synonym or Persian letters come back here as a message and the learner
 * tries again. After grading the exercise stays on screen, marked, under the feedback sheet.
 */

export type Retry = { result: "synonym"; first: string } | { result: "persian" };

export type ExerciseProps = {
  /** The card id: a new card resets everything. */
  id: string;
  ex: Ex;
  language: Lang;
  languageName: string;
  verdict: Graded | null;
  submit: (raw: RawAnswer) => Retry | null;
  muted: boolean;
  tip: boolean;
  onTap?: (gloss: Gloss) => void;
  /** A «پیش‌آزمون» (PRD §11.5): «نمی‌دانم» is prominent. */
  pretest?: boolean;
};

/**
 * Sentence listening (PRD §7.6): the sentence is heard, and its text and translation come only with the answer.
 * G0 (the warm-ups after a new unit's lesson) is on no ladder, so it has no definition: it is no drill.
 */
const isDrill = (ex: Ex) => findExerciseDef(ex.code)?.family === "drill";

const iconOf = (ex: Ex): IconName => (isDrill(ex) || (ex.audio && ex.item.startsWith("a:")) ? "i-listen" : ex.item.startsWith("w:") || ex.item.startsWith("a:") ? "i-vocab" : "i-gram");
const lat = (text: string, language: string) => (
  <span className="lat" lang={language} dir="ltr">
    {text}
  </span>
);

const good = (verdict: Graded | null) => verdict?.result === "correct" || verdict?.result === "near";

function Ask({ ex, languageName }: { ex: Ex; languageName: string }) {
  return (
    <div className="ask">
      <Icon name={iconOf(ex)} />
      {t(`learn.ask.${ex.code}` as MessageKey, { language: languageName })}
    </div>
  );
}

/** What the question shows above the answers, from whatever `ex.q` carries. */
function Prompt({
  id,
  ex,
  language,
  muted,
  tip,
  verdict,
  fills,
  onTap,
  onBlank,
}: Pick<ExerciseProps, "id" | "ex" | "language" | "muted" | "tip" | "verdict" | "onTap"> & { fills?: Fill[]; onBlank?: (i: number) => void }) {
  const { q } = ex;
  const hidden = isDrill(ex) && !verdict;
  const translation = hidden ? null : (q.sentence?.translation ?? q.translation ?? null);
  return (
    <>
      {ex.listen ? (
        <div className="listen">
          <PlayButton id={`${id}:listen`} speak={ex.listen} big autoplay={!muted} label={t("learn.session.play")} />
          <SlowButton id={`${id}:listen`} speak={ex.listen} />
          {tip ? (
            <p className="tip">
              <Icon name="l-spk1" />
              {t("learn.session.soundTip")}
            </p>
          ) : null}
        </div>
      ) : null}
      {q.image && !q.word ? <img className="word-img" src={q.image} alt="" /> : null}
      {q.word && ex.a.kind === "choice" && ex.code !== "W2c" ? <Headword word={q.word} /> : null}
      {q.word && ex.code === "W2c" ? <p className="prompt-lat">{lat(q.word.display, language)}</p> : null}
      {q.lemma ? (
        <p className="prompt-lat" lang={language} dir="ltr">
          {q.lemma}
        </p>
      ) : null}
      {q.meaning ? <p className={q.lemma ? "prompt-sub" : "prompt-fa"}>{q.meaning}</p> : null}
      {q.standard ? <p className="prompt-sub">{tRich("learn.session.standard", { word: lat(q.standard, language) })}</p> : null}
      {q.verb ? (
        <div className="verb-head" dir="ltr">
          {lat(q.verb, language)}
          {q.tense ? (
            <span className="tense" lang={language}>
              {q.tense}
            </span>
          ) : null}
        </div>
      ) : null}
      {q.pronoun ? (
        <p className="pronoun" lang={language} dir="ltr">
          {q.pronoun}
        </p>
      ) : null}
      {q.instruction ? <p className="prompt-fa md">{t("learn.session.change", { instruction: q.instruction })}</p> : null}
      {q.source ? (
        <p className="ex-sentence sm lat" lang={language} dir="ltr">
          <GlossText text={q.source} glossary={q.glossary} lang={language} latin onTap={onTap} />
        </p>
      ) : null}
      {q.promptFa ? <p className="prompt-fa md">{q.promptFa}</p> : null}
      {q.speaker && q.sentence && !hidden ? <p className="said-by">{t("learn.session.saidBy", { name: q.speaker })}</p> : null}
      {q.sentence && !hidden ? <SentenceLine view={q.sentence} fills={fills} language={language} small={q.sentence.text.length > 48} onTap={onTap} onBlank={onBlank} /> : null}
      {translation ? <p className="tr">{translation}</p> : null}
      {q.hint ? <p className="prompt-sub">{t("learn.session.hint", { hint: q.hint })}</p> : null}
    </>
  );
}

function SlowButton({ id, speak }: { id: string; speak: Speak }) {
  return (
    <button type="button" className="act slow" onClick={() => say(id, speak, true)}>
      <Icon name="l-tempo" className="i s" />
      {t("learn.session.slow")}
    </button>
  );
}

function Idk({ ex, verdict, submit, pretest }: Pick<ExerciseProps, "ex" | "verdict" | "submit" | "pretest">) {
  if (!ex.idk || verdict) return null;
  return (
    <button type="button" className={pretest ? "secondary idk" : "ghost idk"} onClick={() => submit({ idk: true })}>
      {t("learn.session.idk")}
    </button>
  );
}

function Check({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      className="primary jelly-press"
      disabled={disabled}
      onPointerDown={(event) => !disabled && squish(event.currentTarget)}
      onClick={() => {
        sfx("release", 0.45);
        onClick();
      }}
    >
      {children ?? t("learn.session.check")}
    </button>
  );
}

const optionsStack = (options: Choice[]) => options.some((option) => option.text.length > (option.lang === "fa" ? 22 : 14)) || options.length > 4;

function Options({
  options,
  language,
  chosen,
  correct,
  answered,
  onPick,
  label,
  textOf,
}: {
  options: Choice[];
  language: string;
  chosen: string | null;
  correct: string;
  answered: boolean;
  onPick: (id: string, el: HTMLElement) => void;
  label?: string;
  /** What an option shows when its text is a key, not words (P2's «یکی‌اند» and «فرق دارند»). */
  textOf?: (option: Choice) => string;
}) {
  return (
    <div className={cn("opts", optionsStack(options) && "stack")} role="group" aria-label={label}>
      {options.map((option) => {
        const state = !answered ? (option.id === chosen ? "sel" : undefined) : option.id === correct ? "is-correct" : option.id === chosen ? "is-wrong" : "is-dim";
        return (
          <button
            key={option.id}
            type="button"
            className={cn("opt jelly-press", option.lang === "fa" ? "fa" : "lat", state)}
            lang={option.lang === "fa" ? undefined : language}
            dir={option.lang === "fa" ? undefined : "ltr"}
            disabled={answered}
            aria-pressed={option.id === chosen}
            onPointerDown={(event) => !answered && squish(event.currentTarget)}
            onClick={(event) => onPick(option.id, event.currentTarget)}
          >
            {option.image ? <img src={option.image} alt={option.text} /> : (textOf?.(option) ?? option.text)}
            <span className="tick" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M5 12.5l4.5 4.5L19 7" />
              </svg>
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ───────────────────────────── one choice ─────────────────────────────

function ChoiceEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "choice" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [chosen, setChosen] = useState<string | null>(null);
  const wrongEl = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (verdict && !good(verdict) && wrongEl.current) shake(wrongEl.current);
  }, [verdict]);
  const blank = ex.q.sentence?.segments.some((segment) => segment.t === "blank");
  const pickText = (id: string | null) => spec.options.find((option) => option.id === id)?.text ?? "";
  // After the answer the blank shows what was picked: right in teal, wrong struck through; after «نمی‌دانم», the answer.
  const fills: Fill[] = !blank || !verdict ? [] : chosen && !good(verdict) ? [{ text: pickText(chosen), state: "bad" }] : [{ text: pickText(spec.correct), state: "ok" }];
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} fills={fills} />
      <div className="ex-grow" />
      <div className="answers">
        <Options
          options={spec.options}
          language={language}
          chosen={chosen}
          correct={spec.correct}
          answered={!!verdict}
          onPick={(id, el) => {
            if (verdict) return;
            setChosen(id);
            wrongEl.current = el;
            submit({ choice: id });
          }}
        />
        <Idk {...props} />
      </div>
    </>
  );
}

// ───────────────────────────── two blanks (G3b) ─────────────────────────────

function Choice2Ex(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "choice2" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [chosen, setChosen] = useState<[string | null, string | null]>([null, null]);
  const text = (group: number, id: string | null) => spec.groups[group].find((option) => option.id === id)?.text ?? "";
  const fills: Fill[] = [0, 1].map((group) => {
    const id = chosen[group];
    if (!verdict) return id ? { text: text(group, id), state: "pick" as const } : null;
    const right = id === spec.correct[group];
    return { text: right ? text(group, id) : text(group, spec.correct[group]), state: right ? ("ok" as const) : ("bad" as const) };
  });
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} fills={fills} />
      <div className="ex-grow" />
      <div className="answers">
        {spec.groups.map((group, index) => (
          <div key={index} className="field">
            <p className="group-label">{t("learn.session.blankN", { n: index + 1 })}</p>
            <Options
              options={group}
              language={language}
              chosen={chosen[index]}
              correct={spec.correct[index]}
              answered={!!verdict}
              label={t("learn.session.blankN", { n: index + 1 })}
              onPick={(id) => {
                sfx("toggle", 0.35);
                setChosen((before) => (index === 0 ? [id, before[1]] : [before[0], id]));
              }}
            />
          </div>
        ))}
        {verdict ? null : <Check disabled={!chosen[0] || !chosen[1]} onClick={() => submit({ choices: [chosen[0]!, chosen[1]!] })} />}
        <Idk {...props} />
      </div>
    </>
  );
}

// ───────────────────────────── spot the wrong part (G2a) ─────────────────────────────

function SpotEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "spot" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} />
      <p className="spot lat" lang={language} dir="ltr">
        {spec.parts.map((part) =>
          /^\s+$/.test(part.text) ? (
            <span key={part.id}>{part.text}</span>
          ) : (
            <button
              key={part.id}
              type="button"
              disabled={!!verdict}
              className={cn(verdict && part.id === spec.correct && "ok", verdict && part.id === chosen && part.id !== spec.correct && "bad")}
              onClick={(event) => {
                if (verdict) return;
                setChosen(part.id);
                if (part.id !== spec.correct) shake(event.currentTarget);
                submit({ choice: part.id });
              }}
            >
              {part.text}
            </button>
          ),
        )}
      </p>
      <div className="ex-grow" />
      <div className="answers">
        <Idk {...props} />
      </div>
    </>
  );
}

// ───────────────────────────── typed answers ─────────────────────────────

/** Typing with the app's keyboard on a phone, or the computer's own keyboard with the special letters. */
function useTyping(language: string, disabled: boolean) {
  const touch = useTouchKeyboard();
  const [value, setValue] = useState("");
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const insert = (text: string) => {
    const el = field.current;
    if (touch || !el || el.selectionStart === null) {
      setValue((before) => before + text);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd ?? start;
    const next = value.slice(0, start) + text + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    });
  };
  const erase = () => setValue((before) => [...before].slice(0, -1).join(""));
  const keyboard = touch ? <Keyboard language={language} onKey={insert} onErase={erase} disabled={disabled} /> : <SpecialRow language={language} onKey={insert} />;
  return { touch, value, setValue, field, insert, erase, keyboard };
}

/** «کیبورد را عوض کن» after letters typed in Persian (PRD §5.6): the answer is not graded and can be fixed. */
function usePersianNote() {
  const [note, setNote] = useState<string | null>(null);
  const heard = (outcome: Retry | null) => {
    if (outcome?.result !== "persian") return;
    sfx("droplet", 0.4);
    setNote(t("learn.session.persian"));
  };
  return { note, heard, clear: () => setNote(null) };
}

const Note = ({ text }: { text: string | null }) =>
  text ? (
    <p className="msg" role="alert">
      {text}
    </p>
  ) : null;

/**
 * Early in the A1 path a typed answer comes with its pieces to tap (PRD §8ج.5): the words of a phrase, or the letters of a
 * word and two more. Each piece is used once; «پاک کن» gives back the last one.
 */
function useBank(bank: string[] | undefined) {
  const [used, setUsed] = useState<number[]>([]);
  return {
    on: !!bank && bank.length > 0,
    used,
    pick: (index: number) => setUsed((before) => (before.includes(index) ? before : [...before, index])),
    erase: () => setUsed((before) => before.slice(0, -1)),
    clear: () => setUsed([]),
    parts: used.map((index) => bank?.[index] ?? ""),
  };
}

/** Words of a phrase joined with a space, except after an apostrophe (s' + il). */
const joinBank = (parts: string[], words: boolean) => (words ? parts.reduce((text, part) => (!text || /['’\s]$/.test(text) ? text + part : `${text} ${part}`), "") : parts.join(""));

function BankKeys({ bank, used, language, onPick, onErase }: { bank: string[]; used: number[]; language: string; onPick: (index: number) => void; onErase: () => void }) {
  return (
    <div className="bank-keys">
      <div className="bank lat" lang={language}>
        {bank.map((tile, index) =>
          used.includes(index) ? (
            <span key={index} className="tile ghost-tile" aria-hidden="true">
              {tile}
            </span>
          ) : (
            <button
              key={index}
              type="button"
              className="tile"
              onPointerDown={(event) => squish(event.currentTarget)}
              onClick={() => {
                sfx("press", 0.35);
                buzz(4);
                onPick(index);
              }}
            >
              {tile}
            </button>
          ),
        )}
      </div>
      <button
        type="button"
        className="act bank-erase"
        disabled={used.length === 0}
        aria-label={t("learn.session.erase")}
        onClick={() => {
          sfx("tick", 0.3);
          onErase();
        }}
      >
        <Icon name="l-erase" className="i s" />
        {t("learn.session.erase")}
      </button>
    </div>
  );
}

function TypeEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "type" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const typing = useTyping(language, !!verdict);
  const bank = useBank(spec.bank);
  const { field } = typing;
  const touch = typing.touch && !bank.on;
  const value = bank.on ? joinBank(bank.parts, !!spec.bankWords) : typing.value;
  const setValue = bank.on ? (next: string) => void (next === "" && bank.clear()) : typing.setValue;
  const [gender, setGender] = useState<string | null>(null);
  const [retry, setRetry] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const blank = ex.q.sentence?.segments.some((segment) => segment.t === "blank");
  useEffect(() => {
    if (!touch && !bank.on) field.current?.focus({ preventScroll: true });
  }, [touch, field, bank.on]);
  useEffect(() => {
    if (verdict && !good(verdict)) shake(field.current);
  }, [verdict, field]);

  const ready = value.trim().length > 0 && (!spec.gender || gender !== null);
  const check = () => {
    if (!ready || verdict) return;
    const outcome = submit({ text: value, gender, ...(retry ? { retry: true } : {}) });
    if (!outcome) return;
    sfx("droplet", 0.4);
    shake(field.current);
    if (outcome.result === "synonym") {
      setRetry(true);
      setMessage(t("learn.session.synonym", { first: `\u2066${outcome.first}\u2069` }));
      setValue("");
    } else setMessage(t("learn.session.persian"));
  };
  const fills: Fill[] = blank ? [value ? { text: value, state: verdict ? (good(verdict) ? "ok" : "bad") : "pick" } : null] : [];
  const Field = spec.sentence ? "textarea" : "input";

  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} fills={fills} />
      <div className="ex-grow" />
      <div className={cn("cta", touch && "with-kb")}>
        <Field
          ref={field}
          className={cn("answer-field lat", verdict && (good(verdict) ? "ok" : "bad"))}
          lang={language}
          dir="ltr"
          rows={spec.sentence ? 2 : undefined}
          value={value}
          readOnly={!!verdict || bank.on}
          inputMode={touch || bank.on ? "none" : "text"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={t(`learn.ask.${ex.code}` as MessageKey, { language: props.languageName })}
          placeholder={t("learn.session.typeHere")}
          onChange={(event) => {
            setValue(event.target.value);
            setMessage(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              check();
            }
          }}
        />
        <Note text={message} />
        {spec.gender ? (
          <div className="genders" role="group" aria-label={t("learn.session.genderLabel")}>
            {spec.gender.buttons.map((button) => (
              <button
                key={button}
                type="button"
                className="lat"
                lang={language}
                aria-pressed={gender === button}
                disabled={!!verdict}
                onClick={() => {
                  setGender(button);
                  sfx("toggle", 0.35);
                }}
              >
                {button}
              </button>
            ))}
          </div>
        ) : null}
        {verdict ? null : (
          <div className="row">
            {ex.idk ? (
              <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
                {t("learn.session.idk")}
              </button>
            ) : null}
            <Check disabled={!ready} onClick={check} />
          </div>
        )}
        {verdict ? null : bank.on ? (
          <BankKeys
            bank={spec.bank ?? []}
            used={bank.used}
            language={language}
            onPick={(index) => {
              bank.pick(index);
              setMessage(null);
            }}
            onErase={bank.erase}
          />
        ) : (
          typing.keyboard
        )}
      </div>
    </>
  );
}

// ───────────────────────────── hidden letters (W4b) ─────────────────────────────

function LettersEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "letters" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const touch = useTouchKeyboard();
  const bank = useBank(spec.bank);
  const [typed, setLetters] = useState<string[]>([]);
  const letters = bank.on ? bank.parts : typed;
  const persian = usePersianNote();
  const full = letters.length === spec.hidden.length;
  const put = (text: string) => {
    persian.clear();
    setLetters((before) => (before.length < spec.hidden.length && text.trim() ? [...before, text] : before));
  };
  const erase = () => {
    persian.clear();
    setLetters((before) => before.slice(0, -1));
  };
  const check = () => full && !verdict && persian.heard(submit({ letters }));
  useEffect(() => {
    if (touch || verdict || bank.on) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "Backspace") erase();
      else if (event.key === "Enter") check();
      else if (event.key.length === 1 && /\p{L}/u.test(event.key)) put(event.key);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const word = [...spec.word];
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} />
      <p className="letters" lang={language} aria-live="polite">
        {word.map((char, index) => {
          const slot = spec.hidden.indexOf(index);
          if (slot < 0) return <span key={index}>{char}</span>;
          const given = letters[slot];
          const right = verdict ? cleanAnswer(given ?? "", false).toLowerCase() === char.toLowerCase() : null;
          return (
            <span key={index} className={cn("hole", slot === letters.length && !verdict && "on", right === true && "ok", right === false && "bad")}>
              {verdict && right === false ? char : (given ?? "")}
            </span>
          );
        })}
      </p>
      <div className="ex-grow" />
      <div className={cn("cta", touch && !bank.on && "with-kb")}>
        <Note text={persian.note} />
        {verdict ? null : (
          <div className="row">
            {ex.idk ? (
              <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
                {t("learn.session.idk")}
              </button>
            ) : null}
            <Check disabled={!full} onClick={check} />
          </div>
        )}
        {verdict ? null : bank.on ? (
          <BankKeys
            bank={spec.bank ?? []}
            used={bank.used}
            language={language}
            onPick={(index) => {
              persian.clear();
              if (bank.used.length < spec.hidden.length) bank.pick(index);
            }}
            onErase={bank.erase}
          />
        ) : touch ? (
          <Keyboard language={language} onKey={put} onErase={erase} />
        ) : (
          <SpecialRow language={language} onKey={put} />
        )}
      </div>
    </>
  );
}

// ───────────────────────────── tiles (W4a, G4a, G4b) ─────────────────────────────

function TilesEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "tiles" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [line, setLine] = useState<number[]>([]);
  const letters = ex.code === "W4a" || ex.code === "M6";
  const built = line.map((index) => spec.tiles[index]);
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} />
      <div className={cn("line lat", letters && "letters-line")} lang={language} aria-live="polite">
        {line.map((index) => (
          <button
            key={index}
            type="button"
            className={cn("tile", verdict && (good(verdict) ? "ok" : "bad"))}
            disabled={!!verdict}
            onClick={() => {
              sfx("tick", 0.35);
              setLine((before) => before.filter((other) => other !== index));
            }}
          >
            {spec.tiles[index]}
          </button>
        ))}
      </div>
      <div className="ex-grow" />
      <div className="answers">
        {/* After the answer the bank has nothing left to give: its empty places would read as another row to fill. */}
        {verdict ? null : (
          <div className="bank lat" lang={language}>
            {spec.tiles.map((tile, index) =>
              line.includes(index) ? (
                <span key={index} className="tile ghost-tile" aria-hidden="true">
                  {tile}
                </span>
              ) : (
                <button
                  key={index}
                  type="button"
                  className="tile"
                  disabled={!!verdict}
                  onPointerDown={(event) => squish(event.currentTarget)}
                  onClick={() => {
                    sfx("press", 0.35);
                    buzz(4);
                    setLine((before) => [...before, index]);
                  }}
                >
                  {tile}
                </button>
              ),
            )}
          </div>
        )}
        {verdict ? null : <Check disabled={line.length === 0} onClick={() => submit({ tiles: built })} />}
        <Idk {...props} />
      </div>
    </>
  );
}

// ───────────────────────────── pairs (W3d) ─────────────────────────────

function PairsEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "pairs" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [left, setLeft] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [miss, setMiss] = useState<string[]>([]);
  const first = useRef<string | null>(null);
  const els = useRef(new Map<string, HTMLElement>());

  const attempt = (l: string, r: string) => {
    if (l === spec.target && first.current === null) first.current = r;
    if (spec.pairs[l] === r) {
      const next = [...done, l, r];
      setDone(next);
      sfx("tick", 0.45);
      buzz(6);
      pop(els.current.get(l));
      pop(els.current.get(r));
      if (next.length === spec.left.length * 2) window.setTimeout(() => submit({ firstPair: first.current ?? r }), 260);
    } else {
      setMiss([l, r]);
      sfx("droplet", 0.35);
      shake(els.current.get(l));
      shake(els.current.get(r));
      window.setTimeout(() => setMiss([]), 520);
    }
    setLeft(null);
    setRight(null);
  };
  const button = (choice: Choice, side: "left" | "right") => {
    const selected = side === "left" ? left === choice.id : right === choice.id;
    const finished = done.includes(choice.id);
    return (
      <button
        key={choice.id}
        ref={(el) => {
          if (el) els.current.set(choice.id, el);
        }}
        type="button"
        className={cn("pair", choice.lang === "target" && "lat", selected && "sel", finished && "done", miss.includes(choice.id) && "miss")}
        lang={choice.lang === "target" ? language : undefined}
        dir={choice.lang === "target" ? "ltr" : undefined}
        disabled={finished || !!verdict}
        aria-pressed={selected}
        onClick={() => {
          if (side === "left") {
            if (right) attempt(choice.id, right);
            else setLeft(selected ? null : choice.id);
          } else if (left) attempt(left, choice.id);
          else setRight(selected ? null : choice.id);
          sfx("toggle", 0.3);
        }}
      >
        {choice.text}
      </button>
    );
  };
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <div className="ex-grow" />
      <div className="answers">
        <div className="pairs">
          <div role="group" aria-label={t("learn.session.wordsLabel")}>
            {spec.left.map((choice) => button(choice, "left"))}
          </div>
          <div role="group" aria-label={t("learn.session.meaningsLabel")}>
            {spec.right.map((choice) => button(choice, "right"))}
          </div>
        </div>
      </div>
    </>
  );
}

// ───────────────────────────── sort into groups (G3a) ─────────────────────────────

function SortEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "sort" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const sets = ex.q.sets ?? [];
  const [chip, setChip] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [late, setLate] = useState<string[]>([]);
  const first = useRef<Record<string, number>>({});
  const chips = useRef(new Map<string, HTMLElement>());

  const drop = (set: number) => {
    if (!chip || verdict) return;
    const item = spec.items.find((other) => other.id === chip)!;
    if (first.current[chip] === undefined) first.current[chip] = set;
    if (item.set === set) {
      const next = { ...placed, [chip]: set };
      setPlaced(next);
      sfx("tick", 0.4);
      if (Object.keys(next).length === spec.items.length) window.setTimeout(() => submit({ firstSort: first.current }), 260);
    } else {
      setLate((before) => [...before, chip]);
      sfx("droplet", 0.35);
      shake(chips.current.get(chip));
    }
    setChip(null);
  };
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <div className="bins" role="group" aria-label={t("learn.session.groupsLabel")}>
        {sets.map((name, index) => (
          <button key={index} type="button" className={cn("bin", chip && "armed")} onClick={() => drop(index)} disabled={!chip}>
            <b>{name}</b>
            <span className="in lat" lang={language}>
              {spec.items
                .filter((item) => placed[item.id] === index)
                .map((item) => (
                  <span key={item.id} className={cn("chip placed", late.includes(item.id) && "late")}>
                    {item.text}
                  </span>
                ))}
            </span>
          </button>
        ))}
      </div>
      <div className="ex-grow" />
      <div className="answers">
        <div className="bank lat" lang={language}>
          {spec.items
            .filter((item) => placed[item.id] === undefined)
            .map((item) => (
              <button
                key={item.id}
                ref={(el) => {
                  if (el) chips.current.set(item.id, el);
                }}
                type="button"
                className={cn("chip", chip === item.id && "sel", late.includes(item.id) && "late")}
                aria-pressed={chip === item.id}
                disabled={!!verdict}
                onClick={() => {
                  setChip(chip === item.id ? null : item.id);
                  sfx("toggle", 0.3);
                }}
              >
                {item.text}
              </button>
            ))}
        </div>
        <Idk {...props} />
      </div>
    </>
  );
}

// ───────────────────────────── conjugation tables (C2, C4) ─────────────────────────────

function TableEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "table" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const touch = useTouchKeyboard();
  const open = spec.rows.map((row, index) => (row.accepted ? index : -1)).filter((index) => index >= 0);
  const [cells, setCells] = useState<string[]>(() => spec.rows.map(() => ""));
  const [active, setActive] = useState(open[0] ?? 0);
  const persian = usePersianNote();
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const given = ex.q.rows ?? [];
  const usedBank = useMemo(() => {
    const counts = new Map<string, number>();
    for (const index of open) if (cells[index]) counts.set(cells[index], (counts.get(cells[index]) ?? 0) + 1);
    return counts;
  }, [cells, open]);
  const full = open.every((index) => cells[index].trim().length > 0);
  const set = (index: number, value: string) => {
    persian.clear();
    setCells((before) => before.map((cell, i) => (i === index ? value : cell)));
  };
  const send = () => persian.heard(submit({ rows: cells }));
  const rowOk = (index: number) => {
    const accepted = spec.rows[index].accepted;
    if (!accepted) return null;
    const multi = accepted.some((form) => form.includes(" "));
    return (
      matchAny(
        cleanAnswer(cells[index], multi),
        accepted.map((form) => cleanAnswer(form, multi)),
        language,
        false,
      ).result !== "wrong"
    );
  };
  const nextOpen = (from: number) => open.find((index) => index > from && !cells[index]) ?? open.find((index) => !cells[index] && index !== from) ?? from;

  const bankLeft = (spec.bank ?? []).map((form, index) => ({ form, index }));
  const seen = new Map<string, number>();
  const bankView = bankLeft.map(({ form, index }) => {
    const n = (seen.get(form) ?? 0) + 1;
    seen.set(form, n);
    return { form, index, used: n <= (usedBank.get(form) ?? 0) };
  });

  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} />
      <div className="conj" dir="ltr">
        {spec.rows.map((row, index) => {
          const fixed = given[index]?.given ?? null;
          const ok = verdict ? rowOk(index) : null;
          return (
            <div key={index}>
              <span className="p lat" lang={language}>
                {row.pronoun}
              </span>
              {row.accepted === null ? (
                <span className="f lat" lang={language}>
                  {fixed}
                </span>
              ) : spec.bank ? (
                <button
                  type="button"
                  className={cn("cell lat", active === index && !verdict && "on", ok === true && "ok", ok === false && "bad")}
                  lang={language}
                  disabled={!!verdict}
                  onClick={() => {
                    if (cells[index]) set(index, "");
                    setActive(index);
                  }}
                >
                  {verdict && ok === false ? row.accepted[0] : cells[index]}
                </button>
              ) : (
                <input
                  ref={(el) => {
                    if (el) inputs.current.set(index, el);
                  }}
                  className={cn("cell lat", ok === true && "ok", ok === false && "bad")}
                  lang={language}
                  value={verdict && ok === false ? row.accepted[0] : cells[index]}
                  readOnly={!!verdict}
                  inputMode={touch ? "none" : "text"}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-label={row.pronoun}
                  onFocus={() => setActive(index)}
                  onChange={(event) => set(index, event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    const next = open.find((other) => other > index);
                    if (next !== undefined) inputs.current.get(next)?.focus();
                    else if (full) send();
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="ex-grow" />
      <div className={cn(spec.bank ? "answers" : "cta", !spec.bank && touch && "with-kb")}>
        <Note text={persian.note} />
        {spec.bank && !verdict ? (
          <div className="bank lat" lang={language}>
            {bankView.map(({ form, index, used }) =>
              used ? (
                <span key={index} className="tile ghost-tile" aria-hidden="true">
                  {form}
                </span>
              ) : (
                <button
                  key={index}
                  type="button"
                  className="tile"
                  onClick={() => {
                    sfx("press", 0.35);
                    set(active, form);
                    setActive(nextOpen(active));
                  }}
                >
                  {form}
                </button>
              ),
            )}
          </div>
        ) : null}
        {verdict ? null : (
          <div className="row">
            {ex.idk ? (
              <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
                {t("learn.session.idk")}
              </button>
            ) : null}
            <Check disabled={!full} onClick={send} />
          </div>
        )}
        {!spec.bank && !verdict ? (
          touch ? (
            <Keyboard language={language} onKey={(text) => set(active, cells[active] + text)} onErase={() => set(active, [...cells[active]].slice(0, -1).join(""))} />
          ) : (
            <SpecialRow
              language={language}
              onKey={(text) => {
                set(active, cells[active] + text);
                inputs.current.get(active)?.focus();
              }}
            />
          )
        ) : null}
      </div>
    </>
  );
}

// ───────────────────────────── dictation (L3) ─────────────────────────────

/** The heard sentence written down (PRD §7.3, §7.6); after the answer each word is marked right or missed. */
function DictationEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "dictation" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const typing = useTyping(language, !!verdict);
  const { value, setValue, field, touch } = typing;
  const persian = usePersianNote();
  useEffect(() => {
    if (!touch) field.current?.focus({ preventScroll: true });
  }, [touch, field]);
  useEffect(() => {
    if (verdict && !good(verdict)) shake(field.current);
  }, [verdict, field]);
  const marks = useMemo(() => (verdict ? scoreDictation(value, spec.words, language).marks : null), [verdict, value, spec.words, language]);
  const ready = value.trim().length > 0;
  const check = () => ready && !verdict && persian.heard(submit({ text: value }));
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <Prompt {...props} />
      {marks ? (
        <p className="dictation lat" lang={language} dir="ltr" aria-label={t("learn.session.dictationMarks")}>
          {spec.words.map((word, index) => (
            <span key={index} className={cn(marks[index] === true && "ok", marks[index] === false && "bad")}>
              {word.text}
            </span>
          ))}
        </p>
      ) : null}
      <div className="ex-grow" />
      <div className={cn("cta", touch && "with-kb")}>
        <textarea
          ref={field}
          className={cn("answer-field lat", verdict && (good(verdict) ? "ok" : "bad"))}
          lang={language}
          dir="ltr"
          rows={2}
          value={value}
          readOnly={!!verdict}
          inputMode={touch ? "none" : "text"}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={t(`learn.ask.${ex.code}` as MessageKey, { language: props.languageName })}
          placeholder={t("learn.session.typeHere")}
          onChange={(event) => {
            setValue(event.target.value);
            persian.clear();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              check();
            }
          }}
        />
        <Note text={persian.note} />
        {verdict ? null : (
          <div className="row">
            <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
              {t("learn.session.idk")}
            </button>
            <Check disabled={!ready} onClick={check} />
          </div>
        )}
        {verdict ? null : typing.keyboard}
      </div>
    </>
  );
}

// ───────────────────────────── phonics (P1–P5, PRD §8.2) ─────────────────────────────

const phonicsLabel = (option: Choice) => (option.id === "same" || option.id === "different" ? t(`learn.phonics.${option.id}`) : option.text);

/**
 * Sounds played one after another, the next a moment after the one before ends (P2's two, P3's three).
 * A sound tapped by hand, a new card or leaving the screen stops the chain.
 */
function useInTurn(id: string, sounds: readonly Speak[], autoplay: boolean) {
  const run = useRef(0);
  const stop = useCallback(() => void run.current++, []);
  const play = useCallback(() => {
    const token = ++run.current;
    const step = (at: number) => {
      if (token !== run.current || at >= sounds.length) return;
      say(`${id}:${at}`, sounds[at], false, () => window.setTimeout(() => step(at + 1), 420));
    };
    step(0);
  }, [id, sounds]);
  useEffect(() => {
    const timer = autoplay ? window.setTimeout(play, 380) : undefined;
    return () => {
      window.clearTimeout(timer);
      stop();
    };
  }, [autoplay, play, stop]);
  return { play, stop };
}

/** One sound to tap: «صدای ۲», and after the answer the word it was. */
function SoundTile({
  id,
  speak,
  n,
  word,
  language,
  state,
  pressed,
  onPress,
}: {
  id: string;
  speak: Speak;
  n: number;
  word: string | null;
  language: string;
  state?: string;
  pressed?: boolean;
  onPress: () => void;
}) {
  const playing = usePlaying(id);
  return (
    <button
      type="button"
      className={cn("opt snd jelly-press", state, playing && "playing")}
      aria-pressed={pressed}
      onPointerDown={(event) => squish(event.currentTarget)}
      onClick={() => {
        say(id, speak);
        onPress();
      }}
    >
      <span className="snd-ic" aria-hidden="true">
        <Icon name="l-spk" />
      </span>
      <span className="snd-n">{t("learn.phonics.soundN", { n })}</span>
      {word ? (
        <span className="snd-w lat" lang={language} dir="ltr">
          {word}
        </span>
      ) : null}
      <span className="tick" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7" />
        </svg>
      </span>
    </button>
  );
}

/** P2: two sounds heard one after the other, then «یکی‌اند» or «فرق دارند»; after the answer each sound shows its word. */
function SameEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "choice" }> }) {
  const { id, ex, spec, verdict, submit, language, muted } = props;
  const heard = useMemo(() => ex.q.sounds ?? [], [ex]);
  const sounds = useMemo(() => heard.map((sound) => sound.speak), [heard]);
  const turn = useInTurn(`${id}:snd`, sounds, !muted);
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <div className="snd-row" role="group" aria-label={t("learn.ask.P2")}>
        {heard.map((sound, index) => (
          <SoundTile key={index} id={`${id}:snd:${index}`} speak={sound.speak} n={index + 1} word={verdict ? sound.text : null} language={language} onPress={turn.stop} />
        ))}
      </div>
      <button type="button" className="act again" onClick={turn.play}>
        <Icon name="l-spk1" className="i s" />
        {t("learn.phonics.playBoth")}
      </button>
      <div className="ex-grow" />
      <div className="answers">
        <Options
          options={spec.options}
          language={language}
          chosen={chosen}
          correct={spec.correct}
          answered={!!verdict}
          textOf={phonicsLabel}
          onPick={(choice) => {
            if (verdict) return;
            turn.stop();
            setChosen(choice);
            submit({ choice });
          }}
        />
        <Idk {...props} />
      </div>
    </>
  );
}

/**
 * P3 and P4: three sounds to choose from. A tap plays a sound and picks it, «بررسی» answers; the
 * words show only after the answer. P3 plays the three in turn at the start; P4 shows the written word.
 */
function HearEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "choice" }> }) {
  const { id, ex, spec, verdict, submit, language, muted } = props;
  const sounds = useMemo(() => spec.options.flatMap((option) => (option.speak ? [option.speak] : [])), [spec]);
  const turn = useInTurn(`${id}:opt`, sounds, ex.code === "P3" && !muted);
  const [chosen, setChosen] = useState<string | null>(null);
  const shown = ex.q.heard;
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      {shown ? (
        <div className="phon-word">
          <p className="prompt-lat" lang={language} dir="ltr">
            {shown.text}
          </p>
          {shown.meaning ? <p className="prompt-sub">{shown.meaning}</p> : null}
        </div>
      ) : null}
      <button type="button" className="act again" onClick={turn.play}>
        <Icon name="l-spk1" className="i s" />
        {t("learn.phonics.playAll")}
      </button>
      <div className="ex-grow" />
      <div className="answers">
        <div className="opts snd3" role="group" aria-label={t(`learn.ask.${ex.code}` as MessageKey)}>
          {spec.options.map((option, index) =>
            option.speak ? (
              <SoundTile
                key={option.id}
                id={`${id}:opt:${index}`}
                speak={option.speak}
                n={index + 1}
                word={verdict ? option.text : null}
                language={language}
                pressed={option.id === chosen}
                state={!verdict ? (option.id === chosen ? "sel" : undefined) : option.id === spec.correct ? "is-correct" : option.id === chosen ? "is-wrong" : "is-dim"}
                onPress={() => {
                  turn.stop();
                  if (!verdict) setChosen(option.id);
                }}
              />
            ) : null,
          )}
        </div>
        {verdict ? null : (
          <div className="row">
            <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
              {t("learn.session.idk")}
            </button>
            <Check disabled={!chosen} onClick={() => chosen && submit({ choice: chosen })} />
          </div>
        )}
      </div>
    </>
  );
}

/**
 * P5: the written sentence with a tap target between each two words; a tap ties them (‿). After the
 * answer every liaison shows: found in teal, missed dashed, a wrong tie struck in wine.
 */
function LiaisonEx(props: ExerciseProps & { spec: Extract<AnswerSpec, { kind: "liaison" }> }) {
  const { ex, spec, verdict, submit, language } = props;
  const [marked, setMarked] = useState<number[]>([]);
  const right = new Set(spec.correct);
  return (
    <>
      <Ask ex={ex} languageName={props.languageName} />
      <p className="liaison lat" lang={language} dir="ltr">
        {spec.words.map((word, index) => {
          const on = marked.includes(index);
          const last = index === spec.words.length - 1;
          return (
            <Fragment key={index}>
              <span className="lw">{word}</span>
              {last ? null : (
                <button
                  type="button"
                  className={cn("tie", on && "on", verdict && right.has(index) && (on ? "ok" : "miss"), verdict && on && !right.has(index) && "bad")}
                  aria-pressed={on}
                  aria-label={t("learn.phonics.gap", { a: word, b: spec.words[index + 1] })}
                  disabled={!!verdict}
                  onClick={() => {
                    sfx("toggle", 0.3);
                    setMarked((before) => (before.includes(index) ? before.filter((gap) => gap !== index) : [...before, index]));
                  }}
                >
                  <svg viewBox="0 0 24 12" aria-hidden="true">
                    <path d="M3 3c3 6.5 15 6.5 18 0" />
                  </svg>
                </button>
              )}
            </Fragment>
          );
        })}
      </p>
      <div className="ex-grow" />
      <div className="answers">
        {verdict ? null : (
          <div className="row">
            <button type="button" className="ghost" onClick={() => submit({ idk: true })}>
              {t("learn.session.idk")}
            </button>
            <Check disabled={false} onClick={() => submit({ gaps: [...marked].sort((a, b) => a - b) })}>
              {t("learn.phonics.submit")}
            </Check>
          </div>
        )}
      </div>
    </>
  );
}

export function Exercise(props: ExerciseProps) {
  const spec = props.ex.a;
  switch (spec.kind) {
    case "choice":
      if (props.ex.code === "P2") return <SameEx {...props} spec={spec} />;
      if (props.ex.code === "P3" || props.ex.code === "P4") return <HearEx {...props} spec={spec} />;
      return <ChoiceEx {...props} spec={spec} />;
    case "choice2":
      return <Choice2Ex {...props} spec={spec} />;
    case "spot":
      return <SpotEx {...props} spec={spec} />;
    case "type":
      return <TypeEx {...props} spec={spec} />;
    case "letters":
      return <LettersEx {...props} spec={spec} />;
    case "tiles":
      return <TilesEx {...props} spec={spec} />;
    case "pairs":
      return <PairsEx {...props} spec={spec} />;
    case "sort":
      return <SortEx {...props} spec={spec} />;
    case "table":
      return <TableEx {...props} spec={spec} />;
    case "dictation":
      return <DictationEx {...props} spec={spec} />;
    case "liaison":
      return <LiaisonEx {...props} spec={spec} />;
  }
}

/** The right answer as text, for the feedback sheet. */
/** The right answer for the feedback sheet; a Persian one (W1a, W3c, L1) is set right to left. */
export function rightAnswer(ex: Ex): { text: string; fa: boolean } | null {
  const spec = ex.a;
  const target = (text: string | null | undefined) => (text ? { text, fa: false } : null);
  switch (spec.kind) {
    case "choice": {
      const index = spec.options.findIndex((item) => item.id === spec.correct);
      const option = spec.options[index];
      if (!option) return null;
      // A sound to choose (P3, P4) is named by its place; its word shows on the exercise.
      if (option.speak) return { text: t("learn.phonics.soundN", { n: index + 1 }), fa: true };
      return { text: phonicsLabel(option), fa: option.lang === "fa" };
    }
    case "choice2":
      return target(ex.q.sentence?.text ?? spec.correct.map((id, i) => spec.groups[i].find((option) => option.id === id)?.text).join(" … "));
    case "spot":
      return target(ex.q.sentence?.text);
    case "type":
      return target(spec.gender ? `${spec.gender.correct} ${spec.accepted[0]}` : spec.accepted[0]);
    case "letters":
      return target(spec.word);
    case "tiles":
      return target(ex.code === "W4a" || ex.code === "M6" ? spec.orders[0].join("") : joinBank(spec.orders[0], true));
    case "pairs": {
      const left = spec.left.find((choice) => choice.id === spec.target);
      const right = spec.right.find((choice) => choice.id === spec.pairs[spec.target]);
      return left && right ? target(`${left.text} = ${right.text}`) : null;
    }
    case "sort":
      return null;
    case "table":
      return target(
        spec.rows
          .filter((row) => row.accepted)
          .map((row) => `${row.pronoun} ${row.accepted![0]}`)
          .join("، "),
      );
    case "dictation":
      return target(ex.q.sentence?.text);
    case "liaison":
      return target(spec.words.map((word, i) => (spec.correct.includes(i) ? `${word}‿` : `${word} `)).join("").trim());
  }
}

export { lat as latin };
