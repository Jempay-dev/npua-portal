import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import Badge from "../../components/common/Badge.jsx";
import ActivationCodeDialog, { newActivationCode } from "../../components/common/ActivationCodeDialog.jsx";
import { FilterBar, SearchBox, ToggleButtons, DropdownFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { ChartIcon, EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, updateDatabase, updateItem } from "../../data/database.js";
import { findById, departmentOfGroup, instituteShortNameOf, specialtyOfGroup } from "../../data/lookups.js";
import { CURRENT_YEAR, FUNDING_TYPES, GENDERS, DEGREE_LEVELS } from "../../data/constants.js";
import { studyYearLabel, groupStudyYear } from "../../helpers/semesters.js";
import { formatDate, fullName, textMatches, toSelectOptions } from "../../helpers/format.js";

// Ուսանողներ: the դեկանատ adds / edits its ինստիտուտ's students; the Ուսումնական մաս sees every student, view only.
// A student's Աստիճան and Կուրս come from their group (same filters as on Խմբեր).

export default function StudentsPage() {
  const data = useVisibleData();
  const { can, isAcademicOffice } = useCurrentUser();
  const canEdit = can("editData");
  const canManageAccounts = can("manageAccounts");
  const [params] = useSearchParams();

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(params.get("group") ?? "");
  const [funding, setFunding] = useState("");
  const [admissionYear, setAdmissionYear] = useState("");
  const [level, setLevel] = useState("");
  const [course, setCourse] = useState("");
  const place = useStructureFilter(data);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, student = edit
  const [codeFor, setCodeFor] = useState(null); // account whose activation code is shown

  const groupOf = (s) => findById(data.groups, s.groupId);

  // Only groups that fit the chosen ինստիտուտ / ամբիոն / մասնագիտություն / աստիճան / կուրս can be picked.
  const groupChoices = data.groups.filter(
    (g) =>
      place.specialtyMatches(g.specialtyId) &&
      (!level || g.level === level) &&
      (!course || groupStudyYear(g, CURRENT_YEAR) === Number(course)),
  );
  const shownGroupId = groupChoices.some((g) => g.id === groupId) ? groupId : "";

  const students = data.students.filter(
    (s) =>
      groupChoices.some((g) => g.id === s.groupId) &&
      (!shownGroupId || s.groupId === shownGroupId) &&
      (!funding || s.funding === funding) &&
      (!admissionYear || s.admissionDate?.startsWith(admissionYear)) &&
      textMatches(fullName(s), search),
  );

  // Years that actually appear in the data, newest first.
  const admissionYears = [...new Set(data.students.map((s) => s.admissionDate?.slice(0, 4)).filter(Boolean))]
    .sort()
    .reverse();

  const clearFilters = () => {
    setSearch("");
    setGroupId("");
    setFunding("");
    setAdmissionYear("");
    setLevel("");
    setCourse("");
    place.clear();
  };

  const fields = [
    {
      name: "groupId",
      label: "Խումբ",
      type: "select",
      required: true,
      options: data.groups.map((g) => ({ value: g.id, label: g.code })),
    },
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    { name: "gender", label: "Սեռ", type: "select", required: true, options: toSelectOptions(GENDERS) },
    { name: "birthDate", label: "Ծննդյան ամսաթիվ", type: "date" },
    { name: "admissionDate", label: "Ընդունման ամսաթիվ", type: "date" },
    { name: "orderNo", label: "Ընդունման հրաման" },
    {
      name: "funding",
      label: "Ուսուցման վճար",
      type: "select",
      required: true,
      options: toSelectOptions(FUNDING_TYPES),
    },
    { name: "passport", label: "Անձնագիր" },
    { name: "phone", label: "Հեռախոս" },
    { name: "admissionScore", label: "Ընդունելության միավոր", type: "number" },
    { name: "email", label: "Համալսարանական էլ. հասցե", type: "email", required: true, full: true },
    { name: "address", label: "Հասցե", full: true },
  ];

  const accountOf = (student) => data.users.find((u) => u.studentId === student.id);

  const save = (values) => {
    const email = values.email.trim().toLowerCase();
    // The email may already belong to this student's own account, but to nobody else.
    const ownAccount = editing.id ? accountOf(editing) : null;
    // Emails are unique in the whole university, not only in this ինստիտուտ.
    const taken = readDatabase().users.some((u) => u.email === email && u.id !== ownAccount?.id);
    if (taken) return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
    const student = { ...values, email };

    if (editing.id) {
      updateItem("students", editing.id, student);
      // Keep the student's account (if any) in step with the record.
      const account = accountOf(editing);
      if (account)
        updateItem("users", account.id, {
          email,
          lastName: student.lastName,
          firstName: student.firstName,
          middleName: student.middleName,
        });
    } else {
      addItem("students", { id: newId("st"), ...student });
    }
    setEditing(null);
  };

  const remove = (student) => {
    if (!confirm(`Ջնջե՞լ ${fullName(student)} ուսանողին (և նրա հաշիվը)։`)) return;
    const current = readDatabase();
    updateDatabase({
      students: current.students.filter((s) => s.id !== student.id),
      users: current.users.filter((u) => u.studentId !== student.id),
    });
  };

  // Student accounts work like staff accounts: inactive until activated with the code.
  const createAccount = (student) => {
    if (readDatabase().users.some((u) => u.email === student.email)) return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
    const user = {
      id: newId("us"),
      type: "student",
      studentId: student.id,
      lastName: student.lastName,
      firstName: student.firstName,
      middleName: student.middleName,
      departmentId: null,
      position: "Ուսանող",
      email: student.email,
      password: null,
      active: false,
      activationCode: newActivationCode(),
      permissions: [],
    };
    addItem("users", user);
    setCodeFor(user);
  };

  const newCode = (account) => {
    const activationCode = newActivationCode();
    updateItem("users", account.id, { activationCode, active: false, password: null });
    setCodeFor({ ...account, activationCode });
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (s) => findById(data.groups, s.groupId)?.code },
    { key: "name", label: "Ազգանուն Անուն Հայրանուն", className: "nowrap", render: (s) => fullName(s) },
    { key: "gender", label: "Սեռ", render: (s) => GENDERS[s.gender] },
    { key: "birthDate", label: "Ծննդյան ամսաթիվ", render: (s) => formatDate(s.birthDate) },
    {
      key: "admission",
      label: "Ընդունման ամսաթիվ (հրաման)",
      render: (s) => `${formatDate(s.admissionDate)} (${s.orderNo || "—"})`,
    },
    { key: "funding", label: "Վճար", render: (s) => FUNDING_TYPES[s.funding]?.label },
    isAcademicOffice && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (s) => instituteShortNameOf(data, departmentOfGroup(data, groupOf(s))),
    },
    { key: "department", label: "Ամբիոն", render: (s) => departmentOfGroup(data, groupOf(s))?.name ?? "—" },
    {
      key: "specialty",
      label: "Մասնագիտություն",
      render: (s) => specialtyOfGroup(data, groupOf(s))?.name ?? "—",
    },
    { key: "qualification", label: "Որակավորում", render: (s) => specialtyOfGroup(data, groupOf(s))?.qualification },
    { key: "passport", label: "Անձնագիր" },
    { key: "phone", label: "Հեռախոս", className: "nowrap" },
    { key: "email", label: "Էլ. հասցե" },
    { key: "address", label: "Հասցե" },
    { key: "admissionScore", label: "Ընդ. միավոր" },
    {
      key: "account",
      label: "Հաշիվ",
      className: "nowrap",
      render: (s) => {
        const account = accountOf(s);
        if (account?.active) return <Badge tone="success">Ակտիվ</Badge>;
        if (!canManageAccounts) return account ? <Badge tone="warning">Սպասում է</Badge> : "—";
        return account ? (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => newCode(account)}>
            Նոր կոդ
          </button>
        ) : (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => createAccount(s)}>
            Ստեղծել հաշիվ
          </button>
        );
      },
    },
    {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (s) => (
        <div className="row-actions">
          <Link to={`/students/${s.id}/transcript`} className="icon-btn" title="Ակադեմիական տեղեկանք">
            <ChartIcon />
          </Link>
          {canEdit && (
            <>
              <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(s)}>
                <EditIcon />
              </button>
              <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(s)}>
                <TrashIcon />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        title="Ուսանողներ"
        subtitle={`${students.length} ուսանող`}
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել ուսանող
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվան" />
        <div className="filter-row">
          <StructureFilters place={place} />
          <DropdownFilter
            label="Խումբ"
            value={shownGroupId}
            onChange={setGroupId}
            allLabel="Բոլոր խմբերը"
            options={groupChoices.map((g) => ({ value: g.id, label: g.code }))}
          />
          <DropdownFilter
            label="Ընդունման տարի"
            value={admissionYear}
            onChange={setAdmissionYear}
            allLabel="Բոլոր տարիները"
            options={admissionYears.map((y) => ({ value: y, label: y }))}
          />
          <DropdownFilter
            label="Ուսուցման վճար"
            value={funding}
            onChange={setFunding}
            allLabel="Բոլորը"
            options={toSelectOptions(FUNDING_TYPES)}
          />
        </div>
        <div className="filter-row filter-row--end">
          <ToggleButtons
            label="Աստիճան"
            value={level}
            onChange={setLevel}
            options={[
              { value: "", label: "Բոլորը" },
              ...Object.entries(DEGREE_LEVELS).map(([value, l]) => ({ value, label: l.label })),
            ]}
          />
          <ToggleButtons
            label="Կուրս"
            value={course}
            onChange={setCourse}
            options={[
              { value: "", label: "Բոլորը" },
              ...[1, 2, 3, 4].map((c) => ({ value: String(c), label: studyYearLabel(c).replace(" կուրս", "") })),
            ]}
          />
          <button type="button" className="link-btn" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns.filter(Boolean)} rows={students} empty="Ուսանողներ չեն գտնվել" />
      </section>

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել ուսանողին" : "Նոր ուսանող"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {codeFor && <ActivationCodeDialog user={codeFor} onClose={() => setCodeFor(null)} />}
    </>
  );
}
