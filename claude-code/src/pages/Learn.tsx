import { useState } from "react";
import { Bar, Button, Card, Mascot, PageHeader } from "@/components/ui";
import { StepRunner } from "@/components/Runners";
import { courses, placement, LEVEL_LABEL, type Course, type Lesson } from "@/lib/content";
import { useStore } from "@/lib/store";
import { completeLesson, gradeCard, recordAttempt, setPlacement } from "@/lib/actions";
import { currentStreak, dayKey } from "@/lib/gamification";
import type { Level } from "@/lib/types";
import { cn } from "@/utils/cn";

type View = { t: "home" } | { t: "course"; id: string } | { t: "lesson"; courseId: string; lessonId: string } | { t: "placement" };

export default function Learn() {
  const [view, setView] = useState<View>({ t: "home" });
  if (view.t === "placement") return <Placement onExit={() => setView({ t: "home" })} onOpen={(id) => setView({ t: "course", id })} />;
  if (view.t === "course") return <CourseView course={courses.find((c) => c.id === view.id)!} onBack={() => setView({ t: "home" })} onOpen={(lessonId) => setView({ t: "lesson", courseId: view.id, lessonId })} />;
  if (view.t === "lesson") {
    const course = courses.find((c) => c.id === view.courseId)!;
    const lesson = course.lessons.find((l) => l.id === view.lessonId)!;
    const idx = course.lessons.indexOf(lesson);
    const next = course.lessons[idx + 1];
    return (
      <LessonPlayer
        lesson={lesson}
        onExit={() => setView({ t: "course", id: course.id })}
        onNext={next ? () => setView({ t: "lesson", courseId: course.id, lessonId: next.id }) : undefined}
      />
    );
  }
  return <Home onCourse={(id) => setView({ t: "course", id })} onPlacement={() => setView({ t: "placement" })} />;
}

