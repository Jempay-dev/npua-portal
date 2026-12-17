// Lookups that connect the lists of the database: the group of a student, the subjects of a group,
// the grade sheet of a subject, and so on. Every function takes `data` (from useVisibleData() or
// useDatabase()) as the first argument and only reads; it never changes anything.

import { COMMISSION_LABEL } from "./constants.js";
import { subjectResult, semesterSummary } from "../rules/grading.js";
import { parseSemesterKey } from "../helpers/semesters.js";
import { fullName } from "../helpers/format.js";

export const findById = (list, id) => list.find((item) => item.id === id);

export const specialtyOfGroup = (data, group) => findById(data.specialties, group?.specialtyId);

/** A group belongs to the ամբիոն that runs its specialty (groups don't store it themselves). */
export const departmentOfGroup = (data, group) =>
  findById(data.departments, specialtyOfGroup(data, group)?.departmentId);

const compareByName = (first, second) =>
  first.lastName.localeCompare(second.lastName, "hy") || first.firstName.localeCompare(second.firstName, "hy");

const compareBySubjectName = (first, second) => first.name.localeCompare(second.name, "hy");

/** For sorting rows that have a group and a subject: by group code, then by subject name. */
export const compareByGroupThenSubject = (first, second) =>
  first.group.code.localeCompare(second.group.code) || compareBySubjectName(first.subject, second.subject);

/** The degree level (bachelor / master) of a group: the level of its specialty. */
export const levelOfGroup = (data, group) => specialtyOfGroup(data, group)?.level;

/** Students of a group in alphabetical order. */
export const studentsOfGroup = (data, groupId) =>
  data.students.filter((student) => student.groupId === groupId).sort(compareByName);

/** Students of every group of a specialty. */
export function studentsOfSpecialty(data, specialtyId) {
  const groupIds = new Set(data.groups.filter((group) => group.specialtyId === specialtyId).map((group) => group.id));
  return data.students.filter((student) => groupIds.has(student.groupId));
}

export const teachersOfDepartment = (data, departmentId) =>
  data.users.filter((user) => user.type === "teacher" && user.departmentId === departmentId);

export const specialtiesOfDepartment = (data, departmentId) =>
  data.specialties.filter((specialty) => specialty.departmentId === departmentId);

/** The ամբիոն this user leads as վարիչ, or null. */
export const departmentLedBy = (data, user) =>
  data.departments.find((department) => department.headId === user?.id) ?? null;

/* ---------- Ինստիտուտներ ---------- */

export const instituteIdOfDepartment = (data, departmentId) =>
  findById(data.departments, departmentId)?.instituteId ?? null;

/** The short name ("ՏՀՏԷ") of the ինստիտուտ an ամբիոն belongs to — for table columns and cards.
 *  Full names are long, so they are used only in filters and titles. */
export const instituteShortNameOf = (data, department) =>
  findById(data.institutes, department?.instituteId)?.shortName ?? "—";

