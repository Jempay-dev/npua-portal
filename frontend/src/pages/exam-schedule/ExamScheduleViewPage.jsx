import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { FilterBar, DropdownFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { findById, examinersText } from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR } from "../../data/constants.js";
import { semesterKey, semesterLabel } from "../../helpers/semesters.js";
import { formatDate } from "../../helpers/format.js";

// Read-only exam schedule, shown only after the Ուսումնական մաս publishes it.
// Everyone sees only their own ինստիտուտ's exams:
//   դեկանատ, ամբիոն members → all of them (filters: Ամբիոն → Մասնագիտություն → Խումբ)
//   students                → only their own group

export default function ExamScheduleViewPage() {
  const data = useVisibleData();
  const { student } = useCurrentUser();
  const place = useStructureFilter(data);
  const [groupId, setGroupId] = useState("");
  const { items, published } = data.schedule;

  const groupChoices = data.groups.filter((g) => place.specialtyMatches(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";
  const rows = student
    ? items.filter((i) => i.groupId === student.groupId)
    : items.filter(
        (i) => groupChoices.some((g) => g.id === i.groupId) && (!shownGroupId || i.groupId === shownGroupId),
      );

  return (
    <>
      <PageTitle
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
          )}

          <section className="card card--flush">
            <DataTable
              rows={rows}
              empty="Քննություններ չկան"
              columns={[
                { key: "date", label: "Օր", className: "nowrap", render: (i) => formatDate(i.date) },
                { key: "time", label: "Ժամ" },
                { key: "group", label: "Խումբ", render: (i) => findById(data.groups, i.groupId)?.code },
                { key: "subject", label: "Առարկա", render: (i) => findById(data.subjects, i.subjectId)?.name },
                { key: "room", label: "Լսարան", render: (i) => findById(data.rooms, i.roomId)?.name },
                { key: "examiner", label: "Քննող", render: (i) => examinersText(data, i) },
              ]}
            />
          </section>
        </>
      )}
    </>
  );
}
