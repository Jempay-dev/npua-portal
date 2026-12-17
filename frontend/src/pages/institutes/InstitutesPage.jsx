// Ինստիտուտներ (Ուսումնական մաս only): add / rename / delete ինստիտուտներ. Clicking a card opens
// /institutes/:id, where its դեկանատ accounts are made.
// Each has a full name and a short name (used in table columns and cards); both are unique.
// An ինստիտուտ can be deleted only when it is empty (no ամբիոններ, no rooms);
// its դեկանատ accounts are deleted with it.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { EditIcon, GroupIcon, PlusIcon, TrashIcon } from "../../components/common/Icons.jsx";
import { addItem, readDatabase, newId, updateDatabase, updateItem, useDatabase } from "../../data/database.js";
import { dataOfInstitute } from "../../data/lookups.js";
import { fullName } from "../../helpers/format.js";

// Card header colors, taken in turn.
const INSTITUTE_COLORS = ["blue", "green", "teal", "purple"];

const deansOfficeAccountsOf = (data, instituteId) =>
  data.users.filter((account) => account.type === "deansOffice" && account.instituteId === instituteId);

export default function InstitutesPage() {
  const navigate = useNavigate();
  const data = useDatabase();
  const [editing, setEditing] = useState(null); // null = form closed, {} = a new ինստիտուտ, an ինստիտուտ = edit it

  const save = (values) => {
    const institute = { shortName: values.shortName.trim(), name: values.name.trim() };
    const others = data.institutes.filter((other) => other.id !== editing.id);
    if (others.some((other) => other.name === institute.name)) return alert("Այս անվանումով ինստիտուտ արդեն կա։");
    if (others.some((other) => other.shortName === institute.shortName)) {
      return alert("Այս կարճ անվանումով ինստիտուտ արդեն կա։");
    }
    if (editing.id) updateItem("institutes", editing.id, institute);
    else addItem("institutes", { id: newId("i"), ...institute });
    setEditing(null);
  };

  const remove = (institute) => {
    const departmentCount = data.departments.filter((department) => department.instituteId === institute.id).length;
    const roomCount = data.rooms.filter((room) => room.instituteId === institute.id).length;
    if (departmentCount || roomCount) {
      return alert(
        `Ինստիտուտը դատարկ չէ (${departmentCount} ամբիոն, ${roomCount} լսարան)։ ` +
          "Ամբիոնները ջնջում է դեկանատը, լսարանները՝ Դասասենյակներ էջում։",
      );
    }
    const accountCount = deansOfficeAccountsOf(data, institute.id).length;
    const question = accountCount
      ? `Ջնջե՞լ «${institute.name}» ինստիտուտը և նրա դեկանատի ${accountCount} հաշիվը։`
      : `Ջնջե՞լ «${institute.name}» ինստիտուտը։`;
    if (!confirm(question)) return;
    const current = readDatabase();
    updateDatabase({
      institutes: current.institutes.filter((other) => other.id !== institute.id),
      users: current.users.filter(
        (account) => !(account.type === "deansOffice" && account.instituteId === institute.id),
      ),
    });
  };

  const fields = [
    { name: "name", label: "Անվանում", required: true, fullWidth: true },
    { name: "shortName", label: "Կարճ անվանում (օր.՝ ՏՀՏԷ)", required: true },
  ];

  const openInstitute = (institute) => navigate(`/institutes/${institute.id}`);

  return (
    <>
      <PageTitle
        title="Ինստիտուտներ"
        subtitle={`${data.institutes.length} ինստիտուտ`}
        buttons={
          <button type="button" className="btn btn--primary" onClick={() => setEditing({})}>
            <PlusIcon /> Ավելացնել ինստիտուտ
          </button>
        }
      />

      <div className="group-grid">
        {data.institutes.map((institute, index) => {
          const instituteData = dataOfInstitute(data, institute.id);
          const deansOfficeAccounts = deansOfficeAccountsOf(data, institute.id);
          return (
            <article
              key={institute.id}
              className="group-card"
              role="link"
              tabIndex={0}
              onClick={() => openInstitute(institute)}
              onKeyDown={(event) => event.key === "Enter" && openInstitute(institute)}
            >
              <header
                className={`group-card__head group-card__head--${INSTITUTE_COLORS[index % INSTITUTE_COLORS.length]}`}
              >
                <h2 className="group-card__code">{institute.shortName}</h2>
                <p className="group-card__specialty">{institute.name}</p>
              </header>
              <div className="group-card__body">
                <p className="group-card__department">
                  Դեկանատ՝{" "}
                  {deansOfficeAccounts.length
                    ? deansOfficeAccounts.map((account) => fullName(account)).join(", ")
                    : "նշանակված չէ"}
                </p>
                <div className="chips">
                  <span className="chip">{instituteData.departments.length} ամբիոն</span>
                  <span className="chip">{instituteData.specialties.length} մասնագիտություն</span>
                  <span className="chip">{instituteData.groups.length} խումբ</span>
                </div>
              </div>
              <footer className="group-card__foot">
                <span>
                  <GroupIcon size={16} /> {instituteData.students.length} ուսանող
                </span>
                {/* Buttons inside the card must not also open the ինստիտուտ page. */}
                <span
                  className="row-actions"
                  onClick={(event) => event.stopPropagation()}
                  onKeyDown={(event) => event.stopPropagation()}
                >
                  <button type="button" className="icon-btn" title="Խմբագրել" onClick={() => setEditing(institute)}>
                    <EditIcon size={16} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Ջնջել"
                    onClick={() => remove(institute)}
                  >
                    <TrashIcon size={16} />
                  </button>
                </span>
              </footer>
            </article>
          );
        })}
      </div>

      {data.institutes.length === 0 && <p className="empty">Ինստիտուտներ չկան</p>}

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել ինստիտուտը" : "Նոր ինստիտուտ"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
