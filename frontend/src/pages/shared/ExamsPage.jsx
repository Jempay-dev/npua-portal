import { useState } from "react";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import { FilterBar, SelectFilter } from "../../components/ui/Filters.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../data/store.js";
import { byId, examinersLabel } from "../../data/queries.js";
import { CURRENT_TERM, CURRENT_YEAR } from "../../data/constants.js";
import { semesterKey, semesterLabel } from "../../utils/semester.js";
import { formatDate } from "../../utils/format.js";

// Read-only exam schedule, shown only after the դեկանատ publishes it.
//   ամբիոն members → the whole schedule (with a group filter)
//   students       → only their own group

export default function ExamsPage() {
  const data = useData();
  const { student } = useAuth();
  const [groupId, setGroupId] = useState("");
  const { items, published } = data.schedule;

  const shownGroup = student ? student.groupId : groupId;
  const rows = items.filter((i) => !shownGroup || i.groupId === shownGroup);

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
                <SelectFilter
                  label="Խումբ"
                  value={groupId}
                  onChange={setGroupId}
                  allLabel="Բոլոր խմբերը"
                  options={data.groups.map((g) => ({ value: g.id, label: g.code }))}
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
