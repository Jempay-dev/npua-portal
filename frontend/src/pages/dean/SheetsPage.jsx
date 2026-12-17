import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { SheetStatusBadge } from "../../components/ui/Badge.jsx";
import { FilterBar, SelectFilter, SemesterFilter } from "../../components/ui/Filters.jsx";
import PlaceFilters, { usePlaceFilter } from "../../components/ui/PlaceFilters.jsx";
import { useInstituteData } from "../../context/AuthContext.jsx";
import { sheetDetails } from "../../data/queries.js";
import { CURRENT_TERM, CURRENT_YEAR, SHEET_STATUS } from "../../data/constants.js";
import { semesterKey } from "../../utils/semester.js";
import { toOptions } from "../../utils/format.js";

// Տեղեկագրեր of the դեկանատ's ինստիտուտ.
// Filters: Ամբիոն → Մասնագիտություն (of the group) → Խումբ, then semester and status.
// The "Դասավանդող ամբիոն" column is the ամբիոն that teaches the subject and sends the sheet.

export default function SheetsPage() {
  const navigate = useNavigate();
  const data = useInstituteData();
  const place = usePlaceFilter(data);

  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [status, setStatus] = useState("");
  const [groupId, setGroupId] = useState("");

  const groupChoices = data.groups.filter((g) => place.matchSpecialty(g.specialtyId));
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";

  const rows = data.sheets
    .map((s) => sheetDetails(data, s))
    .filter(
      (d) =>
        d.assignment.semester === semester &&
        (!status || d.sheet.status === status) &&
        place.matchSpecialty(d.group.specialtyId) &&
        (!shownGroupId || d.group.id === shownGroupId),
    )
    .map((d) => ({ id: d.sheet.id, ...d }))
    .sort((a, b) => a.group.code.localeCompare(b.group.code) || a.subject.name.localeCompare(b.subject.name, "hy"));

  return (
    <>
      <PageHeader title="Տեղեկագրեր" subtitle="Ամբիոններից ստացված քննական տեղեկագրեր" />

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
          <SemesterFilter value={semester} onChange={setSemester} />
          <SelectFilter
            label="Կարգավիճակ"
            value={status}
            onChange={setStatus}
            allLabel="Բոլորը"
            options={toOptions(SHEET_STATUS)}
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
            { key: "responsible", label: "Պատասխանատու", render: (r) => r.responsibleLabel },
            { key: "status", label: "Կարգավիճակ", render: (r) => <SheetStatusBadge status={r.sheet.status} /> },
          ]}
        />
      </section>
    </>
  );
}
