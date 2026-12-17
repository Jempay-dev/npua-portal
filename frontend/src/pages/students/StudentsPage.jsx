// Ուսանողներ: the դեկանատ adds / edits its ինստիտուտ's students and makes their accounts;
// the Ուսումնական մաս sees every student, view only.
// A student's Աստիճան and Կուրս come from their group (the same filters as on Խմբեր).
// Opened with ?group=… (from a group card), the list starts filtered to that group.

import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { AccountStatusBadge } from "../../components/common/Badge.jsx";
import ActivationCodeDialog from "../../components/common/ActivationCodeDialog.jsx";
import {
  FilterBar,
  SearchBox,
  DropdownFilter,
  DegreeLevelFilter,
  StudyYearFilter,
} from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { DeleteButton, EditButton } from "../../components/common/IconButtons.jsx";
import { ChartIcon, PlusIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, updateDatabase, updateItem } from "../../data/database.js";
import { addAccount, giveNewActivationCode } from "../../data/accounts.js";
import {
  findById,
  departmentOfGroup,
  instituteShortNameOf,
  levelOfGroup,
  specialtyOfGroup,
} from "../../data/lookups.js";
import { CURRENT_YEAR, FUNDING_TYPES, GENDERS } from "../../data/constants.js";
import { groupStudyYear } from "../../helpers/semesters.js";
import { formatDate, fullName, textMatches, toSelectOptions } from "../../helpers/format.js";

