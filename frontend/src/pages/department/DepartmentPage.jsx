import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import { SheetStatusBadge } from "../../components/ui/Badge.jsx";
import { FilterBar, SelectFilter, SemesterFilter } from "../../components/ui/Filters.jsx";
import { ArrowRightIcon, EditIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { updateItem, useData } from "../../data/store.js";
import { byId, courseOf, responsibleLabel, sheetOfAssignment, teachersOfDepartment } from "../../data/queries.js";
import { COMMISSION_LABEL, CURRENT_TERM, CURRENT_YEAR, SHEET_STATUS } from "../../data/constants.js";
import { semesterKey } from "../../utils/semester.js";
import { fullName, toOptions } from "../../utils/format.js";

// Page for the ամբիոնի վարիչ: every subject of the ամբիոն, who is responsible
// for each grade sheet / exam, and which sheets wait for the վարիչ's check.

export default function DepartmentPage() {
  const data = useData();
  const { headOf } = useAuth();
  const [semester, setSemester] = useState(semesterKey(CURRENT_YEAR, CURRENT_TERM));
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null); // the assignment whose responsible teachers are being changed

  const teachers = teachersOfDepartment(data, headOf.id).filter((t) => t.active);

  const rows = data.assignments
    .filter((a) => a.semester === semester && byId(data.subjects, a.subjectId).departmentId === headOf.id)
    .map((a) => ({
      ...a,
      group: byId(data.groups, a.groupId),
      subject: courseOf(data, a),
      sheet: sheetOfAssignment(data, a.id),
    }))
    .filter((r) => !status || r.sheet?.status === status)
    .sort((a, b) => a.group.code.localeCompare(b.group.code) || a.subject.name.localeCompare(b.subject.name, "hy"));

  const waiting = rows.filter((r) => r.sheet?.status === "head_review").length;

  const fields = [
    { name: "commission", label: `${COMMISSION_LABEL} (ամբողջ ամբիոնը)`, type: "yesno", full: true },
    {
      name: "responsibleIds",
      label: "Պատասխանատու դասախոսներ",
      type: "checkboxes",
      required: true,
      full: true,
      options: teachers.map((t) => ({ value: t.id, label: fullName(t) })),
      hidden: (v) => v.commission,
    },
  ];

  const save = (values) => {
    updateItem("assignments", editing.id, { commission: values.commission, responsibleIds: values.responsibleIds });
    setEditing(null);
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (r) => r.group.code },
    { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
    { key: "lecturer", label: "Դասախոսություն", render: (r) => fullName(byId(data.users, r.lecturerId)) },
    {
      key: "lab",
      label: "Լաբ. / գործնական",
      render: (r) => (r.labTeacherId ? fullName(byId(data.users, r.labTeacherId)) : "—"),
    },
    {
      key: "responsible",
      label: "Պատասխանատու",
      render: (r) => (
        <div className="responsible-cell">
          <span>{responsibleLabel(data, r)}</span>
          {r.sheet?.status !== "approved" && (
            <button type="button" className="icon-btn" title="Փոխել պատասխանատուներին" onClick={() => setEditing(r)}>
              <EditIcon size={16} />
            </button>
          )}
        </div>
      ),
    },
    { key: "status", label: "Տեղեկագիր", render: (r) => r.sheet && <SheetStatusBadge status={r.sheet.status} /> },
    {
      key: "open",
      label: "",
      className: "table__actions",
      render: (r) =>
        r.sheet && (
          <Link to={`/sheets/${r.sheet.id}`} className="btn btn--ghost btn--sm">
            Բացել <ArrowRightIcon size={16} />
          </Link>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title={headOf.name}
        subtitle={waiting ? `${waiting} տեղեկագիր սպասում է ձեր ստուգմանը` : "Ստուգման սպասող տեղեկագրեր չկան"}
      />

      <FilterBar>
        <div className="filter-row">
          <SemesterFilter value={semester} onChange={setSemester} />
          <SelectFilter
            label="Տեղեկագրի կարգավիճակ"
            value={status}
            onChange={setStatus}
            allLabel="Բոլորը"
            options={toOptions(SHEET_STATUS)}
          />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={rows} empty="Այս կիսամյակում առարկաներ չկան" />
      </section>

      {editing && (
        <FormModal
          title={`Պատասխանատուներ · ${editing.group.code} · ${editing.subject.name}`}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
