import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { Chess, type Square } from "chess.js";
import { ChessBoard } from "../components/ChessBoard";
import { Icon } from "../components/Icon";
import { isReviewDue, scheduleReview } from "../domain/srs";
import { awardXp, recordPuzzleAttempt } from "../domain/progress";
import type { AcademyProgress } from "../domain/types";
import { playMoveFeedback, vibrateMoveFeedback } from "../domain/feedback";
import { courseData, puzzleData, type CourseLesson, type Puzzle } from "../data/validate";
import openings from "../data/openings.json";

type PracticeMode = "tactics" | "openings" | "endings" | "review";
type Opening = (typeof openings)[number];

interface PracticeViewProps {
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  notify: (message: string) => void;
  onPracticeOpening: (pgn: string) => void;
}

const modeLabels: { id: PracticeMode; title: string; description: string }[] = [
  { id: "tactics", title: "Táctica", description: "Calcula una jugada concreta." },
  { id: "openings", title: "Aperturas", description: "Aprende planes, no solo secuencias." },
  { id: "endings", title: "Finales", description: "Practica posiciones que deciden." },
  { id: "review", title: "Repaso", description: "Vuelve a las ideas a tiempo." },
];

export function PracticeView({ progress, setProgress, notify, onPracticeOpening }: PracticeViewProps) {
  const [mode, setMode] = useState<PracticeMode>("tactics");
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [theme, setTheme] = useState("Todos los temas");
  const [opening, setOpening] = useState<Opening>(openings[0]);

  const allThemes = useMemo(() => ["Todos los temas", ...new Set(puzzleData.map((puzzle) => puzzle.theme))], []);
  const filteredPuzzles = useMemo(
    () => puzzleData.filter((puzzle) => theme === "Todos los temas" || puzzle.theme === theme),
    [theme],
  );
  const currentPuzzle = filteredPuzzles[puzzleIndex % Math.max(1, filteredPuzzles.length)] ?? puzzleData[0];
  const dueCards = progress.reviewCards.filter((card) => isReviewDue(card));
  const dueLesson = dueCards
    .map((card) => ({ card, lesson: courseData.flatMap((course) => course.lessons).find((lesson) => lesson.id === card.id) }))
    .find((item) => item.lesson);
  const dueOpening = dueCards
    .map((card) => ({ card, opening: openings.find((item) => item.id === card.id) }))
    .find((item) => item.opening);

  function nextPuzzle() {
    setPuzzleIndex((index) => (index + 1) % Math.max(1, filteredPuzzles.length));
  }

  function setModeAndReset(next: PracticeMode) {
    setMode(next);
    if (next === "endings") {
      const endgameIndex = puzzleData.findIndex((puzzle) => puzzle.theme === "Finales" || puzzle.theme === "Promocion");
      setTheme("Todos los temas");
      setPuzzleIndex(Math.max(0, endgameIndex));
    }
    if (next === "review") {
      const puzzleCard = dueCards.find((card) => puzzleData.some((puzzle) => puzzle.id === card.id));
      if (puzzleCard) {
        setTheme("Todos los temas");
        const index = puzzleData.findIndex((puzzle) => puzzle.id === puzzleCard.id);
        setPuzzleIndex(Math.max(0, index));
      }
    }
  }

  return (
    <section className="page-section practice-page">
      <div className="page-heading-row">
        <div><p className="page-kicker">ENTRENAMIENTO PERSONAL</p><h1>Practicar</h1><p className="page-lede">Una decisión bien pensada vale más que diez movimientos al azar.</p></div>
        <div className="practice-streak"><Icon name="flame" size={19} /><span><b>{progress.streak}</b> días de racha</span></div>
      </div>

      <div className="practice-tabs" role="tablist" aria-label="Tipo de práctica">
        {modeLabels.map((item) => (
          <button key={item.id} type="button" role="tab" aria-selected={mode === item.id} className={mode === item.id ? "is-active" : ""} onClick={() => setModeAndReset(item.id)}>
            <span>{item.title}</span><small>{item.description}</small>
          </button>
        ))}
      </div>

      {mode === "review" && !dueOpening?.opening && dueLesson?.lesson && (
        <ConceptReview
          key={dueLesson.lesson.id}
          lesson={dueLesson.lesson}
          progress={progress}
          setProgress={setProgress}
          notify={notify}
        />
      )}

      {mode === "review" && dueOpening?.opening && (
        <OpeningExplorer opening={dueOpening.opening} onSelect={setOpening} onPracticeOpening={onPracticeOpening} progress={progress} setProgress={setProgress} notify={notify} reviewMode />
      )}

      {(mode === "tactics" || mode === "endings" || (mode === "review" && !dueLesson?.lesson)) && (
        <PuzzleTrainer
          puzzle={currentPuzzle}
          puzzleNumber={puzzleIndex + 1}
          total={filteredPuzzles.length}
          theme={theme}
          themes={allThemes}
          mode={mode}
          dueCount={dueCards.length}
          progress={progress}
          setProgress={setProgress}
          onThemeChange={(value) => { setTheme(value); setPuzzleIndex(0); }}
          onNext={nextPuzzle}
          notify={notify}
        />
      )}

      {mode === "openings" && (
        <OpeningExplorer opening={opening} onSelect={setOpening} onPracticeOpening={onPracticeOpening} progress={progress} setProgress={setProgress} notify={notify} />
      )}
    </section>
  );
}

