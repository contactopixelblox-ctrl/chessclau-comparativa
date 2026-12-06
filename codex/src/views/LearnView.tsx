import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { awardXp, markLessonComplete } from "../domain/progress";
import { scheduleReview } from "../domain/srs";
import type { AcademyProgress } from "../domain/types";
import { courseData, type Course, type CourseLesson } from "../data/validate";
import { Icon } from "../components/Icon";
import { ChessBoard } from "../components/ChessBoard";
import type { Square } from "chess.js";

type LevelFilter = "Todos" | "Principiante" | "Intermedio" | "Avanzado";

interface LearnViewProps {
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  notify: (message: string) => void;
}

const levels: LevelFilter[] = ["Todos", "Principiante", "Intermedio", "Avanzado"];
const placementLessons = [courseData[0].lessons[1], courseData[1].lessons[0], courseData[2].lessons[0], courseData[3].lessons[1], courseData[6].lessons[0]];

function completedInCourse(course: Course, progress: AcademyProgress): number {
  return course.lessons.filter((lesson) => progress.completedLessons.includes(lesson.id)).length;
}

export function LearnView({ progress, setProgress, notify }: LearnViewProps) {
  const [level, setLevel] = useState<LevelFilter>("Todos");
  const [course, setCourse] = useState<Course | null>(null);
  const [lessonIndex, setLessonIndex] = useState<number | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [positionSolved, setPositionSolved] = useState(false);
  const [positionFeedback, setPositionFeedback] = useState("");
  const [positionKey, setPositionKey] = useState(0);
  const [examMode, setExamMode] = useState(false);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examResult, setExamResult] = useState<number | null>(null);
  const [placementMode, setPlacementMode] = useState(false);
  const [placementAnswers, setPlacementAnswers] = useState<Record<number, number>>({});
  const [placementResult, setPlacementResult] = useState<string | null>(null);

  const filteredCourses = useMemo(
    () => courseData.filter((item) => level === "Todos" || item.level === level),
    [level],
  );

  function openCourse(item: Course) {
    setCourse(item);
    setLessonIndex(null);
    setAnswer(null);
    setChecked(false);
    setPositionSolved(false);
    setPositionFeedback("");
    setPositionKey((key) => key + 1);
    setExamMode(false);
    setExamResult(null);
  }

  function openLesson(index: number) {
    setLessonIndex(index);
    setAnswer(null);
    setChecked(false);
  }

  function completeLesson(lesson: CourseLesson) {
    if (!course || answer !== lesson.correctIndex || (lesson.bestMove && !positionSolved)) return;
    setProgress((current) => {
      const next = markLessonComplete(current, lesson.id);
      const card = scheduleReview(next.reviewCards.find((item) => item.id === lesson.id), 5, new Date(), lesson.id);
      return { ...next, reviewCards: [...next.reviewCards.filter((item) => item.id !== lesson.id), card] };
    });
    notify("Lección completada. Idea guardada para el próximo repaso.");
    if (lessonIndex !== null && lessonIndex < course.lessons.length - 1) {
      openLesson(lessonIndex + 1);
    } else {
      setLessonIndex(null);
    }
  }

  function tryLessonPosition(lesson: CourseLesson, from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (!lesson.bestMove) return;
    const played = `${from}${to}${promotion ?? ""}`;
    if (played === lesson.bestMove) {
      setPositionSolved(true);
      setPositionFeedback("Correcto. El jaque obliga al rey y deja la dama bajo ataque.");
    } else {
      setPositionFeedback("Esa jugada no crea la doble amenaza. Busca un jaque de caballo.");
      setPositionKey((key) => key + 1);
      window.setTimeout(() => setPositionFeedback(""), 1200);
    }
  }

  function submitExam() {
    if (!course) return;
    const score = course.lessons.reduce((total, lesson, index) => total + (examAnswers[index] === lesson.correctIndex ? 1 : 0), 0);
    setExamResult(score);
    if (score >= 5 && !progress.completedCourses.includes(course.id)) {
      setProgress((current) => ({
        ...awardXp(current, 40),
        completedCourses: [...current.completedCourses, course.id],
      }));
      notify("Módulo aprobado: +40 XP");
    }
  }

  function startPlacement() {
    setPlacementMode(true);
    setPlacementAnswers({});
    setPlacementResult(null);
  }

  function submitPlacement() {
    const score = placementLessons.reduce((total, lesson, index) => total + (placementAnswers[index] === lesson.correctIndex ? 1 : 0), 0);
    const recommendation = score <= 2 ? "Principiante" : score <= 3 ? "Intermedio" : "Avanzado";
    setPlacementResult(recommendation);
  }

  if (placementMode) {
    const placementScore = placementResult
      ? placementLessons.reduce((total, lesson, index) => total + (placementAnswers[index] === lesson.correctIndex ? 1 : 0), 0)
      : null;
    return (
      <section className="page-section lesson-page">
        <button className="text-button back-link" type="button" onClick={() => setPlacementMode(false)}><Icon name="back" size={17} /> Volver a las rutas</button>
        <div className="page-kicker">ORIENTACIÓN INICIAL · 5 PREGUNTAS</div>
        <h1>Encuentra tu punto de partida</h1>
        <p className="page-lede">No es un examen de torneo. Solo nos ayuda a recomendar una ruta que tenga sentido para ti.</p>
        {placementResult ? (
          <div className="result-panel">
            <span className="result-panel__eyebrow">RECOMENDACIÓN PERSONAL</span>
            <h2>Empieza por {placementResult.toLowerCase()}.</h2>
            <p>Respondiste bien {placementScore} de 5 preguntas. Puedes cambiar de ruta cuando quieras.</p>
            <button className="button button--primary" type="button" onClick={() => { setLevel(placementResult as LevelFilter); setPlacementMode(false); }}>
              Ver ruta recomendada <Icon name="arrow" size={18} />
            </button>
          </div>
        ) : (
          <div className="question-stack">
            {placementLessons.map((lesson, index) => (
              <QuestionBlock
                key={lesson.id}
                number={index + 1}
                lesson={lesson}
                value={placementAnswers[index] ?? null}
                onChange={(value) => setPlacementAnswers((current) => ({ ...current, [index]: value }))}
              />
            ))}
            <button className="button button--primary" type="button" disabled={Object.keys(placementAnswers).length < placementLessons.length} onClick={submitPlacement}>
              Ver mi recomendación <Icon name="arrow" size={18} />
            </button>
          </div>
        )}
      </section>
    );
  }

  if (course && examMode) {
    const allAnswered = Object.keys(examAnswers).length === course.lessons.length;
    return (
      <section className="page-section lesson-page">
        <button className="text-button back-link" type="button" onClick={() => { setExamMode(false); setExamResult(null); }}><Icon name="back" size={17} /> Volver al módulo</button>
        <div className="page-kicker">EVALUACIÓN DE MÓDULO · {course.level.toUpperCase()}</div>
        <h1>{course.title}</h1>
        <p className="page-lede">Seis decisiones. Necesitas cinco aciertos para completar el módulo.</p>
        {examResult !== null ? (
          <div className="result-panel">
            <span className="result-panel__eyebrow">RESULTADO</span>
            <h2>{examResult >= 5 ? "Módulo aprobado." : "Una vuelta más te hará bien."}</h2>
            <p>Tu resultado: {examResult} de 6. {examResult >= 5 ? "Ya puedes llevar estas ideas a una partida." : "Repasa las lecciones y vuelve a intentarlo."}</p>
            <button className="button button--primary" type="button" onClick={() => { setExamMode(false); setExamResult(null); }}>
              {examResult >= 5 ? "Volver a la academia" : "Repasar el módulo"} <Icon name="arrow" size={18} />
            </button>
          </div>
        ) : (
          <div className="question-stack">
            {course.lessons.map((lesson, index) => (
              <QuestionBlock
                key={lesson.id}
                number={index + 1}
                lesson={lesson}
                value={examAnswers[index] ?? null}
                onChange={(value) => setExamAnswers((current) => ({ ...current, [index]: value }))}
              />
            ))}
            <button className="button button--primary" type="button" disabled={!allAnswered} onClick={submitExam}>
              Corregir evaluación <Icon name="arrow" size={18} />
            </button>
          </div>
        )}
      </section>
    );
  }

  if (course && lessonIndex !== null) {
    const lesson = course.lessons[lessonIndex];
    const alreadyDone = progress.completedLessons.includes(lesson.id);
    const correct = answer === lesson.correctIndex;
    return (
      <section className="page-section lesson-page">
        <button className="text-button back-link" type="button" onClick={() => setLessonIndex(null)}><Icon name="back" size={17} /> {course.title}</button>
        <div className="lesson-progress-head">
          <div>
            <div className="page-kicker">{course.level.toUpperCase()} · LECCIÓN {lessonIndex + 1} DE {course.lessons.length}</div>
            <h1>{lesson.title}</h1>
          </div>
          <span className="lesson-topic">{lesson.topic}</span>
        </div>
        <div className="lesson-progress-track" aria-label={`${completedInCourse(course, progress)} de ${course.lessons.length} lecciones completadas`}>
          <span style={{ width: `${(completedInCourse(course, progress) / course.lessons.length) * 100}%` }} />
        </div>
        <div className="lesson-content">
          <div className="lesson-copy">
            <div className="lesson-idea-mark"><Icon name="spark" size={19} /></div>
            <p className="lesson-copy__label">LA IDEA CLAVE</p>
            <h2>{lesson.idea}</h2>
            <p className="lesson-copy__body">{lesson.objective}</p>
            <div className="why-note"><strong>Por qué importa</strong><p>{lesson.explanation}</p></div>
            {lesson.fen && lesson.bestMove && (
              <div className="lesson-position">
                <div className="lesson-position__heading"><span>PRUEBA EN EL TABLERO</span><small>{lesson.positionPrompt}</small></div>
                <ChessBoard key={`${lesson.id}-${positionKey}`} fen={lesson.fen} interactive={!positionSolved} label={`Ejercicio de la lección: ${lesson.title}`} onMove={(from, to, promotion) => tryLessonPosition(lesson, from, to, promotion)} />
                {positionFeedback && <p className={`position-feedback${positionSolved ? " is-solved" : ""}`} role="status">{positionFeedback}</p>}
              </div>
            )}
          </div>
          <div className="lesson-check">
            <div className="lesson-check__heading"><span>COMPRUEBA LO QUE ENTENDISTE</span><span>{lessonIndex + 1} / {course.lessons.length}</span></div>
            <QuestionBlock
              number={lessonIndex + 1}
              lesson={lesson}
              value={answer}
              onChange={(value) => { setAnswer(value); setChecked(false); }}
              compact
            />
            {checked && (
              <div className={`answer-feedback${correct ? " is-correct" : " is-wrong"}`} role="status">
                <strong>{correct ? "Bien visto." : "Todavía no."}</strong>
                <p>{lesson.explanation}</p>
              </div>
            )}
            {!checked ? (
              <button className="button button--primary button--wide" type="button" disabled={answer === null} onClick={() => setChecked(true)}>Comprobar respuesta</button>
            ) : correct ? (
              <button className="button button--primary button--wide" type="button" disabled={Boolean(lesson.bestMove && !positionSolved)} onClick={() => completeLesson(lesson)}>
                {alreadyDone ? "Continuar" : "Completar lección"} <Icon name="arrow" size={18} />
              </button>
            ) : (
              <button className="button button--quiet button--wide" type="button" onClick={() => { setChecked(false); setAnswer(null); }}>Intentar de nuevo</button>
            )}
          </div>
        </div>
        {alreadyDone && <p className="inline-note"><Icon name="check" size={16} /> Lección ya completada. Puedes repetirla sin perder tu progreso.</p>}
      </section>
    );
  }

  if (course) {
    const done = completedInCourse(course, progress);
    const allDone = done === course.lessons.length;
    return (
      <section className="page-section course-page">
        <button className="text-button back-link" type="button" onClick={() => setCourse(null)}><Icon name="back" size={17} /> Todas las rutas</button>
        <div className="page-kicker">RUTA {course.level.toUpperCase()} · {course.minutes} MIN</div>
        <h1>{course.title}</h1>
        <p className="page-lede">{course.subtitle}</p>
        <div className="course-summary-line">
          <span>{done} de {course.lessons.length} lecciones</span>
          <div className="thin-progress"><span style={{ width: `${(done / course.lessons.length) * 100}%` }} /></div>
          {progress.completedCourses.includes(course.id) && <span className="course-passed"><Icon name="check" size={14} /> Aprobado</span>}
        </div>
        <div className="lesson-list" aria-label="Lecciones del curso">
          {course.lessons.map((lesson, index) => {
            const complete = progress.completedLessons.includes(lesson.id);
            return (
              <button className="lesson-list-row" type="button" key={lesson.id} onClick={() => openLesson(index)}>
                <span className={`lesson-number${complete ? " is-done" : ""}`}>{complete ? <Icon name="check" size={17} /> : String(index + 1).padStart(2, "0")}</span>
                <span className="lesson-list-row__copy"><strong>{lesson.title}</strong><small>{lesson.topic} · 4 min</small></span>
                <Icon name="chevron" size={19} />
              </button>
            );
          })}
        </div>
        <div className="assessment-row">
          <div className="assessment-row__icon"><Icon name="target" size={19} /></div>
          <div><strong>Evaluación del módulo</strong><p>{allDone ? "Seis preguntas para consolidar las ideas." : `Completa ${course.lessons.length - done} lecciones antes de rendirla.`}</p></div>
          <button className="button button--outline" type="button" disabled={!allDone} onClick={() => { setExamMode(true); setExamAnswers({}); setExamResult(null); }}>
            {progress.completedCourses.includes(course.id) ? "Repetir" : "Evaluar"}
          </button>
        </div>
      </section>
    );
  }

  const nextCourse = courseData.find((item) => completedInCourse(item, progress) < item.lessons.length) ?? courseData[0];
  const nextLesson = nextCourse.lessons.findIndex((lesson) => !progress.completedLessons.includes(lesson.id));
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const dailyXp = progress.dailyXp[todayKey] ?? 0;
  const dailyProgress = Math.min(100, (dailyXp / progress.settings.dailyGoal) * 100);

  return (
    <section className="page-section learn-home">
      <div className="learn-hero">
        <div className="learn-hero__copy">
          <p className="learn-hero__eyebrow">ACADEMIA GRATUITA · EN ESPAÑOL</p>
          <h1>Chess <span>Clau</span></h1>
          <p className="learn-hero__lead">Aprende a jugar con ideas claras. Una jugada, un porqué, un paso adelante.</p>
          <button className="button button--light" type="button" onClick={() => { setCourse(nextCourse); openLesson(Math.max(0, nextLesson)); }}>
            {progress.completedLessons.length ? "Continuar mi ruta" : "Empezar por lo esencial"}<Icon name="arrow" size={18} />
          </button>
        </div>
        <div className="learn-hero__art" aria-hidden="true">
          <div className="hero-board-mini"><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
          <div className="hero-knight"><svg viewBox="0 0 64 64"><path d="M13 54h38v5H13zM18 49h28l3 5H15zM17 48c2-7 1-12-2-18 6-2 10-7 12-15l-6-6c9-1 17 2 21 9l7 13c2 5 1 11-1 17z" /><path d="m14.7 15.8 3.4-5 3.8 3.5-2.2 4.8-4.4.9z" fill="var(--brand-accent)" /><circle cx="35" cy="19" r="1.6" fill="var(--brand-paper)" /></svg></div>
        </div>
      </div>

      <div className="daily-goal-line">
        <div className="daily-goal-line__label"><span className="daily-goal-line__icon"><Icon name="target" size={18} /></span><div><strong>Meta de hoy</strong><small>{dailyXp} de {progress.settings.dailyGoal} XP</small></div></div>
        <div className="daily-goal-track" role="progressbar" aria-label="Progreso de la meta diaria" aria-valuenow={dailyXp} aria-valuemin={0} aria-valuemax={progress.settings.dailyGoal}><span style={{ width: `${dailyProgress}%` }} /></div>
        <button className="text-button placement-link" type="button" onClick={startPlacement}>Evaluar mi nivel <Icon name="arrow" size={16} /></button>
      </div>

      <div className="course-path-heading">
        <div><p className="page-kicker">RUTAS DE APRENDIZAJE</p><h2>Tu siguiente idea empieza aquí.</h2></div>
        <div className="level-tabs" role="tablist" aria-label="Filtrar por nivel">
          {levels.map((item) => <button key={item} className={level === item ? "is-active" : ""} type="button" role="tab" aria-selected={level === item} onClick={() => setLevel(item)}>{item}</button>)}
        </div>
      </div>

      <div className="course-path-list">
        {filteredCourses.map((item) => {
          const count = completedInCourse(item, progress);
          const passed = progress.completedCourses.includes(item.id);
          return (
            <button className="course-row" key={item.id} type="button" onClick={() => openCourse(item)}>
              <span className={`course-row__level level-${item.level.toLowerCase()}`}>{item.level === "Principiante" ? "01" : item.level === "Intermedio" ? "02" : "03"}</span>
              <span className="course-row__copy"><span className="course-row__eyebrow">{item.level.toUpperCase()} · {item.minutes} MIN</span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
              <span className="course-row__progress"><span>{passed ? "Aprobado" : `${count}/${item.lessons.length} lecciones`}</span><span className="thin-progress"><span style={{ width: `${passed ? 100 : (count / item.lessons.length) * 100}%` }} /></span></span>
              <Icon name="arrow" size={20} />
            </button>
          );
        })}
      </div>
      <p className="learn-footnote"><Icon name="spark" size={15} /> Cada acierto suma experiencia; tu progreso se guarda solo en este dispositivo.</p>
    </section>
  );
}

function QuestionBlock({
  number,
  lesson,
  value,
  onChange,
  compact = false,
}: {
  number: number;
  lesson: CourseLesson;
  value: number | null;
  onChange: (value: number) => void;
  compact?: boolean;
}) {
  return (
    <fieldset className={`question-block${compact ? " question-block--compact" : ""}`}>
      <legend><span className="question-number">{String(number).padStart(2, "0")}</span>{lesson.question}</legend>
      <div className="answer-options">
        {lesson.options.map((option, index) => (
          <label key={option} className={`answer-option${value === index ? " is-selected" : ""}`}>
            <input type="radio" name={`question-${lesson.id}-${number}`} value={index} checked={value === index} onChange={() => onChange(index)} />
            <span className="answer-option__letter">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}