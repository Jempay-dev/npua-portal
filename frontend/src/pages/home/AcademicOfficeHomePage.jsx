// Գլխավոր of the Ուսումնական մաս: totals for the whole university and one row per ինստիտուտ.
// The counts per ինստիտուտ use dataOfInstitute — the same rule that limits what its դեկանատ sees.

import { Link, useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { resetToDemoData, useDatabase } from "../../data/database.js";
import { dataOfInstitute } from "../../data/lookups.js";

export default function AcademicOfficeHomePage() {
  const navigate = useNavigate();
  const data = useDatabase();
  const { user } = useCurrentUser();

  const totals = [
    { label: "Ինստիտուտներ", value: data.institutes.length, path: "/institutes" },
    { label: "Ուսանողներ", value: data.students.length, path: "/students" },
    { label: "Խմբեր", value: data.groups.length, path: "/groups" },
    { label: "Դասախոսներ", value: data.users.filter((account) => account.type === "teacher").length, path: "/users" },
  ];

  const rows = data.institutes.map((institute) => {
    const instituteData = dataOfInstitute(data, institute.id);
    return {
      id: institute.id,
      institute,
      deansOfficeAccounts: instituteData.users.filter((account) => account.type === "deansOffice").length,
      departments: instituteData.departments.length,
      specialties: instituteData.specialties.length,
      groups: instituteData.groups.length,
      students: instituteData.students.length,
      teachers: instituteData.users.filter((account) => account.type === "teacher").length,
    };
  });

  return (
    <>
      <PageTitle
        title={`Բարև, ${user.firstName}`}
        subtitle="Համալսարանի ընդհանուր պատկերը"
        buttons={
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => confirm("Ջնջե՞լ բոլոր փոփոխությունները և վերադարձնել դեմո տվյալները։") && resetToDemoData()}
          >
            Վերականգնել դեմո տվյալները
          </button>
        }
      />

      <div className="stats">
        {totals.map((total) => (
          <Link key={total.label} to={total.path} className="stat-card">
            <span className="stat-card__value">{total.value}</span>
            <span className="stat-card__label">{total.label}</span>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2 className="card__title">Ինստիտուտներ</h2>
        <DataTable
          emptyText="Ինստիտուտներ չկան"
          rows={rows}
          onRowClick={(row) => navigate(`/institutes/${row.id}`)}
          columns={[
            { key: "name", label: "Ինստիտուտ", render: (row) => row.institute.name },
            {
              key: "deansOffice",
              label: "Դեկանատ",
              render: (row) =>
                row.deansOfficeAccounts ? `${row.deansOfficeAccounts} հաշիվ` : <Badge tone="warning">Չկա</Badge>,
            },
            { key: "departments", label: "Ամբիոններ", className: "num" },
            { key: "specialties", label: "Մասնագիտություններ", className: "num" },
            { key: "groups", label: "Խմբեր", className: "num" },
            { key: "students", label: "Ուսանողներ", className: "num" },
            { key: "teachers", label: "Դասախոսներ", className: "num" },
          ]}
        />
      </section>
    </>
  );
}
