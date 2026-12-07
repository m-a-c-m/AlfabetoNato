"use client";

import { useEffect, useId, useRef, useState } from "react";
import { copyText } from "@/lib/copyOutcome";
import { practiceAnswerMatches, readSpelling, SPELLING_ALPHABETS, spellText,
  spellingSpeechChunks, type SpellingAlphabet } from "@/lib/natoAlphabet";

const button = "rounded-lg border border-border/30 bg-surface/40 px-4 py-2.5 text-sm font-medium hover:border-primary/60 aria-pressed:border-primary aria-pressed:text-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const field = "w-full rounded-lg border border-border/30 bg-surface/40 px-3 py-2.5 font-mono text-sm text-text focus:border-primary focus-visible:outline-2 focus-visible:outline-primary";
const label = "mb-1.5 block text-sm font-medium text-text-muted";

export default function NatoAlphabet({ locale }: { locale: string }) {
  const isEs = locale !== "en";
  const id = useId();
  const [alphabet, setAlphabet] = useState<SpellingAlphabet>("nato");
  const [mode, setMode] = useState<"encode" | "decode" | "practice">("encode");
  const [input, setInput] = useState(isEs ? "Hola mundo" : "Hello world");
  const [spelling, setSpelling] = useState("");
  const [target, setTarget] = useState("");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "retry" | "revealed" | null>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [speechStatus, setSpeechStatus] = useState("");
  const [playing, setPlaying] = useState(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const copyRequest = useRef(0);

  useEffect(() => () => {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
  }, []);

  const decoding = mode === "decode";
  const result = decoding ? readSpelling(spelling, alphabet) : spellText(input, alphabet);
  const practiceSpelling = spellText(target, alphabet).text;
  const speechLang = alphabet === "nato" ? "en" : "es";
  const speechText = mode === "practice" ? practiceSpelling
    : decoding ? spellText(result.text, alphabet).text : result.text;

  function stop() {
    if (utterance.current) {
      utterance.current = null;
      window.speechSynthesis.cancel();
    }
    setPlaying(false);
  }

  function resetOutput() {
    stop();
    copyRequest.current++;
    setCopyStatus("");
    setSpeechStatus("");
  }

  function speak() {
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find((item) =>
      item.localService && item.lang.toLowerCase().split(/[-_]/)[0] === speechLang);
    if (!voice || typeof SpeechSynthesisUtterance === "undefined") {
      setSpeechStatus(isEs ? "El navegador no ofrece una voz local para este alfabeto."
        : "Your browser has no local voice for this alphabet.");
      return;
    }

    const chunks = spellingSpeechChunks(speechText, alphabet);
    const localVoice = voice;
    setSpeechStatus("");
    setPlaying(true);

    function playChunk(index: number) {
      if (index >= chunks.length) {
        utterance.current = null;
        setPlaying(false);
        return;
      }

      const current = new SpeechSynthesisUtterance(chunks[index]);
      current.voice = localVoice;
      current.lang = localVoice.lang;
      current.rate = 0.85;
      utterance.current = current;
      current.onend = () => {
        if (utterance.current === current) playChunk(index + 1);
      };
      function fail() {
        if (utterance.current !== current) return;
        utterance.current = null;
        setPlaying(false);
        setSpeechStatus(isEs ? "No se pudo reproducir la voz local." : "The local voice could not play.");
      }
      current.onerror = fail;
      try {
        synth.speak(current);
      } catch {
        fail();
      }
    }

    playChunk(0);
  }

  function newExercise(selected: SpellingAlphabet) {
    const letters = Object.keys(SPELLING_ALPHABETS[selected]);
    let exercise = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    if (exercise === target) exercise = exercise.slice(1) + (exercise.endsWith("A") ? "B" : "A");
    setTarget(exercise);
    setAnswer("");
    setFeedback(null);
  }

  async function copy() {
    const request = ++copyRequest.current;
    const outcome = await copyText((value) => navigator.clipboard.writeText(value), result.text);
    if (request === copyRequest.current) {
      setCopyStatus(outcome === "copied" ? (isEs ? "Resultado copiado." : "Result copied.")
        : (isEs ? "No se pudo copiar. Selecciona el resultado para copiarlo manualmente."
          : "Copy failed. Select the result to copy it manually."));
    }
  }

  return (
    <div className="space-y-4">
      <label className={label}>
        {isEs ? "Alfabeto" : "Alphabet"}
        <select className={field + " mt-1.5 sm:w-auto sm:ml-3"} value={alphabet} onChange={(event) => {
          const selected = event.target.value as SpellingAlphabet;
          resetOutput();
          setAlphabet(selected);
          if (mode === "practice") newExercise(selected);
          else setTarget("");
        }}>
          <option value="nato">NATO / ICAO</option>
          <option value="spanish">{isEs ? "Telefónico español" : "Spanish telephone"}</option>
        </select>
      </label>

      <div role="group" aria-label={isEs ? "Modo" : "Mode"} className="flex flex-wrap gap-2">
        {([
          ["encode", isEs ? "Texto a deletreo" : "Text to spelling"],
          ["decode", isEs ? "Deletreo a texto" : "Spelling to text"],
          ["practice", isEs ? "Práctica" : "Practice"],
        ] as const).map(([value, name]) => (
          <button key={value} type="button" className={button} aria-pressed={mode === value} onClick={() => {
            if (mode === value) return;
            resetOutput();
            setMode(value);
            if (value === "practice" && !target) newExercise(alphabet);
          }}>{name}</button>
        ))}
      </div>

      {mode === "practice" ? (
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault();
          if (answer.trim()) setFeedback(practiceAnswerMatches(answer, target) ? "correct" : "retry");
        }}>
          <p className="text-sm text-text-muted">{isEs ? "Escribe las cuatro letras de la secuencia." : "Type the four letters in the sequence."}</p>
          <p lang={speechLang} className="rounded-lg bg-surface/40 p-3 font-mono text-primary">{practiceSpelling}</p>
          <label htmlFor={id + "-answer"} className={label}>{isEs ? "Tu respuesta" : "Your answer"}</label>
          <input id={id + "-answer"} className={field} value={answer} maxLength={16} autoComplete="off" spellCheck={false}
            onChange={(event) => { setAnswer(event.target.value); setFeedback(null); }} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={button} disabled={!answer.trim()}>{isEs ? "Comprobar" : "Check"}</button>
            <button type="button" className={button} onClick={() => setFeedback("revealed")}>{isEs ? "Ver respuesta" : "Show answer"}</button>
            <button type="button" className={button} onClick={() => { resetOutput(); newExercise(alphabet); }}>{isEs ? "Nueva secuencia" : "New sequence"}</button>
          </div>
          <p role="status" className="text-sm text-text">{feedback && {
            correct: isEs ? "Correcto." : "Correct.",
            retry: isEs ? "La secuencia no coincide. Vuelve a intentarlo." : "The sequence differs. Try again.",
            revealed: (isEs ? "Respuesta: " : "Answer: ") + target,
          }[feedback]}</p>
        </form>
      ) : (
        <div className="space-y-3">
          <div>
            <label htmlFor={id + "-input"} className={label}>
              {decoding ? (isEs ? "Deletreo de entrada" : "Spelling input") : (isEs ? "Texto de entrada" : "Text input")}
            </label>
            <textarea id={id + "-input"} aria-describedby={id + "-hint"} rows={4}
              placeholder={decoding ? spellText("AB C2", alphabet).text : undefined}
              spellCheck={false} className={field} value={decoding ? spelling : input} onChange={(event) => {
                resetOutput();
                (decoding ? setSpelling : setInput)(event.target.value);
              }} />
            <p id={id + "-hint"} className="text-sm text-text-muted">{decoding
              ? (isEs ? "Separa códigos con espacios o comas. Usa / para separar palabras." : "Separate codes with spaces or commas. Use / between words.")
              : (isEs ? "Admite letras y dígitos. Los espacios se convierten en /." : "Supports letters and digits. Spaces become /.")}</p>
          </div>
          <div>
            <label htmlFor={id + "-result"} className={label}>{isEs ? "Resultado" : "Result"}</label>
            <textarea id={id + "-result"} className={field} rows={4} readOnly value={result.text} />
          </div>
          {result.unknown.length > 0 && (
            <p role="status" className="break-all text-sm text-amber-400">
              {decoding ? (isEs ? "Códigos omitidos: " : "Skipped codes: ")
                : (isEs ? "Caracteres omitidos: " : "Skipped characters: ")}
              {result.unknown.slice(0, 12).map((token) => JSON.stringify(Array.from(token).slice(0, 80).join(""))).join(", ")}
              {result.unknown.length > 12 && " …"}
            </p>
          )}
          <button type="button" className={button} disabled={!result.text} onClick={copy}>{isEs ? "Copiar resultado" : "Copy result"}</button>
          <p role="status" className="text-sm text-text-muted">{copyStatus}</p>
        </div>
      )}

      <button type="button" className={button} disabled={!speechText} onClick={playing ? stop : speak}>
        {playing ? (isEs ? "Detener lectura" : "Stop reading") : (isEs ? "Leer deletreo" : "Read spelling")}
      </button>
      <p role="status" className="text-sm text-text-muted">{speechStatus}</p>

      <details className="rounded-xl border border-border/20 bg-surface/30 p-4">
        <summary className="cursor-pointer rounded text-sm font-medium text-text focus-visible:outline-2 focus-visible:outline-primary">{isEs ? "Tabla de letras" : "Letter chart"}</summary>
        <dl lang={speechLang} className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
          {Object.entries(SPELLING_ALPHABETS[alphabet]).map(([letter, word]) => (
            <div key={letter} className="flex flex-wrap gap-x-2">
              <dt className="font-mono font-semibold text-primary">{letter}</dt>
              <dd>{word}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
