import { describe, expect, it } from "vitest";
import { courseData, puzzleData, validateContent } from "./validate";
import openings from "./openings.json";

describe("contenido original de Chess Clau", () => {
  it("incluye tres cursos por nivel y seis lecciones por curso", () => {
    expect(courseData).toHaveLength(9);
    expect(courseData.every((course) => course.lessons.length === 6)).toBe(true);
  });

  it("tiene posiciones legales y soluciones jugables", () => {
    expect(puzzleData.length).toBeGreaterThanOrEqual(8);
    expect(validateContent()).toEqual([]);
  });

  it("incluye lineas originales de apertura con idea, error y evaluacion", () => {
    expect(openings.length).toBeGreaterThanOrEqual(6);
    expect(openings.every((opening) => opening.idea && opening.commonMistake && opening.quiz.options.length >= 3)).toBe(true);
    expect(openings.every((opening) => opening.quiz.correctIndex < opening.quiz.options.length)).toBe(true);
  });
});