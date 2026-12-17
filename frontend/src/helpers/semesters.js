// Helpers for academic years, semesters and years of study (կուրս).
// A semester is written as a key like "2026-2027/1": the academic year, then the term (1 or 2).

export const semesterKey = (year, term) => `${year}/${term}`;

/** "2026-2027/1" → { year: "2026-2027", term: 1 } */
export function parseSemesterKey(semester) {
  const [year, term] = semester.split("/");
  return { year, term: Number(term) };
}

export const termLabel = (term) => (term === 1 ? "1-ին կիսամյակ" : "2-րդ կիսամյակ");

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

export const studyYearLabel = (studyYear) => (studyYear === 1 ? "1-ին կուրս" : `${studyYear}-րդ կուրս`);