function ConceptReview({ lesson, progress, setProgress, notify }: {
  lesson: CourseLesson;
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  notify: (message: string) => void;
}) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = answer === lesson.correctIndex;
  const existing = progress.reviewCards.find((card) => card.id === lesson.id);

  function finish() {
    if (!correct) return;
    setProgress((current) => {
      const next = awardXp(current, 4);
      const card = scheduleReview(next.reviewCards.find((item) => item.id === lesson.id), 5, new Date(), lesson.id);
      return { ...next, reviewCards: [...next.reviewCards.filter((item) => item.id !== lesson.id), card] };
    });
    notify("Concepto repasado. +4 XP");
  }

  return (
    <div className="concept-review-workspace">
      <div className="concept-review-intro"><p className="page-kicker">REPASO ESPACIADO · {lesson.topic.toUpperCase()}</p><h2>Lo que recuerdas, permanece.</h2><p>Has vuelto a esta idea en el momento adecuado. Intenta responder antes de ver la explicación.</p>
        <div className="concept-memory-note"><Icon name="clock" size={16} /><span>Próximo repaso: {existing?.interval ?? 1} día{(existing?.interval ?? 1) === 1 ? "" : "s"} después de responder.</span></div>
      </div>
      <div className="concept-review-question">
        <span className="topic-stamp">{lesson.title}</span>
        <fieldset className="question-block">
          <legend>{lesson.question}</legend>
          <div className="answer-options">
            {lesson.options.map((option, index) => <label key={option} className={`answer-option${answer === index ? " is-selected" : ""}`}>
              <input type="radio" name={`review-${lesson.id}`} checked={answer === index} onChange={() => { setAnswer(index); setChecked(false); }} />
              <span className="answer-option__letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
            </label>)}
          </div>
        </fieldset>
        {checked && <div className={`answer-feedback${correct ? " is-correct" : " is-wrong"}`} role="status"><strong>{correct ? "Idea recordada." : "Revisa esta idea y vuelve a intentarlo."}</strong><p>{lesson.explanation}</p></div>}
        {!checked ? <button className="button button--primary button--wide" type="button" disabled={answer === null} onClick={() => setChecked(true)}>Comprobar recuerdo</button> : correct ? <button className="button button--primary button--wide" type="button" onClick={finish}>Completar repaso <Icon name="check" size={17} /></button> : <button className="button button--quiet button--wide" type="button" onClick={() => { setAnswer(null); setChecked(false); }}>Intentar otra vez</button>}
      </div>
    </div>
  );
}

