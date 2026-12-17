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
import ActivationCodeDialog, { newActivationCode } from "../../components/common/ActivationCodeDialog.jsx";
import { ArrowLeftIcon, EditIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { addItem, readDatabase, newId, removeItem, updateItem, useDatabase } from "../../data/database.js";
import { findById, dataOfInstitute, specialtiesOfDepartment, teachersOfDepartment } from "../../data/lookups.js";
import { PERMISSIONS } from "../../data/constants.js";
import { fullName, toSelectOptions } from "../../helpers/format.js";

const DEAN_POSITIONS = ["Դեկան", "Փոխդեկան", "Մասնագետ"];
const DEFAULT_DEAN_PERMISSIONS = ["approveSheet", "editData", "manageAccounts"];

export default function InstituteDetailsPage() {
  const params = useParams();
  const navigate = useNavigate();
  const data = useDatabase();
  const [editing, setEditing] = useState(null);
  const [codeFor, setCodeFor] = useState(null); // account whose activation code is shown

  const institute = findById(data.institutes, params.id);
  if (!institute) return <Navigate to="/institutes" replace />;

  const own = dataOfInstitute(data, institute.id);
  const deans = own.users.filter((u) => u.type === "dean");

  const fields = [
    { name: "lastName", label: "Ազգանուն", required: true },
    { name: "firstName", label: "Անուն", required: true },
    { name: "middleName", label: "Հայրանուն" },
    {
      name: "position",
      label: "Պաշտոն",
      type: "select",
      required: true,
      options: DEAN_POSITIONS.map((p) => ({ value: p, label: p })),
    },
    { name: "email", label: "Էլ. հասցե", type: "email", required: true, full: true },
    {
      name: "permissions",
      label: "Թույլտվություններ",
      type: "checkboxes",
      full: true,
      options: toSelectOptions(PERMISSIONS),
    },
  ];

  const save = (values) => {
    const email = values.email.trim().toLowerCase();
    if (readDatabase().users.some((u) => u.email === email && u.id !== editing.id)) {
      return alert("Այս էլ. հասցեով օգտատեր արդեն կա։");
    }
    const changes = { ...values, email };
    if (editing.id) {
      updateItem("users", editing.id, changes);
    } else {
      const user = {
        id: newId("u"),
        type: "dean",
        instituteId: institute.id,
        departmentId: null,
        ...changes,
        password: null,
        active: false,
        activationCode: newActivationCode(),
      };
      addItem("users", user);
      setCodeFor(user);
    }
    setEditing(null);
  };

  const newCode = (user) => {
    const activationCode = newActivationCode();
    updateItem("users", user.id, { activationCode, active: false, password: null });
    setCodeFor({ ...user, activationCode });
  };

  // Can't sign in any more; "Նոր կոդ" turns it back on.
  const deactivate = (user) => {
    if (confirm(`Ապաակտիվացնե՞լ հաշիվը՝ ${fullName(user)}։ Նա այլևս չի կարողանա մուտք գործել։`)) {
      updateItem("users", user.id, { active: false, password: null, activationCode: null });
    }
  };

  const remove = (user) => {
    if (confirm(`Ջնջե՞լ հաշիվը՝ ${fullName(user)}։`)) removeItem("users", user.id);
  };

  const status = (u) => {
    if (u.active) return <Badge tone="success">Ակտիվ</Badge>;
    if (u.activationCode) return <Badge tone="warning">Սպասում է ակտիվացման</Badge>;
    return <Badge tone="neutral">Ապաակտիվացված</Badge>;
  };

  return (
    <>
      <button type="button" className="link-btn back-btn" onClick={() => navigate("/institutes")}>
        <ArrowLeftIcon size={16} /> Հետ
      </button>

      <PageTitle
        title={institute.name}
        subtitle={`${own.departments.length} ամբիոն · ${own.groups.length} խումբ · ${own.students.length} ուսանող`}
      />

      <section className="card">
        <div className="schedule-settings__head">
          <h2 className="card__title">Դեկանատ ({deans.length})</h2>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={() => setEditing({ position: "Դեկան", permissions: DEFAULT_DEAN_PERMISSIONS })}
          >
            <PlusIcon /> Ավելացնել հաշիվ
          </button>
        </div>
        <DataTable
          rows={deans}
          empty="Դեկանատի հաշիվ դեռ չկա։ Ստեղծեք առաջինը․ մնացած բոլոր հաշիվները կստեղծի դեկանատը։"
          columns={[
            { key: "name", label: "Անուն Ազգանուն", className: "nowrap", render: (u) => fullName(u) },
            { key: "email", label: "Էլ. հասցե" },
            { key: "position", label: "Պաշտոն" },
            {
              key: "permissions",
              label: "Թույլտվություններ",
              render: (u) => (
                <div className="chips">
                  {u.permissions.map((p) => (
                    <span key={p} className="chip chip--sm">
                      {PERMISSIONS[p]}
                    </span>
                  ))}
                </div>
              ),
            },
            { key: "status", label: "Կարգավիճակ", render: status },
            {
              key: "actions",
              label: "",
              className: "table__actions",
              render: (u) => (
                <div className="row-actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => newCode(u)}>
                    Նոր կոդ
                  </button>
                  {u.active && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={() => deactivate(u)}>
                      Ապաակտիվացնել
                    </button>
                  )}
                  <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(u)}>
                    <EditIcon />
                  </button>
                  <button type="button" className="icon-btn icon-btn--danger" title="Ջնջել" onClick={() => remove(u)}>
                    <TrashIcon />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </section>

      <section className="card">
        <h2 className="card__title">Ամբիոններ ({own.departments.length})</h2>
        {own.departments.length === 0 ? (
          <p className="empty">Ամբիոններ չկան։ Դրանք ստեղծում է ինստիտուտի դեկանատը։</p>
        ) : (
          <ul className="people">
            {own.departments.map((d) => (
              <li key={d.id} className="specialty-item">
                <Link to={`/departments/${d.id}`} className="people__name">
                  {d.name}
                </Link>
                <p className="people__meta">
                  Վարիչ՝ {fullName(findById(data.users, d.headId))} · {teachersOfDepartment(data, d.id).length} դասախոս
                  · {specialtiesOfDepartment(data, d.id).length} մասնագիտություն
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

      {codeFor && <ActivationCodeDialog user={codeFor} onClose={() => setCodeFor(null)} />}
    </>
  );
}
