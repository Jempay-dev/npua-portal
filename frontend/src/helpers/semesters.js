// Helpers for academic years, semesters and years of study (կուրս).
// A semester is written as a key like "2026-2027/1": the academic year, then the term (1 or 2).

import { CURRENT_TERM, CURRENT_YEAR } from "../data/constants.js";

export const semesterKey = (year, term) => `${year}/${term}`;

/** The semester "today" (see CURRENT_YEAR / CURRENT_TERM in data/constants.js), e.g. "2026-2027/1". */
export const CURRENT_SEMESTER = semesterKey(CURRENT_YEAR, CURRENT_TERM);

/** "2026-2027/1" → { year: "2026-2027", term: 1 } */
export function parseSemesterKey(semester) {
  const [year, term] = semester.split("/");
  return { year, term: Number(term) };
}

/** The semester before this one: "2026-2027/1" → "2025-2026/2", "2026-2027/2" → "2026-2027/1". */
export function previousSemester(semester) {
  const { year, term } = parseSemesterKey(semester);
  if (term === 2) return semesterKey(year, 1);
  const startYear = Number(year.slice(0, 4));
  return semesterKey(`${startYear - 1}-${startYear}`, 2);
}

/** Armenian ordinal numbers: 1 → "1-ին", 2 → "2-րդ", 3 → "3-րդ"… */
export const ordinal = (number) => (number === 1 ? "1-ին" : `${number}-րդ`);

export const termLabel = (term) => `${ordinal(term)} կիսամյակ`;

/** "2026-2027/1" → "2026-2027 · 1-ին կիսամյակ" */
export function semesterLabel(semester) {
  const { year, term } = parseSemesterKey(semester);
  return `${year} · ${termLabel(term)}`;
}

/** Which semester of study (1, 2, 3…) a group is in during the given semester. */
export function groupSemesterNumber(group, semester) {
  const { year, term } = parseSemesterKey(semester);
  const startYear = Number(year.slice(0, 4));
  return (startYear - group.admissionYear) * 2 + term;
}

/** Year of study (կուրս: 1, 2, 3…) of a group in the given academic year. */
export function groupStudyYear(group, year) {
  return Number(year.slice(0, 4)) - group.admissionYear + 1;
}

export const studyYearLabel = (studyYear) => `${ordinal(studyYear)} կուրս`;