function PuzzleTrainer({
  puzzle,
  puzzleNumber,
  total,
  theme,
  themes,
  mode,
  dueCount,
  progress,
  setProgress,
  onThemeChange,
  onNext,
  notify,
}: {
  puzzle: Puzzle;
  puzzleNumber: number;
  total: number;
  theme: string;
  themes: string[];
  mode: PracticeMode;
  dueCount: number;
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  onThemeChange: (theme: string) => void;
  onNext: () => void;
  notify: (message: string) => void;
}) {
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [boardKey, setBoardKey] = useState(0);
  const solvedBefore = progress.completedPuzzles.includes(puzzle.id);
  const rate = progress.puzzleStats.attempts ? Math.round((progress.puzzleStats.solved / progress.puzzleStats.attempts) * 100) : 0;
  const sideToMove = new Chess(puzzle.fen).turn() === "w" ? "Blancas" : "Negras";

  function handleMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (feedback === "correct") return;
    const move = `${from}${to}${promotion ?? ""}`;
    const answer = promotion ? move : `${from}${to}${puzzle.solution.length === 5 ? puzzle.solution[4] : ""}`;
    const game = new Chess(puzzle.fen);
    let san = "";
    try {
      const played = game.move({ from, to, promotion: promotion ?? "q" });
      san = played.san;
      playMoveFeedback(progress.settings.sound, played.isCapture());
      vibrateMoveFeedback(progress.settings.vibration);
    } catch {
      setFeedback("wrong");
      return;
    }

    if (answer === puzzle.solution) {
      setFeedback("correct");
      setProgress((current) => {
        const next = recordPuzzleAttempt(current, puzzle.id, puzzle.theme, true);
        const card = scheduleReview(next.reviewCards.find((item) => item.id === puzzle.id), 5, new Date(), puzzle.id);
        return { ...next, reviewCards: [...next.reviewCards.filter((item) => item.id !== puzzle.id), card] };
      });
      if (!solvedBefore) notify("Reto resuelto. +10 XP y repaso programado.");
      return;
    }

    setFeedback("wrong");
    setBoardKey((key) => key + 1);
    setProgress((current) => {
      const next = recordPuzzleAttempt(current, puzzle.id, puzzle.theme, false);
      const card = scheduleReview(next.reviewCards.find((item) => item.id === puzzle.id), 1, new Date(), puzzle.id);
      return { ...next, reviewCards: [...next.reviewCards.filter((item) => item.id !== puzzle.id), card] };
    });
    window.setTimeout(() => {
      setFeedback((current) => current === "wrong" ? null : current);
      setBoardKey((key) => key + 1);
    }, 900);
    void san;
  }

  const showThemeSelect = mode !== "endings" && mode !== "review";
  return (
    <div className="puzzle-workspace">
      <div className="puzzle-board-column">
        <div className="board-topline"><span>{mode === "endings" ? "FINAL DE PEONES" : mode === "review" ? "REPASO ESPACIADO" : `RETO ${String(puzzleNumber).padStart(2, "0")} / ${String(total).padStart(2, "0")}`}</span><span>{puzzle.difficulty.toUpperCase()}</span></div>
        <ChessBoard key={`${puzzle.id}-${boardKey}`} fen={puzzle.fen} label={`Ejercicio: ${puzzle.title}`} interactive={feedback !== "correct"} onMove={handleMove} />
        <div className="puzzle-footline"><span>{sideToMove} juegan</span><span className="puzzle-accuracy"><Icon name="trend" size={15} /> {rate}% de acierto</span></div>
      </div>
      <div className="puzzle-explainer">
        <div className="puzzle-explainer__top">
          <span className="topic-stamp">{puzzle.theme}</span>
          {showThemeSelect && (
            <label className="select-label">TEMA
              <select value={theme} onChange={(event) => onThemeChange(event.target.value)} aria-label="Filtrar puzzles por tema">
                {themes.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          )}
        </div>
        <h2>{mode === "endings" ? "Gana un tiempo decisivo." : mode === "review" ? "Lo que recuerdas, permanece." : puzzle.title}</h2>
        <p className="puzzle-objective">{puzzle.objective}</p>
        {mode === "review" && <p className="review-count"><Icon name="clock" size={16} /> {dueCount} ideas vencidas para repasar.</p>}
        {feedback === "correct" && (
          <div className="answer-feedback is-correct" role="status"><strong>Exacto. Esa es la idea.</strong><p>{puzzle.explanation}</p></div>
        )}
        {feedback === "wrong" && (
          <div className="answer-feedback is-wrong" role="status"><strong>Busca una opción más forzada.</strong><p>Revisa jaques, capturas y amenazas. La posición vuelve a estar lista en un instante.</p></div>
        )}
        {!feedback && <div className="practice-hint"><span className="practice-hint__mark"><Icon name="spark" size={16} /></span><p>Antes de mover, identifica qué amenaza tu rival y qué respuesta le dejarías.</p></div>}
        {feedback === "correct" ? (
          <button className="button button--primary" type="button" onClick={() => { onNext(); setFeedback(null); setBoardKey((key) => key + 1); }}>Siguiente posición <Icon name="arrow" size={18} /></button>
        ) : (
          <button className="text-button hint-button" type="button" onClick={() => notify(puzzle.explanation)}>Mostrar una pista <Icon name="arrow" size={16} /></button>
        )}
        <div className="puzzle-explainer__bottom"><span><Icon name="bookmark" size={15} /> Se guarda en tu lista de repaso</span><span>{solvedBefore ? "Ya lo resolviste" : "Sin prisa"}</span></div>
      </div>
    </div>
  );
}

