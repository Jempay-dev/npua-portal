// Everything about grades lives here: the score of a subject, its letter and points (թվանիշ),
// the semester's ՄՈԳ and the առաջադիմություն category.
// An exam subject: midterm 1 (0–20) + midterm 2 (0–20) + final exam (0–60) = 100. It is passed from 50.
// A ստուգարք (pass/fail) subject is only passed / not passed.

export const MAX_POINTS = { midterm1: 20, midterm2: 20, finalExam: 60 };
export const PASSING_SCORE = 50;

// TEMPORARY scale, guessed from the transcript photo ("B." is copied from the photo as it was).
// Replace it with the official table later; nothing else needs to change.
export const GRADE_SCALE = [
  { minScore: 91, letter: "A", points: 4.0 },
  { minScore: 86, letter: "B.", points: 3.7 },
  { minScore: 81, letter: "B", points: 3.3 },
  { minScore: 76, letter: "B", points: 3.0 },
  { minScore: 71, letter: "B", points: 2.7 },
  { minScore: 61, letter: "C", points: 2.3 },
  { minScore: 56, letter: "D", points: 2.0 },
  { minScore: 50, letter: "E", points: 1.7 },
  { minScore: 0, letter: "F", points: 0 },
];

const isNumber = (value) => typeof value === "number" && !Number.isNaN(value);

/** Total score of one student's exam grades, or null if any part is missing. */
export function totalScore(grades) {
  if (!grades || !isNumber(grades.midterm1) || !isNumber(grades.midterm2) || !isNumber(grades.finalExam)) {
    return null;
  }
  return grades.midterm1 + grades.midterm2 + grades.finalExam;
}

/** { letter, points } for a total score. */
export function gradeForScore(total) {
  return GRADE_SCALE.find((grade) => total >= grade.minScore);
}

/**
 * Result of one student in one subject:
 * { assessment, isComplete, hasPassed, label }, and for exams also { total, letter, points }.
 */
export function subjectResult(subject, grades) {
  if (subject.assessment === "passFail") {
    const isComplete = typeof grades?.hasPassed === "boolean";
    return {
      assessment: "passFail",
      isComplete,
      hasPassed: grades?.hasPassed === true,
      label: isComplete ? (grades.hasPassed ? "S" : "U") : "—",
    };
  }
  const total = totalScore(grades);
  if (total === null) return { assessment: "exam", isComplete: false, hasPassed: false, label: "—" };
  const { letter, points } = gradeForScore(total);
  return {
    assessment: "exam",
    isComplete: true,
    total,
    letter,
    points,
    hasPassed: total >= PASSING_SCORE,
    label: `${letter}(${total})`,
  };
}

/**
 * Semester summary for one student.
 * `results` = [{ subject, result }] for that semester.
 * ՄՈԳ (gpa) = credit-weighted average of grade points; ստուգարք subjects are not counted.
 */
export function semesterSummary(results) {
  const gradedExams = results.filter(({ subject, result }) => subject.assessment === "exam" && result.isComplete);
  const totalCredits = results.reduce((sum, { subject }) => sum + subject.credits, 0);
  const qualityCredits = gradedExams.reduce((sum, { subject }) => sum + subject.credits, 0); // counted in ՄՈԳ
  const weightedScore = gradedExams.reduce((sum, { subject, result }) => sum + subject.credits * result.total, 0);
  const weightedPoints = gradedExams.reduce((sum, { subject, result }) => sum + subject.credits * result.points, 0);

  return {
    totalCredits,
    qualityCredits,
    weightedScore,
    averageScore: qualityCredits ? weightedScore / qualityCredits : 0,
    gpa: qualityCredits ? weightedPoints / qualityCredits : 0,
    progressCategory: progressCategory(results.map(({ result }) => result)),
    hasAcademicDebt: results.some(({ result }) => !result.hasPassed),
  };
}

// Առաջադիմություն categories (to be confirmed with the lecturer).
export const PROGRESS_CATEGORIES = ["Գերազանց", "Լավ և Գերազանց", "Խառը", "Բավարար", "Անբավարար"];

export function progressCategory(results) {
  if (results.length === 0) return "—";
  if (results.some((result) => !result.hasPassed)) return "Անբավարար";

  const letters = results.filter((result) => result.assessment === "exam").map((result) => result.letter[0]);
  if (letters.length === 0) return "Գերազանց";
  if (letters.every((letter) => letter === "A")) return "Գերազանց";
  if (letters.every((letter) => letter === "A" || letter === "B")) return "Լավ և Գերազանց";
  if (letters.every((letter) => letter === "C" || letter === "D" || letter === "E")) return "Բավարար";
  return "Խառը";
}
