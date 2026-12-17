// One ինստիտուտ (/institutes/:id, Ուսումնական մաս only).
// Դեկանատ: the Ուսումնական մաս creates its accounts (inactive, with a 6-digit code, like every account),
// can edit them, send a new code, deactivate or delete them. Everyone else in the ինստիտուտ is then
// created by its դեկանատ. Ամբիոններ: view only, each opens its own page.

import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import Badge from "../../components/common/Badge.jsx";
import ActivationCodeDialog from "../../components/common/ActivationCodeDialog.jsx";
import { ArrowLeftIcon, EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { addItem, readDatabase, newId, removeItem, updateItem, useDatabase } from "../../data/database.js";
import { findById, dataOfInstitute, specialtiesOfDepartment, teachersOfDepartment } from "../../data/lookups.js";
import { PERMISSIONS } from "../../data/constants.js";
import { newActivationCode } from "../../rules/accounts.js";
import { fullName, toSelectOptions } from "../../helpers/format.js";

const DEANS_OFFICE_POSITIONS = ["Դեկան", "Փոխդեկան", "Մասնագետ"];
const DEFAULT_DEANS_OFFICE_PERMISSIONS = ["approveGradeSheet", "editStudyData", "manageAccounts"];

export default function InstituteDetailsPage() {
  const params = useParams();
  const navigate = useNavigate();
  const data = useDatabase();
  const [editing, setEditing] = useState(null); // the account in the form ({} = a new one)
  const [accountWithNewCode, setAccountWithNewCode] = useState(null); // whose activation code is shown

  const institute = findById(data.institutes, params.id);
  if (!institute) return <Navigate to="/institutes" replace />;

  const instituteData = dataOfInstitute(data, institute.id);
  const deansOfficeAccounts = instituteData.users.filter((account) => account.type === "deansOffice");

  const fields = [
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    {
      name: "position",
      label: "Պաշտոն",
      type: "select",
      required: true,
      options: DEANS_OFFICE_POSITIONS.map((position) => ({ value: position, label: position })),
    },
    { name: "email", label: "Էլ. հասցե", type: "email", required: true, fullWidth: true },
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
    if (readDatabase().users.some((account) => account.email === email && account.id !== editing.id)) {
      return alert("Այս էլ. հասցեով օգտատեր արդեն կա։");
    }
    const changes = { ...values, email };
    if (editing.id) {
      updateItem("users", editing.id, changes);
    } else {
      const account = {
        id: newId("u"),
        type: "deansOffice",
        instituteId: institute.id,
        departmentId: null,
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
    const activationCode = newActivationCode();
    updateItem("users", account.id, { activationCode, isActive: false, password: null });
    setAccountWithNewCode({ ...account, activationCode });
  };

  // The person can't sign in any more; "Նոր կոդ" turns the account back on.
  const deactivate = (account) => {
    if (confirm(`Ապաակտիվացնե՞լ հաշիվը՝ ${fullName(account)}։ Նա այլևս չի կարողանա մուտք գործել։`)) {
      updateItem("users", account.id, { isActive: false, password: null, activationCode: null });
    }
  };

  const remove = (account) => {
    if (confirm(`Ջնջե՞լ հաշիվը՝ ${fullName(account)}։`)) removeItem("users", account.id);
  };

  const statusBadge = (account) => {
    if (account.isActive) return <Badge tone="success">Ակտիվ</Badge>;
    if (account.activationCode) return <Badge tone="warning">Սպասում է ակտիվացման</Badge>;
    return <Badge tone="neutral">Ապաակտիվացված</Badge>;
  };

  return (
    <>
      <button type="button" className="link-btn back-btn" onClick={() => navigate("/institutes")}>
        <ArrowLeftIcon size={16} /> Հետ
      </button>

      <PageTitle
        title={institute.name}
        subtitle={`${instituteData.departments.length} ամբիոն · ${instituteData.groups.length} խումբ · ${instituteData.students.length} ուսանող`}
      />

      <section className="card">
        <div className="schedule-settings__head">
          <h2 className="card__title">Դեկանատ ({deansOfficeAccounts.length})</h2>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setEditing({ position: "Դեկան", permissions: DEFAULT_DEANS_OFFICE_PERMISSIONS })}
          >
            <PlusIcon /> Ավելացնել հաշիվ
          </button>
        </div>
        <DataTable
          rows={deansOfficeAccounts}
          emptyText="Դեկանատի հաշիվ դեռ չկա։ Ստեղծեք առաջինը․ մնացած բոլոր հաշիվները կստեղծի դեկանատը։"
          columns={[
            { key: "name", label: "Անուն Ազգանուն", className: "nowrap", render: (account) => fullName(account) },
            { key: "email", label: "Էլ. հասցե" },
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
            { key: "status", label: "Կարգավիճակ", render: statusBadge },
            {
              key: "actions",
              label: "",
              className: "table__actions",
              render: (account) => (
                <div className="row-actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => giveNewCode(account)}>
                    Նոր կոդ
                  </button>
                  {account.isActive && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => deactivate(account)}>
                      Ապաակտիվացնել
                    </button>
                  )}
                  <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(account)}>
                    <EditIcon />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Ջնջել"
                    onClick={() => remove(account)}
                  >
                    <TrashIcon />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>

      <section className="card">
        <h2 className="card__title">Ամբիոններ ({instituteData.departments.length})</h2>
        {instituteData.departments.length === 0 ? (
          <p className="empty">Ամբիոններ չկան։ Դրանք ստեղծում է ինստիտուտի դեկանատը։</p>
        ) : (
          <ul className="people">
            {instituteData.departments.map((department) => (
              <li key={department.id} className="specialty-item">
                <Link to={`/departments/${department.id}`} className="people__name">
                  {department.name}
                </Link>
                <p className="people__meta">
                  Վարիչ՝ {fullName(findById(data.users, department.headId))} ·{" "}
                  {teachersOfDepartment(data, department.id).length} դասախոս ·{" "}
                  {specialtiesOfDepartment(data, department.id).length} մասնագիտություն
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել դեկանատի հաշիվը" : `Նոր դեկանատի հաշիվ · ${institute.shortName}`}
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
