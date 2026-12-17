// The exam schedule (Քննատախտակ): makes it automatically and checks it after changes by hand.
//
// Rules:
//  1. Exams only on working days (Mon–Fri) inside the chosen period.
//  2. A group has at most one exam per day, and after an exam it rests at least `minDaysBetweenExams` days
//     (3: exam on the 10th → next one on the 14th at the earliest).
//  3. An examiner can't be in two exams at the same date + time.
//     Հանձնաժողով exams (the whole ամբիոն) have no examiner list, so they are not checked.
//  4. A room holds one exam at a time, must have enough seats and may be used by the exam (examMayUseRoom):
//     a room of an ամբիոն → only that ամբիոն's subjects; a shared room of an ինստիտուտ → that ինստիտուտ;
//     a university-wide room (no ինստիտուտ) → everyone.
//
// The Ուսումնական մաս makes one schedule for the whole university, so rooms and examiners never clash
// between ինստիտուտներ.
//
// Method: groups with the most exams go first; each exam takes the earliest day / time / room that
// breaks no rule. Exams that don't fit are returned in `notPlaced`, so the Ուսումնական մաս can make
// the period longer or the rest between exams shorter.
//
// An exam: { groupId, subjectId, departmentId, instituteId, examinerIds: [], byCommission, studentCount }
//
// Exam times: the Ուսումնական մաս sets only the day window (e.g. 09:30–15:00). Every exam lasts
// EXAM_LENGTH_MINUTES with BREAK_BETWEEN_EXAMS_MINUTES between exams, so the start times are worked out here:
// 09:30–15:00 → 09:30, 12:00 (a 14:30 exam would end at 16:30, too late).

export const EXAM_LENGTH_MINUTES = 120;
export const BREAK_BETWEEN_EXAMS_MINUTES = 30;

/** "09:30" → 570 (minutes after midnight) */
const toMinutes = (clockTime) => {
  const [hours, minutes] = clockTime.split(":").map(Number);
  return hours * 60 + minutes;
};

/** 570 → "09:30" */
const toClockTime = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Exam start times that fit inside the day window. Empty list if not even one exam fits. */
export function examStartTimes(dayStartsAt, dayEndsAt) {
  const startTimes = [];
  for (
    let minute = toMinutes(dayStartsAt);
    minute + EXAM_LENGTH_MINUTES <= toMinutes(dayEndsAt);
    minute += EXAM_LENGTH_MINUTES + BREAK_BETWEEN_EXAMS_MINUTES
  ) {
    startTimes.push(toClockTime(minute));
  }
  return startTimes;
}

// Dates are written like "2027-01-11".
const ONE_DAY = 24 * 60 * 60 * 1000; // in milliseconds
const toTimestamp = (date) => Date.parse(`${date}T00:00:00Z`);
const toDate = (timestamp) => new Date(timestamp).toISOString().slice(0, 10);
export const daysBetween = (firstDate, secondDate) =>
  Math.round(Math.abs(toTimestamp(firstDate) - toTimestamp(secondDate)) / ONE_DAY);
export const isWeekend = (date) => [0, 6].includes(new Date(toTimestamp(date)).getUTCDay());

export function workingDays(firstDay, lastDay) {
  const days = [];
  for (let timestamp = toTimestamp(firstDay); timestamp <= toTimestamp(lastDay); timestamp += ONE_DAY) {
    const date = toDate(timestamp);
    if (!isWeekend(date)) days.push(date);
  }
  return days;
}

/** May this exam use this room? (who the room belongs to — see rule 4 at the top) */
export const examMayUseRoom = (room, exam) =>
  room.departmentId
    ? room.departmentId === exam.departmentId
    : !room.instituteId || room.instituteId === exam.instituteId;

/** Can this room be used for this exam at all (enough seats, allowed), whatever the time? */
export const roomSuitsExam = (room, exam) => room.seats >= exam.studentCount && examMayUseRoom(room, exam);

const haveCommonExaminer = (first, second) => first.examinerIds.some((id) => second.examinerIds.includes(id));

