import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { FilterBar, SelectFilter } from "../../components/ui/Filters.jsx";
import PlaceFilters, { usePlaceFilter } from "../../components/ui/PlaceFilters.jsx";
import { useAuth, useInstituteData } from "../../context/AuthContext.jsx";
import { byId, examinersLabel } from "../../data/queries.js";
import { CURRENT_TERM, CURRENT_YEAR } from "../../data/constants.js";
import { semesterKey, semesterLabel } from "../../utils/semester.js";
import { formatDate } from "../../utils/format.js";

// Read-only exam schedule, shown only after the Ուսումնական մաս publishes it.
// Everyone sees only their own ինստիտուտ's exams:
//   դեկանատ, ամբիոն members → all of them (filters: Ամբիոն → Մասնագիտություն → Խումբ)
//   students                → only their own group

export default function ExamsPage() {
  const data = useInstituteData();
  const { student } = useAuth();
  const place = usePlaceFilter(data);
  const [groupId, setGroupId] = useState("");
  const { items, published } = data.schedule;

  const groupChoices = data.groups.filter((g) => place.matchSpecialty(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";
  const rows = student
    ? items.filter((i) => i.groupId === student.groupId)
    : items.filter(
        (i) => groupChoices.some((g) => g.id === i.groupId) && (!shownGroupId || i.groupId === shownGroupId),
      );

  return (
    <>
      <PageHeader
        title="Քննատախտակ"
        subtitle={`${semesterLabel(semesterKey(CURRENT_YEAR, CURRENT_TERM))} · եզրափակիչ քննություններ`}
      />

      {!published ? (
        <p className="empty">Քննատախտակը դեռ հրապարակված չէ։</p>
      ) : (
        <>
          {!student && (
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
          )}

          <section className="card card--flush">
            <DataTable
              rows={rows}
              empty="Քննություններ չկան"
              columns={[
                { key: "date", label: "Օր", className: "nowrap", render: (i) => formatDate(i.date) },
                { key: "time", label: "Ժամ" },
                { key: "group", label: "Խումբ", render: (i) => byId(data.groups, i.groupId)?.code },
                { key: "subject", label: "Առարկա", render: (i) => byId(data.subjects, i.subjectId)?.name },
                { key: "room", label: "Լսարան", render: (i) => byId(data.rooms, i.roomId)?.name },
                { key: "examiner", label: "Քննող", render: (i) => examinersLabel(data, i) },
              ]}
            />
          </section>
        </>
      )}
    </>
  );
}
