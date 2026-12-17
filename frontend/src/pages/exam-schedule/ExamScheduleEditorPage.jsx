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

const CURRENT = semesterKey(CURRENT_YEAR, CURRENT_TERM);

// Only the Ուսումնական մաս makes the Քննատախտակ: one for the whole university, so rooms and examiners
// never clash between ինստիտուտներ.
// Steps: settings → "Կազմել" (generate) → fix by hand → "Հաստատել և հրապարակել".
// Only a published schedule is visible, and each դեկանատ / ամբիոն / student sees only its own ինստիտուտ's part.

export default function ExamScheduleEditorPage() {
  const data = useDatabase();
  const { user } = useCurrentUser();
  const { settings, items, unplaced = [], published } = data.schedule;
  const [form, setForm] = useState(settings);
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState("");
  const place = useStructureFilter(data);

  const startTimes = examStartTimes(settings.dayStart, settings.dayEnd); // choices for hand edits
  const conflicts = findScheduleProblems(items, data.rooms, settings);
  const conflictCount = Object.keys(conflicts).length;
  const groupChoices = data.groups.filter((g) => place.specialtyMatches(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";
  const visible = items.filter(
    (i) => groupChoices.some((g) => g.id === i.groupId) && (!shownGroupId || i.groupId === shownGroupId),
  );
  const instituteOf = (item) =>
    instituteShortNameOf(data, departmentOfGroup(data, findById(data.groups, item.groupId)));

  const saveSchedule = (changes) => updateDatabase({ schedule: { ...readDatabase().schedule, ...changes } });

  const generate = () => {
    const newSettings = {
      start: form.start,
      end: form.end,
      gapDays: Number(form.gapDays),
      dayStart: form.dayStart,
      dayEnd: form.dayEnd,
    };
    if (!newSettings.start || !newSettings.end || newSettings.start > newSettings.end) {
      return setError("Նշեք ճիշտ ժամանակահատված։");
    }
    if (examStartTimes(newSettings.dayStart, newSettings.dayEnd).length === 0) {
      return setError("Օրվա սկզբի և ավարտի միջև նույնիսկ մեկ քննություն չի տեղավորվում։");
    }
    if (items.length && !confirm("Ընթացիկ քննատախտակը կփոխարինվի նորով և կհանվի հրապարակումից։ Շարունակե՞լ։")) return;
    setError("");

    const result = makeExamSchedule(finalExamsOfSemester(data, CURRENT), data.rooms, newSettings);
    saveSchedule({
      settings: newSettings,
      items: result.items.map((i) => ({ id: newId("ex"), ...i })),
      unplaced: result.unplaced,
      published: false,
    });
  };

  const updateExam = (id, changes) =>
    saveSchedule({ items: readDatabase().schedule.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) });

  const publish = () => {
    if (conflictCount && !confirm(`Քննատախտակում կա ${conflictCount} խնդիր։ Միևնույն է հրապարակե՞լ։`)) return;
    saveSchedule({ published: true, publishedAt: new Date().toISOString(), publishedBy: fullName(user) });
  };

  const unpublish = () => {
    if (confirm("Հանե՞լ քննատախտակը հրապարակումից։ Դեկանատները, ամբիոններն ու ուսանողներն այլևս չեն տեսնի այն։")) {
      saveSchedule({ published: false });
    }
  };

  // Exports what the filters show (e.g. one ինստիտուտ), not always everything.
  const exportToExcel = () => {
    downloadExcel(
      `Քննատախտակ_${CURRENT_YEAR}_${CURRENT_TERM}.xlsx`,
      "Քննատախտակ",
      visible.map((i) => ({
        Ինստիտուտ: instituteOf(i),
        Խումբ: findById(data.groups, i.groupId)?.code,
        Առարկա: findById(data.subjects, i.subjectId)?.name,
        Օր: formatDate(i.date),
        Ժամ: i.time,
        Լսարան: findById(data.rooms, i.roomId)?.name,
        Քննող: examinersText(data, i),
      })),
    );
  };

  return (
    <>
      <PageTitle
        title="Քննատախտակ"
        subtitle={`${semesterLabel(CURRENT)} · եզրափակիչ քննություններ`}
        actions={
          <button type="button" className="btn btn--ghost" onClick={exportToExcel} disabled={!visible.length}>
            <DownloadIcon /> Արտահանել Excel
          </button>
        }
      />

      <section className="card">
        <div className="schedule-settings__head">
          <h2 className="card__title">Կարգավորումներ</h2>
          <button type="button" className="btn btn--primary" onClick={generate}>
            <WandIcon /> Կազմել քննատախտակը
          </button>
        </div>
        <div className="schedule-settings">
          <label className="form-field">
            <span className="form-label">Սկիզբ</span>
            <input
              className="input"
              type="date"
              value={form.start}
              onChange={(e) => setForm({ ...form, start: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Ավարտ</span>
            <input
              className="input"
              type="date"
              value={form.end}
              onChange={(e) => setForm({ ...form, end: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Նվազագույն ընդմիջում (օր)</span>
            <input
              className="input"
              type="number"
              min="0"
              value={form.gapDays}
              onChange={(e) => setForm({ ...form, gapDays: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Օրվա սկիզբ</span>
            <input
              className="input"
              type="time"
              value={form.dayStart}
              onChange={(e) => setForm({ ...form, dayStart: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span className="form-label">Օրվա ավարտ</span>
            <input
              className="input"
              type="time"
              value={form.dayEnd}
              onChange={(e) => setForm({ ...form, dayEnd: e.target.value })}
            />
          </label>
        </div>
        <p className="hint-text">
          Շաբաթ և կիրակի օրերը բաց են թողնվում։ Խումբն օրական ունի առավելագույնը մեկ քննություն։ Լսարանը ընտրվում է
          առարկայի ամբիոնի, նրա ինստիտուտի ընդհանուր կամ համալսարանային լսարաններից։
        </p>
        {error && <p className="notice notice--danger">{error}</p>}
      </section>

      {unplaced.length > 0 && (
        <div className="notice notice--warning">
          {unplaced.length} քննություն չտեղավորվեց ժամանակահատվածում․{" "}
          {unplaced
            .map((e) => `${findById(data.groups, e.groupId)?.code} · ${findById(data.subjects, e.subjectId)?.name}`)
            .join("; ")}
          ։ Երկարացրեք ժամանակահատվածը կամ փոքրացրեք ընդմիջումը։
        </div>
      )}

      {items.length > 0 && (
        <>
          <section className="card publish-bar">
            {published ? (
              <>
                <Badge tone="success">Հրապարակված</Badge>
                <span className="muted">
                  {data.schedule.publishedBy} · {formatDate(data.schedule.publishedAt?.slice(0, 10))} · տեսանելի է
                  դեկանատներին, ամբիոններին և ուսանողներին
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={unpublish}>
                  Հանել հրապարակումից
                </button>
              </>
            ) : (
              <>
                <Badge tone="warning">Չհրապարակված</Badge>
                <span className="muted">
                  {conflictCount ? `${conflictCount} խնդիր (նշված են կարմիրով)` : "Խնդիրներ չկան"} · միայն Ուսումնական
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
              <StructureFilters place={place} />
              <DropdownFilter
                label="Խումբ"
                value={shownGroupId}
                onChange={setGroupId}
                allLabel="Բոլոր խմբերը"
                options={groupChoices.map((g) => ({ value: g.id, label: g.code }))}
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
                  {visible.map((item) => (
                    <tr key={item.id} className={conflicts[item.id] ? "is-conflict" : undefined}>
                      <td>{instituteOf(item)}</td>
                      <td className="nowrap">{findById(data.groups, item.groupId)?.code}</td>
                      <td>
                        {findById(data.subjects, item.subjectId)?.name}
                        {conflicts[item.id] && <span className="conflict-text">{conflicts[item.id]}</span>}
                      </td>
                      <td>
                        <input
                          type="date"
                          className="input input--sm"
                          value={item.date}
                          onChange={(e) => updateExam(item.id, { date: e.target.value })}
                          aria-label="Օր"
                        />
                      </td>
                      <td>
                        <select
                          className="input input--sm"
                          value={item.time}
                          onChange={(e) => updateExam(item.id, { time: e.target.value })}
                          aria-label="Ժամ"
                        >
                          {[...new Set([...startTimes, item.time])].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <select
                          className="input input--sm"
                          value={item.roomId}
                          onChange={(e) => updateExam(item.id, { roomId: e.target.value })}
                          aria-label="Լսարան"
                        >
                          {/* Only rooms allowed for this exam (plus the current one, if it was set by hand) */}
                          {data.rooms
                            .filter((r) => roomSuitsExam(r, item) || r.id === item.roomId)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.capacity} տեղ)
                              </option>
                            ))}
                        </select>
                      </td>
                      <td>{examinersText(data, item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollableTable>
          </section>
        </>
      )}

      {items.length === 0 && (
        <p className="empty">Քննատախտակը դեռ կազմված չէ։ Լրացրեք կարգավորումները և սեղմեք «Կազմել»։</p>
      )}
    </>
  );
}
