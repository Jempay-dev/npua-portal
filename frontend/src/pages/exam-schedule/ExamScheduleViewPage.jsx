// Քննատախտակ — looking at it (read only). It is shown only after the Ուսումնական մաս publishes it.
// Everyone sees only their own ինստիտուտ's exams:
//   դեկանատ, ամբիոն members → all of them (filters: Ամբիոն → Մասնագիտություն → Խումբ)
//   students                → only their own group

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

export default function ExamScheduleViewPage() {
  const data = useVisibleData();
  const { student } = useCurrentUser();
  const structureFilter = useStructureFilter(data);
  const [groupId, setGroupId] = useState("");
  const { exams, isPublished } = data.examSchedule;

  const groupChoices = data.groups.filter((group) => structureFilter.specialtyMatches(group.specialtyId));
  const selectedGroupId = groupChoices.some((group) => group.id === groupId) ? groupId : "";
  const rows = student
    ? exams.filter((exam) => exam.groupId === student.groupId)
    : exams.filter(
        (exam) =>
          groupChoices.some((group) => group.id === exam.groupId) &&
          (!selectedGroupId || exam.groupId === selectedGroupId),
      );

  return (
    <>
      <PageTitle
        title="Քննատախտակ"
        subtitle={`${semesterLabel(semesterKey(CURRENT_YEAR, CURRENT_TERM))} · եզրափակիչ քննություններ`}
      />

      {!isPublished ? (
        <p className="empty">Քննատախտակը դեռ հրապարակված չէ։</p>
      ) : (
        <>
          {!student && (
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
          )}

          <section className="card card--flush">
            <DataTable
              rows={rows}
              emptyText="Քննություններ չկան"
              columns={[
                { key: "date", label: "Օր", className: "nowrap", render: (exam) => formatDate(exam.date) },
                { key: "startTime", label: "Ժամ" },
                { key: "group", label: "Խումբ", render: (exam) => findById(data.groups, exam.groupId)?.code },
                { key: "subject", label: "Առարկա", render: (exam) => findById(data.subjects, exam.subjectId)?.name },
                { key: "room", label: "Լսարան", render: (exam) => findById(data.rooms, exam.roomId)?.name },
                { key: "examiner", label: "Քննող", render: (exam) => examinersText(data, exam) },
              ]}
            />
          </section>
        </>
      )}
    </>
  );
}
