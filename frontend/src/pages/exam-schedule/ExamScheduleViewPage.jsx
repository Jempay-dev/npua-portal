// Քննատախտակ — looking at it (read only). It is shown only after the Ուսումնական մաս publishes it.
// Everyone sees only their own ինստիտուտ's exams:
//   դեկանատ, ամբիոն members → all of them (filters: Ամբիոն → Մասնագիտություն → Խումբ)
//   students                → only their own group

import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { FilterBar } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { findById, examinersText } from "../../data/lookups.js";
import { CURRENT_SEMESTER, semesterLabel } from "../../helpers/semesters.js";
import { formatDate } from "../../helpers/format.js";

export default function ExamScheduleViewPage() {
  const data = useVisibleData();
  const { student } = useCurrentUser();
  const structureFilter = useStructureFilter(data);
  const { exams, isPublished } = data.examSchedule;

  const rows = student
    ? exams.filter((exam) => exam.groupId === student.groupId)
    : exams.filter((exam) => structureFilter.groupMatches(exam.groupId));

  return (
    <>
      <PageTitle title="Քննատախտակ" subtitle={`${semesterLabel(CURRENT_SEMESTER)} · եզրափակիչ քննություններ`} />

      {!isPublished ? (
        <p className="empty-message">Քննատախտակը դեռ հրապարակված չէ։</p>
      ) : (
        <>
          {!student && (
            <FilterBar>
              <div className="filter-row">
                <StructureFilters filter={structureFilter} showGroup />
              </div>
            </FilterBar>
          )}

          <section className="card card--no-padding">
            <DataTable
              rows={rows}
              emptyText="Քննություններ չկան"
              columns={[
                { key: "date", label: "Օր", className: "one-line", render: (exam) => formatDate(exam.date) },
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
