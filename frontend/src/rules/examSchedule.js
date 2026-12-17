// Automatic exam schedule (քննատախտակ) generator.
//
// Rules:
//  1. Exams only on working days (Mon–Fri) inside the chosen period.
//  2. A group has at most one exam per day, and after an exam it rests
//     at least `gapDays` days (gap 3: exam on the 10th → next one the 14th at the earliest).
//  3. An examiner can't be in two exams at the same date + time.
//     Հանձնաժողով exams (the whole ամբիոն) have no examiner list, so they are not checked.
//  4. A room holds one exam at a time, must have enough seats and may be used by the exam (examMayUseRoom):
//     a room of an ամբիոն → only that ամբիոն's subjects; a shared room of an ինստիտուտ → that ինստիտուտ;
//     a university-wide room (no ինստիտուտ) → everyone.
//
// The Ուսումնական մաս makes one schedule for the whole university, so rooms and examiners never clash
// between ինստիտուտներ.
//
// Method (greedy): groups with the most exams go first; each exam takes the
// earliest day/time/room that breaks no rule. Exams that don't fit are returned
// in `unplaced` so the Ուսումնական մաս can widen the period or shorten the gap.
//
// An exam: { groupId, subjectId, departmentId, instituteId, examinerIds: [], commission, size }
//
// Exam times: the Ուսումնական մաս sets only the day window (e.g. 09:30–15:00). Every exam lasts
// EXAM_LENGTH_MINUTES with BREAK_BETWEEN_EXAMS_MINUTES between exams, so the start times are worked out here:
// 09:30–15:00 → 09:30, 12:00 (a 14:30 exam would end at 16:30, too late).

export const EXAM_LENGTH_MINUTES = 120;
export const BREAK_BETWEEN_EXAMS_MINUTES = 30;

const toMinutes = (hhmm) => {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
};
const toClock = (minutes) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Exam start times that fit inside the day window. Empty list if not even one exam fits. */
export function examStartTimes(dayStart, dayEnd) {
  const times = [];
  for (
    let t = toMinutes(dayStart);
    t + EXAM_LENGTH_MINUTES <= toMinutes(dayEnd);
    t += EXAM_LENGTH_MINUTES + BREAK_BETWEEN_EXAMS_MINUTES
  ) {
    times.push(toClock(t));
  }
  return times;
}

const DAY = 24 * 60 * 60 * 1000;
const toTime = (iso) => Date.parse(`${iso}T00:00:00Z`);
const toIso = (time) => new Date(time).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round(Math.abs(toTime(a) - toTime(b)) / DAY);
export const isWeekend = (iso) => [0, 6].includes(new Date(toTime(iso)).getUTCDay());

export function workingDays(start, end) {
  const days = [];
  for (let t = toTime(start); t <= toTime(end); t += DAY) {
    const iso = toIso(t);
    if (!isWeekend(iso)) days.push(iso);
  }
  return days;
}

/** May this exam use this room? (who the room belongs to — see rule 4 at the top) */
export const examMayUseRoom = (room, exam) =>
  room.departmentId
    ? room.departmentId === exam.departmentId
    : !room.instituteId || room.instituteId === exam.instituteId;

/** Can this room be used for this exam at all (ignoring time)? */
export const roomSuitsExam = (room, exam) => room.capacity >= exam.size && examMayUseRoom(room, exam);

const haveCommonExaminer = (a, b) => a.examinerIds.some((id) => b.examinerIds.includes(id));

/**
 * exams: see the comment at the top
 * rooms: [{ id, capacity, instituteId, departmentId }]
 * settings: { start, end, gapDays, dayStart: "09:30", dayEnd: "15:00" }
 * → { items: [{ ...exam, date, time, roomId }], unplaced: [exam] }
 */
export function makeExamSchedule(exams, rooms, settings) {
  const days = workingDays(settings.start, settings.end);
  const times = examStartTimes(settings.dayStart, settings.dayEnd);
  const examsPerGroup = {};
  for (const e of exams) examsPerGroup[e.groupId] = (examsPerGroup[e.groupId] ?? 0) + 1;

  const queue = [...exams].sort((a, b) => examsPerGroup[b.groupId] - examsPerGroup[a.groupId]);
  const items = [];
  const unplaced = [];

  for (const exam of queue) {
    const slot = findFreeSlot(exam, items, days, times, rooms, settings.gapDays);
    if (slot) items.push({ ...exam, ...slot });
    else unplaced.push(exam);
  }

  items.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  return { items, unplaced };
}

function findFreeSlot(exam, items, days, times, rooms, gapDays) {
  const groupDates = items.filter((i) => i.groupId === exam.groupId).map((i) => i.date);
  // Smallest suitable room first, so big rooms stay free for big groups.
  const suitableRooms = rooms.filter((r) => roomSuitsExam(r, exam)).sort((a, b) => a.capacity - b.capacity);

  for (const date of days) {
    if (groupDates.some((d) => daysBetween(d, date) <= gapDays)) continue;

    for (const time of times) {
      const sameSlot = items.filter((i) => i.date === date && i.time === time);
      if (sameSlot.some((i) => haveCommonExaminer(i, exam))) continue;

      const room = suitableRooms.find((r) => !sameSlot.some((i) => i.roomId === r.id));
      if (room) return { date, time, roomId: room.id };
    }
  }
  return null;
}

/**
 * Checks a (possibly hand-edited) schedule.
 * Returns { [itemId]: "reason" } for every item that breaks a rule.
 */
export function findScheduleProblems(items, rooms, settings) {
  const problems = {};
  const flag = (item, reason) => (problems[item.id] ??= reason);

  for (const item of items) {
    if (!item.date || !item.time || !item.roomId) {
      flag(item, "Օրը, ժամը կամ լսարանը նշված չէ");
      continue;
    }
    if (isWeekend(item.date)) flag(item, "Շաբաթ / կիրակի օր");

    const room = rooms.find((r) => r.id === item.roomId);
    if (!room) flag(item, "Լսարանը գոյություն չունի");
    else if (room.capacity < item.size) flag(item, "Լսարանում տեղերը չեն բավականացնում");
    else if (!examMayUseRoom(room, item)) flag(item, "Լսարանը պատկանում է այլ ամբիոնի կամ ինստիտուտի");

    for (const other of items) {
      if (other.id === item.id || !other.date) continue;
      const sameSlot = other.date === item.date && other.time === item.time;

      if (other.groupId === item.groupId && daysBetween(other.date, item.date) <= settings.gapDays) {
        flag(item, `Խմբի քննությունների միջև ${settings.gapDays} օրից քիչ է`);
      }
      if (sameSlot && other.roomId === item.roomId) flag(item, "Լսարանն այդ ժամին զբաղված է");
      if (sameSlot && haveCommonExaminer(other, item)) flag(item, "Քննողն այդ ժամին զբաղված է");
    }
  }
  return problems;
}
