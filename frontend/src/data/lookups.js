// Read helpers that join the collections together.
// Every function takes `data` (from useDatabase()) as the first argument.

import { COMMISSION_LABEL } from "./constants.js";
import { subjectResult, semesterSummary } from "../rules/grading.js";
import { parseSemesterKey } from "../helpers/semesters.js";
import { fullName } from "../helpers/format.js";

export const findById = (list, id) => list.find((item) => item.id === id);

export const specialtyOfGroup = (data, group) => findById(data.specialties, group?.specialtyId);

/** A group belongs to the ամբիոն that runs its specialty (groups don't store it themselves). */
export const departmentOfGroup = (data, group) =>
  findById(data.departments, specialtyOfGroup(data, group)?.departmentId);

const nameOrder = (a, b) => a.lastName.localeCompare(b.lastName, "hy") || a.firstName.localeCompare(b.firstName, "hy");

const subjectOrder = (a, b) => a.name.localeCompare(b.name, "hy");

/** Students of a group in alphabetical order. */
export const studentsOfGroup = (data, groupId) => data.students.filter((s) => s.groupId === groupId).sort(nameOrder);

export const teachersOfDepartment = (data, departmentId) =>
  data.users.filter((u) => u.type === "department" && u.departmentId === departmentId);

export const specialtiesOfDepartment = (data, departmentId) =>
  data.specialties.filter((s) => s.departmentId === departmentId);

export const departmentLedBy = (data, user) => data.departments.find((d) => d.headId === user?.id) ?? null;

/* ---------- Ինստիտուտներ ---------- */

export const instituteIdOfDepartment = (data, departmentId) =>
  findById(data.departments, departmentId)?.instituteId ?? null;

/** The short name ("ՏՀՏԷ") of the ինստիտուտ an ամբիոն belongs to — for table columns and cards.
 *  Full names are long, so they are used only in filters and titles. */
export const instituteShortNameOf = (data, department) =>
  findById(data.institutes, department?.instituteId)?.shortName ?? "—";

/** The ինստիտուտ a signed-in user belongs to (null for the Ուսումնական մաս). */
export function instituteIdOfUser(data, user) {
  if (!user || user.type === "rector") return null;
  if (user.type === "dean") return user.instituteId;
  if (user.type === "student") {
    const group = findById(data.groups, findById(data.students, user.studentId)?.groupId);
    return departmentOfGroup(data, group)?.instituteId ?? null;
  }
  return instituteIdOfDepartment(data, user.departmentId);
}

/**
 * Only the part of the database that belongs to one ինստիտուտ.
 * This is the one rule that keeps ինստիտուտներ apart: դեկանատ, ամբիոն and student pages read
 * through it (see useVisibleData), so they never see another ինստիտուտ's data.
 * Rooms: the ինստիտուտ's own plus the university-wide ones. Schedule: only its own groups' exams.
 */
export function dataOfInstitute(data, instituteId) {
  const departments = data.departments.filter((d) => d.instituteId === instituteId);
  const departmentIds = new Set(departments.map((d) => d.id));
  const specialties = data.specialties.filter((s) => departmentIds.has(s.departmentId));
  const specialtyIds = new Set(specialties.map((s) => s.id));
  const groups = data.groups.filter((g) => specialtyIds.has(g.specialtyId));
  const groupIds = new Set(groups.map((g) => g.id));
  const students = data.students.filter((s) => groupIds.has(s.groupId));
  const studentIds = new Set(students.map((s) => s.id));
  const assignments = data.assignments.filter((a) => groupIds.has(a.groupId));
  const assignmentIds = new Set(assignments.map((a) => a.id));

  const ownsUser = (u) =>
    (u.type === "dean" && u.instituteId === instituteId) ||
    (u.type === "department" && departmentIds.has(u.departmentId)) ||
    (u.type === "student" && studentIds.has(u.studentId));

  return {
    ...data,
    institutes: data.institutes.filter((i) => i.id === instituteId),
    departments,
    specialties,
    groups,
    students,
    assignments,
    subjects: data.subjects.filter((s) => departmentIds.has(s.departmentId)),
    curriculum: data.curriculum.filter((c) => specialtyIds.has(c.specialtyId)),
    sheets: data.sheets.filter((s) => assignmentIds.has(s.assignmentId)),
    users: data.users.filter(ownsUser),
    rooms: data.rooms.filter((r) => !r.instituteId || r.instituteId === instituteId),
    schedule: {
      ...data.schedule,
      items: data.schedule.items.filter((i) => groupIds.has(i.groupId)),
      unplaced: (data.schedule.unplaced ?? []).filter((i) => groupIds.has(i.groupId)),
    },
  };
}

/* ---------- Subjects & curriculum ---------- */

/** The plan entry (semester, credits, type) of a subject inside a specialty. */
export const studyPlanRow = (data, specialtyId, subjectId) =>
  data.curriculum.find((c) => c.specialtyId === specialtyId && c.subjectId === subjectId);

/**
 * A subject as a group studies it: name + ամբիոն from the subject,
 * credits + type + semester from the group's specialty plan.
 */
export function subjectWithPlan(data, assignment) {
  const group = findById(data.groups, assignment.groupId);
  const subject = findById(data.subjects, assignment.subjectId);
  const plan = studyPlanRow(data, group?.specialtyId, subject.id);
  return { ...subject, credits: plan?.credits ?? 0, type: plan?.type ?? "exam", semesterNo: plan?.semesterNo };
}