function OpeningExplorer({ opening, onSelect, onPracticeOpening, progress, setProgress, notify, reviewMode = false }: {
  opening: Opening;
  onSelect: (opening: Opening) => void;
  onPracticeOpening: (pgn: string) => void;
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  notify: (message: string) => void;
  reviewMode?: boolean;
}) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const savedCard = progress.reviewCards.find((card) => card.id === opening.id);
  const due = !savedCard || isReviewDue(savedCard);

  function completeRecall() {
    if (answer !== opening.quiz.correctIndex) return;
    setProgress((current) => {
      const existing = current.reviewCards.find((card) => card.id === opening.id);
      if (existing && !isReviewDue(existing)) return current;
      const next = awardXp(current, 8);
      const card = scheduleReview(existing, 5, new Date(), opening.id);
      return { ...next, reviewCards: [...next.reviewCards.filter((item) => item.id !== opening.id), card] };
    });
    notify(due ? "Idea de apertura repasada. +8 XP" : "Idea revisada.");
  }

  return (
    <div className="opening-explorer">
      <div className="opening-list">
        <div className="opening-list__heading"><span>REPERTORIO INICIAL</span><span>{openings.length} líneas</span></div>
        {openings.map((item) => (
          <button className={`opening-row${opening.id === item.id ? " is-selected" : ""}`} type="button" key={item.id} onClick={() => { onSelect(item); setAnswer(null); setChecked(false); }}>
            <span className="opening-row__eco">{item.eco}</span><span><strong>{item.name}</strong><small>{item.side} · {item.moves.length} momentos</small></span><Icon name="chevron" size={18} />
          </button>
        ))}
      </div>
      <div className="opening-notes">
        <div className="page-kicker">IDEA DE APERTURA · {opening.eco}</div>
        <h2>{opening.name}</h2>
        <div className="opening-line" aria-label="Secuencia principal">
          {opening.moves.map((move, index) => <span key={move}><small>{String(index + 1).padStart(2, "0")}</small>{move}</span>)}
        </div>
        <div className="opening-note-block"><span>EL PLAN</span><p>{opening.idea}</p></div>
        <div className="opening-note-block opening-note-block--warning"><span>ERROR FRECUENTE</span><p>{opening.commonMistake}</p></div>
        <p className="opening-practice"><Icon name="target" size={16} /> {opening.practice}</p>
        <div className="opening-recall">
          <span className="page-kicker">{reviewMode ? "REPASO DE APERTURA" : "COMPRUEBA LA IDEA"}</span>
          <fieldset className="question-block">
            <legend>{opening.quiz.question}</legend>
            <div className="answer-options">
              {opening.quiz.options.map((option, index) => <label key={option} className={`answer-option${answer === index ? " is-selected" : ""}`}>
                <input type="radio" name={`opening-${opening.id}`} checked={answer === index} onChange={() => { setAnswer(index); setChecked(false); }} />
                <span className="answer-option__letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
              </label>)}
            </div>
          </fieldset>
          {checked && <div className={`answer-feedback${answer === opening.quiz.correctIndex ? " is-correct" : " is-wrong"}`} role="status"><strong>{answer === opening.quiz.correctIndex ? "Plan comprendido." : "Vuelve a mirar la idea principal."}</strong><p>{opening.quiz.explanation}</p></div>}
          {!checked ? <button className="button button--primary button--wide" type="button" disabled={answer === null} onClick={() => setChecked(true)}>Comprobar idea</button> : answer === opening.quiz.correctIndex ? <button className="button button--quiet button--wide" type="button" disabled={!due} onClick={completeRecall}>{due ? "Guardar para repaso" : "Idea ya repasada"} <Icon name="check" size={16} /></button> : <button className="button button--quiet button--wide" type="button" onClick={() => { setAnswer(null); setChecked(false); }}>Intentar de nuevo</button>}
        </div>
        <button className="button button--primary" type="button" onClick={() => onPracticeOpening(opening.moves.join(" "))}>Jugar desde esta posición <Icon name="arrow" size={18} /></button>
      </div>
    </div>
  );
}