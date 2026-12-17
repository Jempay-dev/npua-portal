// Ինստիտուտներ (Ուսումնական մաս only): add / rename / delete ինստիտուտներ. Clicking a card opens
// /institutes/:id, where its դեկանատ accounts are made.
// Each has a full name and a short name (used in table columns and cards); both are unique.
// An ինստիտուտ can be deleted only when it is empty (no ամբիոններ, no rooms);
// its դեկանատ accounts are deleted with it.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import LinkCard, { CardButtons } from "../../components/common/LinkCard.jsx";
import { DeleteButton, EditButton } from "../../components/common/IconButtons.jsx";
import { GroupIcon, PlusIcon } from "../../components/common/Icons.jsx";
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

  return (
    <>
      <PageTitle
        title="Ինստիտուտներ"
        subtitle={`${data.institutes.length} ինստիտուտ`}
        buttons={
          <button type="button" className="button button--main" onClick={() => setEditing({})}>
            <PlusIcon /> Ավելացնել ինստիտուտ
          </button>
        }
      />

      <div className="link-card-grid">
        {data.institutes.map((institute, index) => {
          const instituteData = dataOfInstitute(data, institute.id);
          const deansOfficeAccounts = deansOfficeAccountsOf(data, institute.id);
          return (
            <LinkCard
              key={institute.id}
              color={INSTITUTE_COLORS[index % INSTITUTE_COLORS.length]}
              title={institute.shortName}
              subtitle={institute.name}
              onOpen={() => navigate(`/institutes/${institute.id}`)}
              footer={
                <>
                  <span>
                    <GroupIcon size={16} /> {instituteData.students.length} ուսանող
                  </span>
                  <CardButtons>
                    <EditButton iconSize={16} onClick={() => setEditing(institute)} />
                    <DeleteButton iconSize={16} onClick={() => remove(institute)} />
                  </CardButtons>
                </>
              }
            >
              <p className="link-card__text">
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
            </LinkCard>
          );
        })}
      </div>

      {data.institutes.length === 0 && <p className="empty-message">Ինստիտուտներ չկան</p>}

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
