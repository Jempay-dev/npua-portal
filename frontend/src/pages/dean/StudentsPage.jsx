import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import Badge from "../../components/ui/Badge.jsx";
import ActivationCodeModal, { randomCode } from "../../components/ui/ActivationCodeModal.jsx";
import { FilterBar, SearchBox, SelectFilter } from "../../components/ui/Filters.jsx";
import { ChartIcon, EditIcon, PlusIcon, TrashIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { addItem, getData, newId, setValues, updateItem, useData } from "../../data/store.js";
import { byId, specialtyOf } from "../../data/queries.js";
import { FUNDING, GENDERS } from "../../data/constants.js";
import { formatDate, fullName, matches, toOptions } from "../../utils/format.js";

export default function StudentsPage() {
  const data = useData();
  const { can } = useAuth();
  const canEdit = can("editData");
  const canManageAccounts = can("manageAccounts");
  const [params] = useSearchParams();

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState(params.get("group") ?? "");
  const [funding, setFunding] = useState("");
  const [editing, setEditing] = useState(null); // null = closed, {} = new, student = edit
  const [codeFor, setCodeFor] = useState(null); // account whose activation code is shown

  const students = data.students.filter(
    (s) =>
      (!groupId || s.groupId === groupId) &&
      (!funding || s.funding === funding) &&
      (matches(fullName(s), search) || matches(s.studentNo, search))
  );

  const fields = [
    { name: "groupId", label: "Խումբ", type: "select", required: true, options: data.groups.map((g) => ({ value: g.id, label: g.code })) },
    { name: "studentNo", label: "Ուսանողական №", required: true },
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    { name: "gender", label: "Սեռ", type: "select", required: true, options: toOptions(GENDERS) },
    { name: "birthDate", label: "Ծննդյան ամսաթիվ", type: "date" },
    { name: "admissionDate", label: "Ընդունման ամսաթիվ", type: "date" },
    { name: "orderNo", label: "Ընդունման հրաման" },
    { name: "funding", label: "Ուսուցման վճար", type: "select", required: true, options: toOptions(FUNDING) },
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
    const taken = data.users.some((u) => u.email === email && u.id !== ownAccount?.id);
    if (taken) return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
    const student = { ...values, email };

    if (editing.id) {
      updateItem("students", editing.id, student);
      // Keep the student's account (if any) in step with the record.
      const account = accountOf(editing);
      if (account) updateItem("users", account.id, { email, lastName: student.lastName, firstName: student.firstName, middleName: student.middleName });
    } else {
      addItem("students", { id: newId("st"), ...student });
    }
    setEditing(null);
  };

  const remove = (student) => {
    if (!confirm(`Ջնջե՞լ ${fullName(student)} ուսանողին (և նրա հաշիվը)։`)) return;
    const current = getData();
    setValues({
      students: current.students.filter((s) => s.id !== student.id),
      users: current.users.filter((u) => u.studentId !== student.id),
    });
  };

  // Student accounts work like staff accounts: inactive until activated with the code.
  const createAccount = (student) => {
    if (data.users.some((u) => u.email === student.email)) return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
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
      activationCode: randomCode(),
      permissions: [],
    };
    addItem("users", user);
    setCodeFor(user);
  };

  const newCode = (account) => {
    const activationCode = randomCode();
    updateItem("users", account.id, { activationCode, active: false, password: null });
    setCodeFor({ ...account, activationCode });
  };

  const columns = [
    { key: "group", label: "Խումբ", render: (s) => byId(data.groups, s.groupId)?.code },
    { key: "studentNo", label: "Ուսանողական №" },
    { key: "name", label: "Ազգանուն Անուն Հայրանուն", className: "nowrap", render: (s) => fullName(s) },
    { key: "gender", label: "Սեռ", render: (s) => GENDERS[s.gender] },
    { key: "birthDate", label: "Ծննդյան ամսաթիվ", render: (s) => formatDate(s.birthDate) },
    {
      key: "admission",
      label: "Ընդունման ամսաթիվ (հրաման)",
      render: (s) => `${formatDate(s.admissionDate)} (${s.orderNo || "—"})`,
    },
    { key: "funding", label: "Վճար", render: (s) => FUNDING[s.funding]?.label },
    {
      key: "specialty",
      label: "Մասնագիտություն",
      render: (s) => specialtyOf(byId(data.groups, s.groupId))?.name ?? "—",
    },
    { key: "qualification", label: "Որակավորում", render: (s) => specialtyOf(byId(data.groups, s.groupId))?.qualification },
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
      <PageHeader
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
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվան կամ ուսանողական համարի" />
        <div className="filter-row">
          <SelectFilter
            label="Խումբ"
            value={groupId}
            onChange={setGroupId}
            allLabel="Բոլոր խմբերը"
            options={data.groups.map((g) => ({ value: g.id, label: g.code }))}
          />
          <SelectFilter label="Ուսուցման վճար" value={funding} onChange={setFunding} allLabel="Բոլորը" options={toOptions(FUNDING)} />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={students} empty="Ուսանողներ չեն գտնվել" />
      </section>

      {editing && (
        <FormModal
          title={editing.id ? "Խմբագրել ուսանողին" : "Նոր ուսանող"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {codeFor && <ActivationCodeModal user={codeFor} onClose={() => setCodeFor(null)} />}
    </>
  );
}