/* ---------- Responsible teachers ---------- */

/** Ids of everyone responsible for a subject (the whole ամբիոն for a Հանձնաժողով). */
export function responsibleTeacherIds(data, assignment) {
  if (!assignment.commission) return assignment.responsibleIds;
  const subject = findById(data.subjects, assignment.subjectId);
  return teachersOfDepartment(data, subject.departmentId).map((t) => t.id);
}

/** "Հանձնաժողով" or the names, comma separated. */
export function responsibleTeachersText(data, assignment) {
  if (assignment.commission) return COMMISSION_LABEL;
  return assignment.responsibleIds.map((id) => fullName(findById(data.users, id))).join(", ") || "—";
}

/* ---------- Exam schedule ---------- */

/** Every final exam of a semester, in the shape the schedule generator expects. */
export function finalExamsOfSemester(data, semester) {
  return data.assignments
    .filter((a) => a.semester === semester)
    .map((a) => ({ assignment: a, subject: subjectWithPlan(data, a) }))
    .filter(({ subject }) => subject.type === "exam") // ստուգարքները չեն մտնում
    .map(({ assignment, subject }) => ({
      groupId: assignment.groupId,
      subjectId: subject.id,
      departmentId: subject.departmentId,
      instituteId: instituteIdOfDepartment(data, subject.departmentId),
      commission: assignment.commission,
      examinerIds: assignment.commission ? [] : assignment.responsibleIds,
      size: studentsOfGroup(data, assignment.groupId).length,
    }));
}

/** "Հանձնաժողով" or the examiners' names. */
export const examinersText = (data, exam) =>
  exam.commission ? COMMISSION_LABEL : exam.examinerIds.map((id) => fullName(findById(data.users, id))).join(", ");

/* ---------- Grade sheets ---------- */

export const gradeSheetOf = (data, assignmentId) => data.sheets.find((s) => s.assignmentId === assignmentId);

/** A sheet together with everything it refers to. */
export function gradeSheetDetails(data, sheet) {
  const assignment = findById(data.assignments, sheet.assignmentId);
  const group = findById(data.groups, assignment.groupId);
  const subject = subjectWithPlan(data, assignment);
  return {
    sheet,
    assignment,
    group,
    subject,
    department: findById(data.departments, subject.departmentId),
    responsibleIds: responsibleTeacherIds(data, assignment),
    responsibleTeachersText: responsibleTeachersText(data, assignment),
    students: studentsOfGroup(data, group.id),
  };
}

/* ---------- Results ---------- */

/** Approved results of one group in one semester: { subjects, rows: [{ student, results, summary }] } */
export function groupProgress(data, groupId, semester) {
  const courses = data.assignments
    .filter((a) => a.groupId === groupId && a.semester === semester)
    .map((a) => ({ subject: subjectWithPlan(data, a), sheet: gradeSheetOf(data, a.id) }))
    .sort((a, b) => subjectOrder(a.subject, b.subject));

  const rows = studentsOfGroup(data, groupId).map((student) => {
    const results = courses.map(({ subject, sheet }) => ({
      subject,
      result: sheet?.status === "approved" ? subjectResult(subject, sheet.rows[student.id]) : null,
    }));
    const approved = results.filter((r) => r.result);
    return { student, results, summary: approved.length ? semesterSummary(approved) : null };
  });

  return { subjects: courses.map((c) => c.subject), rows };
}

/** Every approved subject of one student, grouped by semester (oldest first). */
export function studentTranscript(data, studentId) {
  const student = findById(data.students, studentId);
  const semesters = {};

  for (const assignment of data.assignments.filter((a) => a.groupId === student.groupId)) {
    const sheet = gradeSheetOf(data, assignment.id);
    if (sheet?.status !== "approved") continue;
    const subject = subjectWithPlan(data, assignment);
    (semesters[assignment.semester] ??= []).push({ subject, result: subjectResult(subject, sheet.rows[student.id]) });
  }

  const keys = Object.keys(semesters).sort((a, b) => {
    const x = parseSemesterKey(a);
    const y = parseSemesterKey(b);
    return x.year === y.year ? x.term - y.term : x.year.localeCompare(y.year);
  });

  let allSoFar = [];
  return keys.map((key) => {
    const results = semesters[key].sort((a, b) => subjectOrder(a.subject, b.subject));
    allSoFar = [...allSoFar, ...results];
    return { semester: key, results, summary: semesterSummary(results), cumulative: semesterSummary(allSoFar) };
  });
}

/**
 * What a student may see of one semester:
 * midterms as soon as they are entered, final + total only after approval.
 */
export function studentSemesterGrades(data, studentId, semester) {
  const student = findById(data.students, studentId);
  return data.assignments
    .filter((a) => a.groupId === student.groupId && a.semester === semester)
    .map((a) => {
      const subject = subjectWithPlan(data, a);
      const sheet = gradeSheetOf(data, a.id);
      const row = sheet?.rows[student.id] ?? {};
      const approved = sheet?.status === "approved";
      return {
        id: a.id,
        subject,
        m1: row.m1 ?? null,
        m2: row.m2 ?? null,
        final: approved ? (row.final ?? null) : null, // hidden until approved
        approved,
        result: approved ? subjectResult(subject, row) : null,
      };
    })
    .sort((a, b) => subjectOrder(a.subject, b.subject));
}
