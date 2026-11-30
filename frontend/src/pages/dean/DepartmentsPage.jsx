// Ամբիոններ — colored cards like on the Խմբեր page.
// Clicking a card opens /departments/:id (members + specialties).

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader.jsx";
import FormModal from "../../components/ui/FormModal.jsx";
import { EditIcon, GroupIcon, PlusIcon } from "../../components/ui/Icons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { addItem, newId, updateItem, useData } from "../../data/store.js";
import { byId, specialtiesOfDepartment, teachersOfDepartment } from "../../data/queries.js";
import { fullName } from "../../utils/format.js";

// Card header colors, taken in turn (a new ամբիոն simply gets the next one).
const DEPARTMENT_COLORS = ["green", "blue", "teal", "purple"];

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const data = useData();
  const { can } = useAuth();
  const canEdit = can("manageAccounts");
  const [editing, setEditing] = useState(null);

  const save = (values) => {
    const department = { name: values.name, headId: values.headId || null };
    if (editing.id) updateItem("departments", editing.id, department);
    else addItem("departments", { id: newId("d"), ...department });
    setEditing(null);
  };

  const fields = [
    { name: "name", label: "Անվանում", required: true, full: true },
    {
      name: "headId",
      label: "Ամբիոնի վարիչ",
      type: "select",
      full: true,
      options: editing?.id
        ? teachersOfDepartment(data, editing.id).map((t) => ({ value: t.id, label: fullName(t) }))
        : [],
      hidden: () => !editing?.id, // a new ամբիոն has no teachers yet
    },
  ];

  const openDepartment = (department) => navigate(`/departments/${department.id}`);

  return (
    <>
      <PageHeader
        title="Ամբիոններ"
        subtitle={`${data.departments.length} ամբիոն`}
        actions={
          canEdit && (
            <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
              <PlusIcon /> Ավելացնել ամբիոն
            </button>
          )
        }
      />

      <div className="group-grid">
        {data.departments.map((d, index) => {
          const head = byId(data.users, d.headId);
          return (
            // The whole card opens the ամբիոն's page.
            <article
              key={d.id}
              className="group-card"
              role="link"
              tabIndex={0}
              onClick={() => openDepartment(d)}
              onKeyDown={(e) => e.key === "Enter" && openDepartment(d)}
            >
              <header className={`group-card__head group-card__head--${DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length]}`}>
                <h2 className="department-card__name">{d.name}</h2>
              </header>
              <div className="group-card__body">
                <p className="group-card__department">Վարիչ՝ {head ? fullName(head) : "նշանակված չէ"}</p>
                <div className="chips">
                  <span className="chip">{specialtiesOfDepartment(d.id).length} մասնագիտություն</span>
                </div>
              </div>
              <footer className="group-card__foot">
                <span>
                  <GroupIcon size={16} /> {teachersOfDepartment(data, d.id).length} դասախոս
                </span>
                {canEdit && (
                  <button
                    type="button"
                    className="icon-btn"
                    title="Խմբագրել"
                    onClick={(e) => {
                      e.stopPropagation(); // don't also open the ամբիոն page
                      setEditing(d);
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                  >
                    <EditIcon size={16} />
                  </button>
                )}
              </footer>
            </article>
          );
        })}
      </div>

      {editing && (
        <FormModal
          title={editing.id ? "Խմբագրել ամբիոնը" : "Նոր ամբիոն"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
