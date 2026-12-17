import { useState } from "react";
import TableScroll from "../../components/ui/TableScroll.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { FilterBar, SelectFilter } from "../../components/ui/Filters.jsx";
import PlaceFilters, { usePlaceFilter } from "../../components/ui/PlaceFilters.jsx";
import { DownloadIcon, WandIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getData, newId, setValues, useData } from "../../data/store.js";
import { byId, departmentOfGroup, examinersLabel, examsToSchedule, instituteShortName } from "../../data/queries.js";
import { CURRENT_TERM, CURRENT_YEAR } from "../../data/constants.js";
import { examStartTimes, findConflicts, generateSchedule, roomFits } from "../../utils/scheduler.js";
import { semesterKey, semesterLabel } from "../../utils/semester.js";
import { formatDate, fullName } from "../../utils/format.js";
import { downloadExcel } from "../../utils/exportExcel.js";

const CURRENT = semesterKey(CURRENT_YEAR, CURRENT_TERM);

// Only the Ուսումնական մաս makes the Քննատախտակ: one for the whole university, so rooms and examiners
// never clash between ինստիտուտներ.
// Steps: settings → "Կազմել" (generate) → fix by hand → "Հաստատել և հրապարակել".
// Only a published schedule is visible, and each դեկանատ / ամբիոն / student sees only its own ինստիտուտ's part.

export default function SchedulePage() {
  const data = useData();
  const { user } = useAuth();
  const { settings, items, unplaced = [], published } = data.schedule;
  const [form, setForm] = useState(settings);
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState("");
  const place = usePlaceFilter(data);

  const startTimes = examStartTimes(settings.dayStart, settings.dayEnd); // choices for hand edits
  const conflicts = findConflicts(items, data.rooms, settings);
  const conflictCount = Object.keys(conflicts).length;
  const groupChoices = data.groups.filter((g) => place.matchSpecialty(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";
  const visible = items.filter(
    (i) => groupChoices.some((g) => g.id === i.groupId) && (!shownGroupId || i.groupId === shownGroupId),
  );
  const instituteOf = (item) => instituteShortName(data, departmentOfGroup(data, byId(data.groups, item.groupId)));

  const saveSchedule = (changes) => setValues({ schedule: { ...getData().schedule, ...changes } });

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

    const result = generateSchedule(examsToSchedule(data, CURRENT), data.rooms, newSettings);
    saveSchedule({
      settings: newSettings,
      items: result.items.map((i) => ({ id: newId("ex"), ...i })),
      unplaced: result.unplaced,
      published: false,
    });
  };

  const updateExam = (id, changes) =>
    saveSchedule({ items: getData().schedule.items.map((i) => (i.id === id ? { ...i, ...changes } : i)) });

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
        Խումբ: byId(data.groups, i.groupId)?.code,
        Առարկա: byId(data.subjects, i.subjectId)?.name,
        Օր: formatDate(i.date),
        Ժամ: i.time,
        Լսարան: byId(data.rooms, i.roomId)?.name,
        Քննող: examinersLabel(data, i),
      })),
    );
  };

  return (
    <>
      <PageHeader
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
            .map((e) => `${byId(data.groups, e.groupId)?.code} · ${byId(data.subjects, e.subjectId)?.name}`)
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
              <PlaceFilters place={place} />
              <SelectFilter
                label="Խումբ"
                value={shownGroupId}
                onChange={setGroupId}
                allLabel="Բոլոր խմբերը"
                options={groupChoices.map((g) => ({ value: g.id, label: g.code }))}
              />
            </div>
          </FilterBar>

          <section className="card card--flush">
            <TableScroll>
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
                      <td className="nowrap">{byId(data.groups, item.groupId)?.code}</td>
                      <td>
                        {byId(data.subjects, item.subjectId)?.name}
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
                            .filter((r) => roomFits(r, item) || r.id === item.roomId)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.capacity} տեղ)
                              </option>
                            ))}
                        </select>
                      </td>
                      <td>{examinersLabel(data, item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </section>
        </>
      )}

      {items.length === 0 && (
        <p className="empty">Քննատախտակը դեռ կազմված չէ։ Լրացրեք կարգավորումները և սեղմեք «Կազմել»։</p>
      )}
    </>
  );
}
