import { Chess } from "chess.js";
import courses from "./courses.json";
import puzzles from "./puzzles.json";

export interface CourseLesson {
  id: string;
  title: string;
  topic: string;
  objective: string;
  idea: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  fen?: string;
  bestMove?: string;
  positionPrompt?: string;
}

export interface Course {
  id: string;
  level: string;
  title: string;
  subtitle: string;
  minutes: number;
  lessons: CourseLesson[];
}

export interface Puzzle {
  id: string;
  title: string;
  theme: string;
  difficulty: string;
  fen: string;
  solution: string;
  explanation: string;
  objective: string;
}

export const courseData = courses as Course[];
export const puzzleData = puzzles as Puzzle[];

export function applyUciMove(game: Chess, uci: string): void {
  const match = uci.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
  if (!match) throw new Error(`Jugada UCI inválida: ${uci}`);
  const move = game.move({ from: match[1], to: match[2], promotion: match[3] });
  if (!move) throw new Error(`Jugada ilegal ${uci} en ${game.fen()}`);
}

export function validateContent(): string[] {
  const errors: string[] = [];
  if (courseData.length !== 9) errors.push(`Se esperaban 9 cursos; hay ${courseData.length}`);
  const expectedLevels = ["Principiante", "Intermedio", "Avanzado"];
  for (const level of expectedLevels) {
    const count = courseData.filter((course) => course.level === level).length;
    if (count !== 3) errors.push(`${level}: se esperaban 3 cursos; hay ${count}`);
  }

  for (const course of courseData) {
    if (course.lessons.length < 6 || course.lessons.length > 10) {
      errors.push(`${course.id}: debe tener entre 6 y 10 lecciones`);
    }
    for (const lesson of course.lessons) {
      if (!lesson.title || !lesson.explanation || !lesson.question) errors.push(`${lesson.id}: falta contenido didáctico`);
      if (lesson.options.length < 2 || lesson.correctIndex < 0 || lesson.correctIndex >= lesson.options.length) {
        errors.push(`${lesson.id}: respuesta de evaluación inválida`);
      }
      if (lesson.fen && lesson.bestMove) {
        try {
          applyUciMove(new Chess(lesson.fen), lesson.bestMove);
        } catch (error) {
          errors.push(`${lesson.id}: ${error instanceof Error ? error.message : "jugada de lección inválida"}`);
        }
      }
    }
  }

  for (const puzzle of puzzleData) {
    try {
      const game = new Chess(puzzle.fen);
      applyUciMove(game, puzzle.solution);
      if (puzzle.theme === "Mate en una" && !game.isCheckmate()) {
        errors.push(`${puzzle.id}: la solución no termina en jaque mate`);
      }
    } catch (error) {
      errors.push(`${puzzle.id}: ${error instanceof Error ? error.message : "posición inválida"}`);
    }
  }
  return errors;
}