/** The ինստիտուտ a signed-in user belongs to (null for the Ուսումնական մաս). */
export function instituteIdOfUser(data, user) {
  if (!user || user.type === "academicOffice") return null;
  if (user.type === "deansOffice") return user.instituteId;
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
 * Rooms: the ինստիտուտ's own plus the university-wide ones. Exam schedule: only its own groups' exams.
 */
export function dataOfInstitute(data, instituteId) {
  const departments = data.departments.filter((department) => department.instituteId === instituteId);
  const departmentIds = new Set(departments.map((department) => department.id));
  const specialties = data.specialties.filter((specialty) => departmentIds.has(specialty.departmentId));
  const specialtyIds = new Set(specialties.map((specialty) => specialty.id));
  const groups = data.groups.filter((group) => specialtyIds.has(group.specialtyId));
  const groupIds = new Set(groups.map((group) => group.id));
  const students = data.students.filter((student) => groupIds.has(student.groupId));
  const studentIds = new Set(students.map((student) => student.id));
  const teachingAssignments = data.teachingAssignments.filter((assignment) => groupIds.has(assignment.groupId));
  const teachingAssignmentIds = new Set(teachingAssignments.map((assignment) => assignment.id));

  const belongsToInstitute = (user) =>
    (user.type === "deansOffice" && user.instituteId === instituteId) ||
    (user.type === "teacher" && departmentIds.has(user.departmentId)) ||
    (user.type === "student" && studentIds.has(user.studentId));

  return {
    ...data,
    institutes: data.institutes.filter((institute) => institute.id === instituteId),
    departments,
    specialties,
    groups,
    students,
    teachingAssignments,
    subjects: data.subjects.filter((subject) => departmentIds.has(subject.departmentId)),
    studyPlan: data.studyPlan.filter((row) => specialtyIds.has(row.specialtyId)),
    gradeSheets: data.gradeSheets.filter((sheet) => teachingAssignmentIds.has(sheet.teachingAssignmentId)),
    users: data.users.filter(belongsToInstitute),
    rooms: data.rooms.filter((room) => !room.instituteId || room.instituteId === instituteId),
    examSchedule: {
      ...data.examSchedule,
      exams: data.examSchedule.exams.filter((exam) => groupIds.has(exam.groupId)),
      notPlaced: (data.examSchedule.notPlaced ?? []).filter((exam) => groupIds.has(exam.groupId)),
    },
  };
}

/* ---------- Subjects & study plans ---------- */

/** The study plan row (semester, credits, assessment) of a subject inside a specialty. */
export const studyPlanRow = (data, specialtyId, subjectId) =>
  data.studyPlan.find((row) => row.specialtyId === specialtyId && row.subjectId === subjectId);

/**
 * A subject as a group studies it: name + ամբիոն from the subject,
 * credits + assessment + semester from the group's specialty plan.
 */
export function subjectWithPlan(data, teachingAssignment) {
  const group = findById(data.groups, teachingAssignment.groupId);
  const subject = findById(data.subjects, teachingAssignment.subjectId);
  const planRow = studyPlanRow(data, group?.specialtyId, subject.id);
  return {
    ...subject,
    credits: planRow?.credits ?? 0,
    assessment: planRow?.assessment ?? "exam",
    semesterNumber: planRow?.semesterNumber,
  };
}

/* ---------- Responsible teachers ---------- */

/** Ids of everyone responsible for a subject (the whole ամբիոն for a Հանձնաժողով). */
export function responsibleTeacherIds(data, teachingAssignment) {
  if (!teachingAssignment.byCommission) return teachingAssignment.responsibleTeacherIds;
  const subject = findById(data.subjects, teachingAssignment.subjectId);
  return teachersOfDepartment(data, subject.departmentId).map((teacher) => teacher.id);
}

/** "Հանձնաժողով" or the names, comma separated. */
export function responsibleTeachersText(data, teachingAssignment) {
  if (teachingAssignment.byCommission) return COMMISSION_LABEL;
  const names = teachingAssignment.responsibleTeacherIds.map((id) => fullName(findById(data.users, id)));
  return names.join(", ") || "—";
}

/* ---------- Exam schedule ---------- */

/** Every final exam of a semester, in the shape the schedule maker expects (see rules/examSchedule.js). */
export function finalExamsOfSemester(data, semester) {
  return data.teachingAssignments
    .filter((assignment) => assignment.semester === semester)
    .map((assignment) => ({ assignment, subject: subjectWithPlan(data, assignment) }))
    .filter(({ subject }) => subject.assessment === "exam") // ստուգարքները չեն մտնում
    .map(({ assignment, subject }) => ({
      groupId: assignment.groupId,
      subjectId: subject.id,
      departmentId: subject.departmentId,
      instituteId: instituteIdOfDepartment(data, subject.departmentId),
      byCommission: assignment.byCommission,
      examinerIds: assignment.byCommission ? [] : assignment.responsibleTeacherIds,
      studentCount: studentsOfGroup(data, assignment.groupId).length,
    }));
}

/** "Հանձնաժողով" or the examiners' names. */
export const examinersText = (data, exam) =>
  exam.byCommission ? COMMISSION_LABEL : exam.examinerIds.map((id) => fullName(findById(data.users, id))).join(", ");

/* ---------- Grade sheets ---------- */

export const gradeSheetOf = (data, teachingAssignmentId) =>
  data.gradeSheets.find((sheet) => sheet.teachingAssignmentId === teachingAssignmentId);

/** A grade sheet together with everything it refers to. */
export function gradeSheetDetails(data, gradeSheet) {
  const teachingAssignment = findById(data.teachingAssignments, gradeSheet.teachingAssignmentId);
  const group = findById(data.groups, teachingAssignment.groupId);
  const subject = subjectWithPlan(data, teachingAssignment);
  return {
    gradeSheet,
    teachingAssignment,
    group,
    subject,
    department: findById(data.departments, subject.departmentId),
    responsibleTeacherIds: responsibleTeacherIds(data, teachingAssignment),
    responsibleTeachersText: responsibleTeachersText(data, teachingAssignment),
    students: studentsOfGroup(data, group.id),
  };
}

/* ---------- Results ---------- */

/** Approved results of one group in one semester: { subjects, rows: [{ student, results, summary }] } */
export function groupProgress(data, groupId, semester) {
  const subjectsAndSheets = data.teachingAssignments
    .filter((assignment) => assignment.groupId === groupId && assignment.semester === semester)
    .map((assignment) => ({
      subject: subjectWithPlan(data, assignment),
      gradeSheet: gradeSheetOf(data, assignment.id),
    }))
    .sort((first, second) => compareBySubjectName(first.subject, second.subject));

  const rows = studentsOfGroup(data, groupId).map((student) => {
    const results = subjectsAndSheets.map(({ subject, gradeSheet }) => ({
      subject,
      result: gradeSheet?.status === "approved" ? subjectResult(subject, gradeSheet.gradesByStudent[student.id]) : null,
    }));
    const approvedResults = results.filter(({ result }) => result);
    return { student, results, summary: approvedResults.length ? semesterSummary(approvedResults) : null };
  });

  return { subjects: subjectsAndSheets.map(({ subject }) => subject), rows };
}

/** Every approved subject of one student, grouped by semester (oldest first). */
export function studentTranscript(data, studentId) {
  const student = findById(data.students, studentId);
  const resultsBySemester = {};

  for (const assignment of data.teachingAssignments.filter((item) => item.groupId === student.groupId)) {
    const gradeSheet = gradeSheetOf(data, assignment.id);
    if (gradeSheet?.status !== "approved") continue;
    const subject = subjectWithPlan(data, assignment);
    const result = subjectResult(subject, gradeSheet.gradesByStudent[student.id]);
    (resultsBySemester[assignment.semester] ??= []).push({ subject, result });
  }

  const semesters = Object.keys(resultsBySemester).sort((first, second) => {
    const a = parseSemesterKey(first);
    const b = parseSemesterKey(second);
    return a.year === b.year ? a.term - b.term : a.year.localeCompare(b.year);
  });

  let allResultsSoFar = [];
  return semesters.map((semester) => {
    const results = resultsBySemester[semester].sort((first, second) =>
      compareBySubjectName(first.subject, second.subject),
    );
    allResultsSoFar = [...allResultsSoFar, ...results];
    return {
      semester,
      results,
      summary: semesterSummary(results),
      cumulative: semesterSummary(allResultsSoFar),
    };
  });
}

/**
 * What a student may see of one semester:
 * midterms as soon as they are entered, the final exam and the total only after approval.
 */
export function studentSemesterGrades(data, studentId, semester) {
  const student = findById(data.students, studentId);
  return data.teachingAssignments
    .filter((assignment) => assignment.groupId === student.groupId && assignment.semester === semester)
    .map((assignment) => {
      const subject = subjectWithPlan(data, assignment);
      const gradeSheet = gradeSheetOf(data, assignment.id);
      const grades = gradeSheet?.gradesByStudent[student.id] ?? {};
      const isApproved = gradeSheet?.status === "approved";
      return {
        id: assignment.id,
        subject,
        midterm1: grades.midterm1 ?? null,
        midterm2: grades.midterm2 ?? null,
        finalExam: isApproved ? (grades.finalExam ?? null) : null, // hidden until approved
        isApproved,
        result: isApproved ? subjectResult(subject, grades) : null,
      };
    })
    .sort((first, second) => compareBySubjectName(first.subject, second.subject));
}