/**
 * exams: see the comment at the top
 * rooms: [{ id, seats, instituteId, departmentId }]
 * settings: { firstDay, lastDay, minDaysBetweenExams, dayStartsAt: "09:30", dayEndsAt: "15:00" }
 * → { exams: [{ ...exam, date, startTime, roomId }], notPlaced: [exam] }
 */
export function makeExamSchedule(exams, rooms, settings) {
  const days = workingDays(settings.firstDay, settings.lastDay);
  const startTimes = examStartTimes(settings.dayStartsAt, settings.dayEndsAt);
  const examCountOfGroup = {};
  for (const exam of exams) examCountOfGroup[exam.groupId] = (examCountOfGroup[exam.groupId] ?? 0) + 1;

  const queue = [...exams].sort((first, second) => examCountOfGroup[second.groupId] - examCountOfGroup[first.groupId]);
  const placed = [];
  const notPlaced = [];

  for (const exam of queue) {
    const slot = findFreeSlot(exam, placed, days, startTimes, rooms, settings.minDaysBetweenExams);
    if (slot) placed.push({ ...exam, ...slot });
    else notPlaced.push(exam);
  }

  placed.sort(
    (first, second) => first.date.localeCompare(second.date) || first.startTime.localeCompare(second.startTime),
  );
  return { exams: placed, notPlaced };
}

/** The earliest day, start time and room where this exam breaks no rule, or null. */
function findFreeSlot(exam, placed, days, startTimes, rooms, minDaysBetweenExams) {
  const groupExamDates = placed.filter((other) => other.groupId === exam.groupId).map((other) => other.date);
  // Smallest suitable room first, so big rooms stay free for big groups.
  const suitableRooms = rooms
    .filter((room) => roomSuitsExam(room, exam))
    .sort((first, second) => first.seats - second.seats);

  for (const date of days) {
    if (groupExamDates.some((examDate) => daysBetween(examDate, date) <= minDaysBetweenExams)) continue;

    for (const startTime of startTimes) {
      const atSameTime = placed.filter((other) => other.date === date && other.startTime === startTime);
      if (atSameTime.some((other) => haveCommonExaminer(other, exam))) continue;

      const freeRoom = suitableRooms.find((room) => !atSameTime.some((other) => other.roomId === room.id));
      if (freeRoom) return { date, startTime, roomId: freeRoom.id };
    }
  }
  return null;
}

/**
 * Checks a (possibly hand-edited) schedule.
 * Returns { [examId]: "reason" } for every exam that breaks a rule (only its first problem).
 */
export function findScheduleProblems(exams, rooms, settings) {
  const problems = {};
  const report = (exam, reason) => (problems[exam.id] ??= reason);

  for (const exam of exams) {
    if (!exam.date || !exam.startTime || !exam.roomId) {
      report(exam, "Օրը, ժամը կամ լսարանը նշված չէ");
      continue;
    }
    if (isWeekend(exam.date)) report(exam, "Շաբաթ / կիրակի օր");

    const room = rooms.find((candidate) => candidate.id === exam.roomId);
    if (!room) report(exam, "Լսարանը գոյություն չունի");
    else if (room.seats < exam.studentCount) report(exam, "Լսարանում տեղերը չեն բավականացնում");
    else if (!examMayUseRoom(room, exam)) report(exam, "Լսարանը պատկանում է այլ ամբիոնի կամ ինստիտուտի");

    for (const other of exams) {
      if (other.id === exam.id || !other.date) continue;
      const atSameTime = other.date === exam.date && other.startTime === exam.startTime;

      if (other.groupId === exam.groupId && daysBetween(other.date, exam.date) <= settings.minDaysBetweenExams) {
        report(exam, `Խմբի քննությունների միջև ${settings.minDaysBetweenExams} օրից քիչ է`);
      }
      if (atSameTime && other.roomId === exam.roomId) report(exam, "Լսարանն այդ ժամին զբաղված է");
      if (atSameTime && haveCommonExaminer(other, exam)) report(exam, "Քննողն այդ ժամին զբաղված է");
    }
  }
  return problems;
}