export default function StudentsPage() {
  const data = useVisibleData();
  const { hasPermission, isAcademicOffice } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");
  const canManageAccounts = hasPermission("manageAccounts");
  const [addressParameters] = useSearchParams();

  const [search, setSearch] = useState("");
  const [funding, setFunding] = useState("");
  const [admissionYear, setAdmissionYear] = useState("");
  const [level, setLevel] = useState("");
  const [studyYear, setStudyYear] = useState("");
  // Only groups that fit the chosen ինստիտուտ / ամբիոն / մասնագիտություն / աստիճան / կուրս can be picked.
  const structureFilter = useStructureFilter(data, {
    initialGroupId: addressParameters.get("group") ?? "",
    extraGroupTest: (group) =>
      (!level || levelOfGroup(data, group) === level) &&
      (!studyYear || groupStudyYear(group, CURRENT_YEAR) === Number(studyYear)),
  });
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new student, a student = edit them
  const [accountWithNewCode, setAccountWithNewCode] = useState(null); // whose activation code is shown

  const groupOf = (student) => findById(data.groups, student.groupId);

  const students = data.students.filter(
    (student) =>
      structureFilter.groupMatches(student.groupId) &&
      (!funding || student.funding === funding) &&
      (!admissionYear || student.admissionDate?.startsWith(admissionYear)) &&
      textMatches(fullName(student), search),
  );

  // Years that actually appear in the data, newest first.
  const admissionYears = [
    ...new Set(data.students.map((student) => student.admissionDate?.slice(0, 4)).filter(Boolean)),
  ]
    .sort()
    .reverse();

  const clearFilters = () => {
    setSearch("");
    setFunding("");
    setAdmissionYear("");
    setLevel("");
    setStudyYear("");
    structureFilter.clear();
  };

  const fields = [
    {
      name: "groupId",
      label: "Խումբ",
      type: "select",
      required: true,
      options: data.groups.map((group) => ({ value: group.id, label: group.code })),
    },
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    { name: "gender", label: "Սեռ", type: "select", required: true, options: toSelectOptions(GENDERS) },
    { name: "birthDate", label: "Ծննդյան ամսաթիվ", type: "date" },
    { name: "admissionDate", label: "Ընդունման ամսաթիվ", type: "date" },
    { name: "admissionOrder", label: "Ընդունման հրաման" },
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
    { name: "email", label: "Համալսարանական էլ. հասցե", type: "email", required: true, fullWidth: true },
    { name: "address", label: "Հասցե", fullWidth: true },
  ];

  const accountOf = (student) => data.users.find((account) => account.studentId === student.id);

  const save = (values) => {
    const email = values.email.trim().toLowerCase();
    // The email may already belong to this student's own account, but to nobody else.
    const ownAccount = editing.id ? accountOf(editing) : null;
    // Emails are unique in the whole university, not only in this ինստիտուտ.
    const isTaken = readDatabase().users.some((account) => account.email === email && account.id !== ownAccount?.id);
    if (isTaken) return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
    if (readDatabase().students.some((other) => other.email === email && other.id !== editing.id)) {
      return alert("Այս էլ. հասցեն արդեն նշված է մեկ այլ ուսանողի համար։");
    }
    const student = { ...values, email };

    if (editing.id) {
      updateItem("students", editing.id, student);
      // Keep the student's account (if there is one) in step with the record.
      const account = accountOf(editing);
      if (account) {
        updateItem("users", account.id, {
          email,
          lastName: student.lastName,
          firstName: student.firstName,
          middleName: student.middleName,
        });
      }
    } else {
      addItem("students", { id: newId("st"), ...student });
    }
    setEditing(null);
  };

  const remove = (student) => {
    if (!confirm(`Ջնջե՞լ ${fullName(student)} ուսանողին (և նրա հաշիվը)։`)) return;
    const current = readDatabase();
    updateDatabase({
      students: current.students.filter((other) => other.id !== student.id),
      users: current.users.filter((account) => account.studentId !== student.id),
    });
  };

  // Student accounts work like staff accounts: inactive until activated with the code.
  const createAccount = (student) => {
    if (readDatabase().users.some((account) => account.email === student.email)) {
      return alert("Այս էլ. հասցեով հաշիվ արդեն կա։");
    }
    const account = addAccount(
      {
        type: "student",
        studentId: student.id,
        lastName: student.lastName,
        firstName: student.firstName,
        middleName: student.middleName,
        departmentId: null,
        position: "Ուսանող",
        email: student.email,
        permissions: [],
      },
      "us",
    );
    setAccountWithNewCode(account);
  };

  // The button is shown only for accounts that are not active, so nobody is signed out by it.
  const giveNewCode = (account) => setAccountWithNewCode(giveNewActivationCode(account));

  const columns = [
    { key: "group", label: "Խումբ", render: (student) => groupOf(student)?.code },
    { key: "name", label: "Ազգանուն Անուն Հայրանուն", className: "one-line", render: (student) => fullName(student) },
    { key: "gender", label: "Սեռ", render: (student) => GENDERS[student.gender] },
    { key: "birthDate", label: "Ծննդյան ամսաթիվ", render: (student) => formatDate(student.birthDate) },
    {
      key: "admission",
      label: "Ընդունման ամսաթիվ (հրաման)",
      render: (student) => `${formatDate(student.admissionDate)} (${student.admissionOrder || "—"})`,
    },
    { key: "funding", label: "Վճար", render: (student) => FUNDING_TYPES[student.funding]?.label },
    isAcademicOffice && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (student) => instituteShortNameOf(data, departmentOfGroup(data, groupOf(student))),
    },
    {
      key: "department",
      label: "Ամբիոն",
      render: (student) => departmentOfGroup(data, groupOf(student))?.name ?? "—",
    },
    {
      key: "specialty",
      label: "Մասնագիտություն",
      render: (student) => specialtyOfGroup(data, groupOf(student))?.name ?? "—",
    },
    {
      key: "qualification",
      label: "Որակավորում",
      render: (student) => specialtyOfGroup(data, groupOf(student))?.qualification,
    },
    { key: "passport", label: "Անձնագիր" },
    { key: "phone", label: "Հեռախոս", className: "one-line" },
    { key: "email", label: "Էլ. հասցե" },
    { key: "address", label: "Հասցե" },
    { key: "admissionScore", label: "Ընդ. միավոր" },
    {
      key: "account",
      label: "Հաշիվ",
      className: "one-line",
      render: (student) => {
        const account = accountOf(student);
        if (account?.isActive) return <AccountStatusBadge account={account} />;
        if (!canManageAccounts) return account ? <AccountStatusBadge account={account} /> : "—";
        return account ? (
          <button type="button" className="button button--plain button--small" onClick={() => giveNewCode(account)}>
            Նոր կոդ
          </button>
        ) : (
          <button type="button" className="button button--plain button--small" onClick={() => createAccount(student)}>
            Ստեղծել հաշիվ
          </button>
        );
      },
    },
    {
      key: "actions",
      label: "",
      className: "table__buttons",
      render: (student) => (
        <div className="row-buttons">
          <Link to={`/students/${student.id}/transcript`} className="icon-button" title="Ակադեմիական տեղեկանք">
            <ChartIcon />
          </Link>
          {canEdit && (
            <>
              <EditButton onClick={() => setEditing(student)} />
              <DeleteButton onClick={() => remove(student)} />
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
        buttons={
          canEdit && (
            <button type="button" className="button button--main" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել ուսանող
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվան" />
        <div className="filter-row">
          <StructureFilters filter={structureFilter} showGroup />
          <DropdownFilter
            label="Ընդունման տարի"
            value={admissionYear}
            onChange={setAdmissionYear}
            allOptionLabel="Բոլոր տարիները"
            options={admissionYears.map((year) => ({ value: year, label: year }))}
          />
          <DropdownFilter
            label="Ուսուցման վճար"
            value={funding}
            onChange={setFunding}
            allOptionLabel="Բոլորը"
            options={toSelectOptions(FUNDING_TYPES)}
          />
        </div>
        <div className="filter-row filter-row--end">
          <DegreeLevelFilter value={level} onChange={setLevel} />
          <StudyYearFilter value={studyYear} onChange={setStudyYear} />
          <button type="button" className="link-button" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--no-padding">
        <DataTable columns={columns.filter(Boolean)} rows={students} emptyText="Ուսանողներ չեն գտնվել" />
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

      {accountWithNewCode && (
        <ActivationCodeDialog user={accountWithNewCode} onClose={() => setAccountWithNewCode(null)} />
      )}
    </>
  );
}