function Home({ onCourse, onPlacement }: { onCourse: (id: string) => void; onPlacement: () => void }) {
  const progress = useStore((s) => s.progress);
  const goal = useStore((s) => s.settings.dailyGoal);
  const today = progress.dayXp[dayKey(Date.now())] ?? 0;
  const streak = currentStreak(progress);
  const levels: Level[] = ["principiante", "intermedio", "avanzado"];
  return (
    <div>
      <PageHeader title="Aprender" subtitle="Rutas de principiante a avanzado" />
      <Card className="mb-4 flex items-center gap-3">
        <Mascot size={56} mood={today >= goal ? "cheer" : "happy"} />
        <div className="min-w-0 flex-1">
          <p className="font-bold">{today >= goal ? "¡Meta diaria cumplida!" : "Meta diaria"}</p>
          <Bar pct={(today / goal) * 100} label="Progreso de la meta diaria" className="my-1.5" />
          <p className="text-sm text-muted">
            {today}/{goal} XP · racha {streak} {streak === 1 ? "día" : "días"} 🔥
          </p>
        </div>
      </Card>
      {progress.placement ? (
        <Card className="mb-4 border-brand/40 bg-brand/10">
          <p className="text-sm">
            Tu punto de partida recomendado: <b>{LEVEL_LABEL[progress.placement.level]}</b>
          </p>
          <button onClick={onPlacement} className="mt-1 text-sm font-semibold text-brand underline">
            Repetir examen de nivel
          </button>
        </Card>
      ) : (
        <Card className="mb-4 border-accent/50">
          <h2 className="font-extrabold">¿Por dónde empiezo?</h2>
          <p className="mb-3 mt-1 text-sm text-muted">Un examen de 6 preguntas te recomienda tu punto de partida.</p>
          <Button className="w-full" onClick={onPlacement}>
            Hacer el examen de nivel
          </Button>
        </Card>
      )}
      {levels.map((lv) => (
        <section key={lv} className="mb-5" aria-label={LEVEL_LABEL[lv]}>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
            {LEVEL_LABEL[lv]}
            {progress.placement?.level === lv && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs text-black">Recomendado</span>}
          </h2>
          <div className="space-y-2">
            {courses
              .filter((c) => c.level === lv)
              .map((c) => {
                const done = c.lessons.filter((l) => progress.lessons[l.id]).length;
                return (
                  <button key={c.id} onClick={() => onCourse(c.id)} className="w-full rounded-2xl border border-line bg-card p-4 text-left shadow-sm active:scale-[0.99]">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl" aria-hidden>
                        {c.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold">{c.title}</p>
                        <p className="text-sm text-muted">{c.summary}</p>
                        <Bar pct={(done / c.lessons.length) * 100} className="mt-2" label={`Progreso de ${c.title}`} />
                        <p className="mt-1 text-xs text-muted">
                          {done}/{c.lessons.length} lecciones
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}

function CourseView({ course, onBack, onOpen }: { course: Course; onBack: () => void; onOpen: (id: string) => void }) {
  const lessons = useStore((s) => s.progress.lessons);
  return (
    <div>
      <button onClick={onBack} className="mb-2 min-h-10 text-sm font-semibold text-brand">
        ← Cursos
      </button>
      <PageHeader title={`${course.icon} ${course.title}`} subtitle={course.summary} />
      <ol className="space-y-2">
        {course.lessons.map((l, i) => {
          const r = lessons[l.id];
          const locked = i > 0 && !lessons[course.lessons[i - 1].id] && !r && false; // abiertas: sin bloqueo para no frustrar
          return (
            <li key={l.id}>
              <button
                disabled={locked}
                onClick={() => onOpen(l.id)}
                className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-4 text-left shadow-sm active:scale-[0.99]"
              >
                <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-bold", r ? "bg-good text-white" : "bg-brand/15 text-brand")}>{r ? "✓" : l.exam ? "★" : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{l.title}</span>
                  <span className="block text-sm text-muted">{l.exam ? "Evaluación · supera el 70 %" : l.summary}</span>
                </span>
                {r && <span className="text-sm font-bold text-good">{r.score}%</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function LessonPlayer({ lesson, onExit, onNext }: { lesson: Lesson; onExit: () => void; onNext?: () => void }) {
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]); // acierto a la primera por paso interactivo
  const [pending, setPending] = useState<{ ok: boolean; first: boolean } | null>(null);
  const finished = i >= lesson.steps.length;
  const interactive = lesson.steps.filter((s) => s.type !== "text").length;
  const score = interactive ? Math.round((results.filter(Boolean).length / interactive) * 100) : 100;
  const passed = !lesson.exam || score >= 70;

  const advance = () => {
    const step = lesson.steps[i];
    if (step.type !== "text" && pending) {
      setResults((r) => [...r, pending.first]);
      recordAttempt({ kind: "lesson", key: lesson.title, ok: pending.first });
      gradeCard(`${lesson.id}:${i}`, "concept", pending.ok ? (pending.first ? 5 : 3) : 1);
    }
    setPending(null);
    const ni = i + 1;
    setI(ni);
    if (ni >= lesson.steps.length) {
      const total = lesson.steps.filter((s) => s.type !== "text").length;
      const good = results.filter(Boolean).length + (step.type !== "text" && pending?.first ? 1 : 0);
      const sc = total ? Math.round((good / total) * 100) : 100;
      if (!lesson.exam || sc >= 70) completeLesson(lesson.id, sc, !!lesson.exam);
    }
  };

  if (finished) {
    return (
      <div className="space-y-4 text-center">
        <Mascot size={96} mood={passed ? "cheer" : "sad"} />
        <h1 className="text-2xl font-extrabold">{passed ? (lesson.exam ? "¡Evaluación superada!" : "¡Lección completada!") : "Casi lo logras"}</h1>
        <p className="text-muted">
          Acertaste <b>{score}%</b> a la primera. {passed ? "Los conceptos nuevos se añadieron a tu repaso espaciado." : "Necesitas un 70 % para superar la evaluación. Repasa el curso e inténtalo de nuevo."}
        </p>
        <div className="flex flex-col gap-2">
          {passed && onNext && <Button onClick={onNext}>Siguiente lección</Button>}
          {!passed && <Button onClick={() => { setI(0); setResults([]); }}>Repetir evaluación</Button>}
          <Button variant="ghost" onClick={onExit}>
            Volver al curso
          </Button>
        </div>
      </div>
    );
  }
  const step = lesson.steps[i];
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <button onClick={onExit} aria-label="Salir de la lección" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-lg">
          ✕
        </button>
        <Bar pct={(i / lesson.steps.length) * 100} label="Progreso de la lección" className="flex-1" />
      </div>
      <StepRunner key={`${lesson.id}-${i}`} step={step} onResult={(ok, first) => setPending({ ok, first })} onNext={advance} nextLabel={i === lesson.steps.length - 1 ? "Terminar" : "Continuar"} />
    </div>
  );
}

function Placement({ onExit, onOpen }: { onExit: () => void; onOpen: (courseId: string) => void }) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<Level | null>(null);

  const next = () => {
    const sc = score + (pending ? 1 : 0);
    setPending(false);
    if (i + 1 >= placement.length) {
      const lv: Level = sc <= 2 ? "principiante" : sc <= 4 ? "intermedio" : "avanzado";
      setScore(sc);
      setPlacement(lv);
      setDone(lv);
    } else {
      setScore(sc);
      setI(i + 1);
    }
  };

  if (done) {
    const c = courses.find((x) => x.level === done)!;
    return (
      <div className="space-y-4 text-center">
        <Mascot size={96} mood="cheer" />
        <h1 className="text-2xl font-extrabold">Nivel recomendado: {LEVEL_LABEL[done]}</h1>
        <p className="text-muted">
          Respondiste {score} de {placement.length} a la primera. Te sugerimos empezar por «{c.title}». Puedes cambiar de curso cuando quieras.
        </p>
        <Button className="w-full" onClick={() => onOpen(c.id)}>
          Ir al curso
        </Button>
        <Button variant="ghost" className="w-full" onClick={onExit}>
          Ver todos los cursos
        </Button>
      </div>
    );
  }
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <button onClick={onExit} aria-label="Salir del examen" className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-lg">
          ✕
        </button>
        <Bar pct={(i / placement.length) * 100} label="Progreso del examen" className="flex-1" />
      </div>
      <StepRunner key={i} step={placement[i]} onResult={(_ok, first) => setPending(first)} onNext={next} nextLabel={i + 1 === placement.length ? "Ver resultado" : "Siguiente"} />
    </div>
  );
}
