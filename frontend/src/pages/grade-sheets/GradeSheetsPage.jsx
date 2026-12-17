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

// Տեղեկագրեր of the դեկանատ's ինստիտուտ.
// Filters: Ամբիոն → Մասնագիտություն (of the group) → Խումբ, then semester and status.
// The "Դասավանդող ամբիոն" column is the ամբիոն that teaches the subject and sends the sheet.

export default function GradeSheetsPage() {
  const navigate = useNavigate();
  const data = useVisibleData();
  const place = useStructureFilter(data);

  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [status, setStatus] = useState("");
  const [groupId, setGroupId] = useState("");

  const groupChoices = data.groups.filter((g) => place.specialtyMatches(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";

  const rows = data.sheets
    .map((s) => gradeSheetDetails(data, s))
    .filter(
      (d) =>
        d.assignment.semester === semester &&
        (!status || d.sheet.status === status) &&
        place.specialtyMatches(d.group.specialtyId) &&
        (!shownGroupId || d.group.id === shownGroupId),
    )
    .map((d) => ({ id: d.sheet.id, ...d }))
    .sort((a, b) => a.group.code.localeCompare(b.group.code) || a.subject.name.localeCompare(b.subject.name, "hy"));

  return (
    <>
      <PageTitle title="Տեղեկագրեր" subtitle="Ամբիոններից ստացված քննական տեղեկագրեր" />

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
          <SemesterFilter value={semester} onChange={setSemester} />
          <DropdownFilter
            label="Կարգավիճակ"
            value={status}
            onChange={setStatus}
            allLabel="Բոլորը"
            options={toSelectOptions(GRADE_SHEET_STATUSES)}
          />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable
          rows={rows}
          empty="Տեղեկագրեր չեն գտնվել"
          onRowClick={(r) => navigate(`/sheets/${r.id}`)}
          columns={[
            { key: "group", label: "Խումբ", render: (r) => r.group.code },
            { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
            { key: "department", label: "Դասավանդող ամբիոն", render: (r) => r.department.name },
            { key: "responsible", label: "Պատասխանատու", render: (r) => r.responsibleTeachersText },
            { key: "status", label: "Կարգավիճակ", render: (r) => <GradeSheetStatusBadge status={r.sheet.status} /> },
          ]}
        />
      </section>
    </>
  );
}
