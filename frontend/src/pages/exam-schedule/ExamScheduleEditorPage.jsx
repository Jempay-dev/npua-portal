// Քննատախտակ — making it. Only the Ուսումնական մաս makes it: one schedule for the whole university,
// so rooms and examiners never clash between ինստիտուտներ (the rules are in rules/examSchedule.js).
// Steps: settings → "Կազմել" (made automatically) → fix by hand → "Հաստատել և հրապարակել".
// Only a published schedule is visible to others, and each of them sees only its own ինստիտուտ's part
// (ExamScheduleViewPage).

import { useState } from "react";
import ScrollableTable from "../../components/common/ScrollableTable.jsx";
import PageTitle from "../../components/common/PageTitle.jsx";
import Badge from "../../components/common/Badge.jsx";
import { FilterBar, DropdownFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { DownloadIcon, WandIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { readDatabase, newId, updateDatabase, useDatabase } from "../../data/database.js";
import {
  findById,
  departmentOfGroup,
  examinersText,
  finalExamsOfSemester,
  instituteShortNameOf,
} from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR } from "../../data/constants.js";
import { examStartTimes, findScheduleProblems, makeExamSchedule, roomSuitsExam } from "../../rules/examSchedule.js";
import { semesterKey, semesterLabel } from "../../helpers/semesters.js";
import { formatDate, fullName } from "../../helpers/format.js";
import { downloadExcel } from "../../helpers/excel.js";

const CURRENT_SEMESTER = semesterKey(CURRENT_YEAR, CURRENT_TERM);

export default function ExamScheduleEditorPage() {
  const data = useDatabase();
  const { user } = useCurrentUser();
  const { settings, exams, notPlaced = [], isPublished } = data.examSchedule;
  const [settingsForm, setSettingsForm] = useState(settings);
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState("");
  const structureFilter = useStructureFilter(data);

  const startTimes = examStartTimes(settings.dayStartsAt, settings.dayEndsAt); // choices for changes by hand
  const problems = findScheduleProblems(exams, data.rooms, settings);
  const problemCount = Object.keys(problems).length;
  const groupChoices = data.groups.filter((group) => structureFilter.specialtyMatches(group.specialtyId));
  const selectedGroupId = groupChoices.some((group) => group.id === groupId) ? groupId : "";
  const shownExams = exams.filter(
    (exam) =>
      groupChoices.some((group) => group.id === exam.groupId) && (!selectedGroupId || exam.groupId === selectedGroupId),
  );
  const instituteOf = (exam) =>
    instituteShortNameOf(data, departmentOfGroup(data, findById(data.groups, exam.groupId)));

  const saveSchedule = (changes) => updateDatabase({ examSchedule: { ...readDatabase().examSchedule, ...changes } });

  const makeSchedule = () => {
    const newSettings = {
      firstDay: settingsForm.firstDay,
      lastDay: settingsForm.lastDay,
      minDaysBetweenExams: Number(settingsForm.minDaysBetweenExams),
      dayStartsAt: settingsForm.dayStartsAt,
      dayEndsAt: settingsForm.dayEndsAt,
    };
    if (!newSettings.firstDay || !newSettings.lastDay || newSettings.firstDay > newSettings.lastDay) {
      return setError("Նշեք ճիշտ ժամանակահատված։");
    }
    if (examStartTimes(newSettings.dayStartsAt, newSettings.dayEndsAt).length === 0) {
      return setError("Օրվա սկզբի և ավարտի միջև նույնիսկ մեկ քննություն չի տեղավորվում։");
    }
    if (exams.length && !confirm("Ընթացիկ քննատախտակը կփոխարինվի նորով և կհանվի հրապարակումից։ Շարունակե՞լ։")) return;
    setError("");

    const result = makeExamSchedule(finalExamsOfSemester(data, CURRENT_SEMESTER), data.rooms, newSettings);
    saveSchedule({
      settings: newSettings,
      exams: result.exams.map((exam) => ({ id: newId("ex"), ...exam })),
      notPlaced: result.notPlaced,
      isPublished: false,
    });
  };

  const changeExam = (id, changes) =>
    saveSchedule({
      exams: readDatabase().examSchedule.exams.map((exam) => (exam.id === id ? { ...exam, ...changes } : exam)),
    });

  const publish = () => {
    if (problemCount && !confirm(`Քննատախտակում կա ${problemCount} խնդիր։ Միևնույն է հրապարակե՞լ։`)) return;
    saveSchedule({ isPublished: true, publishedAt: new Date().toISOString(), publishedBy: fullName(user) });
  };

  const unpublish = () => {
    if (confirm("Հանե՞լ քննատախտակը հրապարակումից։ Դեկանատները, ամբիոններն ու ուսանողներն այլևս չեն տեսնի այն։")) {
      saveSchedule({ isPublished: false });
    }
  };

  // Exports what the filters show (e.g. one ինստիտուտ), not always everything.
  const exportToExcel = () => {
    downloadExcel(
      `Քննատախտակ_${CURRENT_YEAR}_${CURRENT_TERM}.xlsx`,
      "Քննատախտակ",
      shownExams.map((exam) => ({
        Ինստիտուտ: instituteOf(exam),
        Խումբ: findById(data.groups, exam.groupId)?.code,
        Առարկա: findById(data.subjects, exam.subjectId)?.name,
        Օր: formatDate(exam.date),
        Ժամ: exam.startTime,
        Լսարան: findById(data.rooms, exam.roomId)?.name,
        Քննող: examinersText(data, exam),
      })),
    );
  };

  const setSetting = (name, value) => setSettingsForm({ ...settingsForm, [name]: value });

  return (
    <>
      <PageTitle
        title="Քննատախտակ"
        subtitle={`${semesterLabel(CURRENT_SEMESTER)} · եզրափակիչ քննություններ`}
        buttons={
          <button type="button" className="btn btn--ghost" onClick={exportToExcel} disabled={!shownExams.length}>
            <DownloadIcon /> Արտահանել Excel
          </button>
        }
      />

      <section className="card">
        <div className="schedule-settings__head">
          <h2 className="card__title">Կարգավորումներ</h2>
          <button type="button" className="btn btn--primary" onClick={makeSchedule}>
            <WandIcon /> Կազմել քննատախտակը
          </button>
        </div>
        <div className="schedule-settings">
          <label className="form-field">
            <span className="form-label">Սկիզբ</span>
            <input
              className="input"
              type="date"
              value={settingsForm.firstDay}
              onChange={(event) => setSetting("firstDay", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Ավարտ</span>
            <input
              className="input"
              type="date"
              value={settingsForm.lastDay}
              onChange={(event) => setSetting("lastDay", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Նվազագույն ընդմիջում (օր)</span>
            <input
              className="input"
              type="number"
              min="0"
              value={settingsForm.minDaysBetweenExams}
              onChange={(event) => setSetting("minDaysBetweenExams", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Օրվա սկիզբ</span>
            <input
              className="input"
              type="time"
              value={settingsForm.dayStartsAt}
              onChange={(event) => setSetting("dayStartsAt", event.target.value)}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Օրվա ավարտ</span>
            <input
              className="input"
              type="time"
              value={settingsForm.dayEndsAt}
              onChange={(event) => setSetting("dayEndsAt", event.target.value)}
            />
          </label>
        </div>
        <p className="hint-text">
          Շաբաթ և կիրակի օրերը բաց են թողնվում։ Խումբն օրական ունի առավելագույնը մեկ քննություն։ Լսարանը ընտրվում է
          առարկայի ամբիոնի, նրա ինստիտուտի ընդհանուր կամ համալսարանային լսարաններից։
        </p>
        {error && <p className="notice notice--danger">{error}</p>}
      </section>

      {notPlaced.length > 0 && (
        <div className="notice notice--warning">
          {notPlaced.length} քննություն չտեղավորվեց ժամանակահատվածում․{" "}
          {notPlaced
            .map(
              (exam) =>
                `${findById(data.groups, exam.groupId)?.code} · ${findById(data.subjects, exam.subjectId)?.name}`,
            )
            .join("; ")}
          ։ Երկարացրեք ժամանակահատվածը կամ փոքրացրեք ընդմիջումը։
        </div>
      )}

      {exams.length > 0 && (
        <>
          <section className="card publish-bar">
            {isPublished ? (
              <>
                <Badge tone="success">Հրապարակված</Badge>
                <span className="muted">
                  {data.examSchedule.publishedBy} · {formatDate(data.examSchedule.publishedAt?.slice(0, 10))} · տեսանելի
                  է դեկանատներին, ամբիոններին և ուսանողներին
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={unpublish}>
                  Հանել հրապարակումից
                </button>
              </>
            ) : (
              <>
                <Badge tone="warning">Չհրապարակված</Badge>
                <span className="muted">
                  {problemCount ? `${problemCount} խնդիր (նշված են կարմիրով)` : "Խնդիրներ չկան"} · միայն Ուսումնական
                  մասն է տեսնում
                </span>
                <button type="button" className="btn btn--primary btn--sm" onClick={publish}>
                  Հաստատել և հրապարակել
                </button>
              </>
            )}
          </section>

          <FilterBar>
            <div className="filter-row">
              <StructureFilters filter={structureFilter} />
              <DropdownFilter
                label="Խումբ"
                value={selectedGroupId}
                onChange={setGroupId}
                allOptionLabel="Բոլոր խմբերը"
                options={groupChoices.map((group) => ({ value: group.id, label: group.code }))}
              />
            </div>
          </FilterBar>

          <section className="card card--flush">
            <ScrollableTable>
              <table className="table schedule-table">
                <thead>
                  <tr>
                    <th>Ինստ.</th>
                    <th>Խումբ</th>
                    <th>Առարկա</th>
                    <th>Օր</th>
                    <th>Ժամ</th>
                    <th>Լսարան</th>
                    <th>Քննող</th>
                  </tr>
                </thead>
                <tbody>
                  {shownExams.map((exam) => (
                    <tr key={exam.id} className={problems[exam.id] ? "is-conflict" : undefined}>
                      <td>{instituteOf(exam)}</td>
                      <td className="nowrap">{findById(data.groups, exam.groupId)?.code}</td>
                      <td>
                        {findById(data.subjects, exam.subjectId)?.name}
                        {problems[exam.id] && <span className="conflict-text">{problems[exam.id]}</span>}
                      </td>
                      <td>
                        <input
                          type="date"
                          className="input input--sm"
                          value={exam.date}
                          onChange={(event) => changeExam(exam.id, { date: event.target.value })}
                          aria-label="Օր"
                        />
                      </td>
                      <td>
                        <select
                          className="input input--sm"
                          value={exam.startTime}
                          onChange={(event) => changeExam(exam.id, { startTime: event.target.value })}
                          aria-label="Ժամ"
                        >
                          {[...new Set([...startTimes, exam.startTime])].map((time) => (
                            <option key={time}>{time}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="input input--sm"
                          value={exam.roomId}
                          onChange={(event) => changeExam(exam.id, { roomId: event.target.value })}
                          aria-label="Լսարան"
                        >
                          {/* Only rooms allowed for this exam (plus the current one, if it was set by hand) */}
                          {data.rooms
                            .filter((room) => roomSuitsExam(room, exam) || room.id === exam.roomId)
                            .map((room) => (
                              <option key={room.id} value={room.id}>
                                {room.name} ({room.seats} տեղ)
                              </option>
                            ))}
                        </select>
                      </td>
                      <td>{examinersText(data, exam)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollableTable>
          </section>
        </>
      )}

      {exams.length === 0 && (
        <p className="empty">Քննատախտակը դեռ կազմված չէ։ Լրացրեք կարգավորումները և սեղմեք «Կազմել»։</p>
      )}
    </>
  );
}
