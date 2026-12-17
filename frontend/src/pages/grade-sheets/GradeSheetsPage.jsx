// Տեղեկագրեր of the դեկանատ's ինստիտուտ; a row opens the grade sheet.
// Filters: Ամբիոն → Մասնագիտություն (of the group) → Խումբ, then the semester and the step (status).
// The "Դասավանդող ամբիոն" column is the ամբիոն that teaches the subject and sends the sheet.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, DropdownFilter, SemesterFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { useVisibleData } from "../../CurrentUser.jsx";
import { gradeSheetDetails } from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR, GRADE_SHEET_STATUSES } from "../../data/constants.js";
import { semesterKey } from "../../helpers/semesters.js";
import { toSelectOptions } from "../../helpers/format.js";

export default function GradeSheetsPage() {
  const navigate = useNavigate();
  const data = useVisibleData();
  const structureFilter = useStructureFilter(data);

  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [status, setStatus] = useState("");
  const [groupId, setGroupId] = useState("");

  const groupChoices = data.groups.filter((group) => structureFilter.specialtyMatches(group.specialtyId));
  const selectedGroupId = groupChoices.some((group) => group.id === groupId) ? groupId : "";

  const rows = data.gradeSheets
    .map((gradeSheet) => gradeSheetDetails(data, gradeSheet))
    .filter(
      (details) =>
        details.teachingAssignment.semester === semester &&
        (!status || details.gradeSheet.status === status) &&
        structureFilter.specialtyMatches(details.group.specialtyId) &&
        (!selectedGroupId || details.group.id === selectedGroupId),
    )
    .map((details) => ({ id: details.gradeSheet.id, ...details }))
    .sort(
      (first, second) =>
        first.group.code.localeCompare(second.group.code) ||
        first.subject.name.localeCompare(second.subject.name, "hy"),
    );

  return (
    <>
      <PageTitle title="Տեղեկագրեր" subtitle="Ամբիոններից ստացված քննական տեղեկագրեր" />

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
          <SemesterFilter value={semester} onChange={setSemester} />
          <DropdownFilter
            label="Կարգավիճակ"
            value={status}
            onChange={setStatus}
            allOptionLabel="Բոլորը"
            options={toSelectOptions(GRADE_SHEET_STATUSES)}
          />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable
          rows={rows}
          emptyText="Տեղեկագրեր չեն գտնվել"
          onRowClick={(row) => navigate(`/sheets/${row.id}`)}
          columns={[
            { key: "group", label: "Խումբ", render: (row) => row.group.code },
            { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
            { key: "department", label: "Դասավանդող ամբիոն", render: (row) => row.department.name },
            { key: "responsible", label: "Պատասխանատու", render: (row) => row.responsibleTeachersText },
            {
              key: "status",
              label: "Կարգավիճակ",
              render: (row) => <GradeSheetStatusBadge status={row.gradeSheet.status} />,
            },
          ]}
        />
      </section>
    </>
  );
}
