// Օգտատերեր: staff accounts only (Դեկանատ and Ամբիոն). Student accounts are made on the Ուսանողներ page.
// The դեկանատ manages its own ինստիտուտ's accounts. The Ուսումնական մաս sees every staff account, view only
// (it creates the first դեկանատ account of an ինստիտուտ on the ինստիտուտ's page).

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import ActivationCodeDialog from "../../components/common/ActivationCodeDialog.jsx";
import { AccountStatusBadge } from "../../components/common/Badge.jsx";
import { FilterBar, SearchBox, DropdownFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, readDatabase, newId, removeItem, updateItem } from "../../data/database.js";
import { findById, instituteShortNameOf } from "../../data/lookups.js";
import { PERMISSIONS, POSITIONS, STAFF_ACCOUNT_TYPES } from "../../data/constants.js";
import { newActivationCode, newCodeQuestion } from "../../rules/accounts.js";
import { giveNewActivationCode } from "../../data/accounts.js";
import { fullName, textMatches, toSelectOptions } from "../../helpers/format.js";

export default function UsersPage() {
  const data = useVisibleData();
  const { user, hasPermission, isAcademicOffice } = useCurrentUser();
  const canEdit = hasPermission("manageAccounts");

  const [search, setSearch] = useState("");
  const [accountType, setAccountType] = useState("");
  const structureFilter = useStructureFilter(data);
  const [editing, setEditing] = useState(null); // null = form closed, {…} = a new account, an account = edit it
  const [accountWithNewCode, setAccountWithNewCode] = useState(null); // whose activation code is shown

  const accounts = data.users.filter(
    (account) =>
      (account.type === "deansOffice" || account.type === "teacher") &&
      // A դեկանատ account has an ինստիտուտ but no ամբիոն.
      (account.type === "deansOffice"
        ? !structureFilter.departmentId && structureFilter.instituteMatches(account.instituteId)
        : structureFilter.departmentMatches(account.departmentId)) &&
      (textMatches(fullName(account), search) || textMatches(account.email, search)) &&
      (!accountType || account.type === accountType),
  );

  const departmentOptions = data.departments.map((department) => ({ value: department.id, label: department.name }));

  const fields = [
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    { name: "email", label: "Էլ. հասցե", type: "email", required: true },
    { name: "type", label: "Տեսակ", type: "select", required: true, options: toSelectOptions(STAFF_ACCOUNT_TYPES) },
    {
      name: "position",
      label: "Պաշտոն",
      type: "select",
      options: [...POSITIONS, "Դեկան"].map((position) => ({ value: position, label: position })),
    },
    {
      name: "departmentId",
      label: "Ամբիոն",
      type: "select",
      required: true,
      fullWidth: true,
      options: departmentOptions,
      hiddenWhen: (values) => values.type !== "teacher",
    },
    {
      name: "permissions",
      label: "Թույլտվություններ",
      type: "checkboxes",
      fullWidth: true,
      options: toSelectOptions(PERMISSIONS),
    },
  ];

  const save = (values) => {
    const email = values.email.trim().toLowerCase();
    // Emails are unique in the whole university, not only in this ինստիտուտ.
    if (readDatabase().users.some((account) => account.email === email && account.id !== editing.id)) {
      return alert("Այս էլ. հասցեով օգտատեր արդեն կա։");
    }
    const changes = {
      ...values,
      email,
      departmentId: values.type === "teacher" ? values.departmentId : null,
      instituteId: values.type === "deansOffice" ? user.instituteId : null, // a դեկանատ account of my ինստիտուտ
    };

    if (editing.id) {
      updateItem("users", editing.id, changes);
    } else {
      // New accounts start inactive; the person activates the account with the one-time code.
      const account = {
        id: newId("u"),
        ...changes,
        password: null,
        isActive: false,
        activationCode: newActivationCode(),
      };
      addItem("users", account);
      setAccountWithNewCode(account);
    }
    setEditing(null);
  };

  const giveNewCode = (account) => {
    if (account.isActive && !confirm(newCodeQuestion(account))) return;
    setAccountWithNewCode(giveNewActivationCode(account));
  };

  const remove = (account) => {
    if (data.departments.some((department) => department.headId === account.id)) {
      return alert("Սա ամբիոնի վարիչ է։ Նախ նշանակեք այլ վարիչ։");
    }
    // A teacher named in the workload (also of past semesters) stays, so the grade sheets keep their name.
    const teachingCount = readDatabase().teachingAssignments.filter(
      (assignment) =>
        assignment.lecturerId === account.id ||
        assignment.labTeacherId === account.id ||
        assignment.responsibleTeacherIds.includes(account.id),
    ).length;
    if (teachingCount > 0) {
      return alert(
        `Այս դասախոսը նշված է բեռնվածության մեջ (${teachingCount} կապ)։ ` +
          "Նրան հնարավոր չէ ջնջել, որպեսզի տեղեկագրերում նրա անունը պահպանվի։",
      );
    }
    if (confirm(`Ջնջե՞լ ${fullName(account)} օգտատիրոջը։`)) removeItem("users", account.id);
  };

  const columns = [
    { key: "name", label: "Անուն Ազգանուն", className: "nowrap", render: (account) => fullName(account) },
    { key: "email", label: "Էլ. հասցե" },
    { key: "type", label: "Տեսակ", render: (account) => STAFF_ACCOUNT_TYPES[account.type] },
    isAcademicOffice && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (account) =>
        account.type === "deansOffice"
          ? findById(data.institutes, account.instituteId)?.shortName
          : instituteShortNameOf(data, findById(data.departments, account.departmentId)),
    },
    {
      key: "department",
      label: "Ամբիոն",
      render: (account) => findById(data.departments, account.departmentId)?.name ?? "—",
    },
    { key: "position", label: "Պաշտոն" },
    {
      key: "permissions",
      label: "Թույլտվություններ",
      render: (account) => (
        <div className="chips">
          {account.permissions.map((permission) => (
            <span key={permission} className="chip chip--sm">
              {PERMISSIONS[permission]}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "status",
      label: "Կարգավիճակ",
      render: (account) => <AccountStatusBadge account={account} />,
    },
    canEdit && {
      key: "actions",
      label: "",
      className: "table__actions",
      render: (account) => (
        <div className="row-actions">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => giveNewCode(account)}>
            Նոր կոդ
          </button>
          <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(account)}>
            <EditIcon />
          </button>
          {account.id !== user.id && (
            <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(account)}>
              <TrashIcon />
            </button>
          )}
        </div>
      ),
    },
  ].filter(Boolean);

  return (
    <>
      <PageTitle
        title="Օգտատերեր"
        subtitle={`${accounts.length} հաշիվ`}
        buttons={
          canEdit && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setEditing({ type: "teacher", permissions: ["enterGrades", "sendGradeSheet"] })}
            >
              <PlusIcon /> Նոր հաշիվ
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ անվան կամ էլ. հասցեի" />
        <div className="filter-row">
          <StructureFilters filter={structureFilter} showSpecialty={false} />
          <DropdownFilter
            label="Տեսակ"
            value={accountType}
            onChange={setAccountType}
            allOptionLabel="Բոլորը"
            options={toSelectOptions(STAFF_ACCOUNT_TYPES)}
          />
        </div>
      </FilterBar>

      <section className="card card--flush">
        <DataTable columns={columns} rows={accounts} emptyText="Օգտատերեր չեն գտնվել" />
      </section>

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել հաշիվը" : "Նոր հաշիվ"}
          submitLabel={editing.id ? "Պահպանել" : "Ստեղծել"}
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
