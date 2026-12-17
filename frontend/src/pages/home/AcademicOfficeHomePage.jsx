import { Link, useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import Badge from "../../components/common/Badge.jsx";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { resetToDemoData, useDatabase } from "../../data/database.js";
import { dataOfInstitute } from "../../data/lookups.js";

// Ուսումնական մաս home: totals for the whole university and one row per ինստիտուտ.
// The counts per ինստիտուտ use dataOfInstitute — the same rule that limits what its դեկանատ sees.

export default function AcademicOfficeHomePage() {
  const navigate = useNavigate();
  const data = useDatabase();
  const { user } = useCurrentUser();

  const stats = [
    { label: "Ինստիտուտներ", value: data.institutes.length, to: "/institutes" },
    { label: "Ուսանողներ", value: data.students.length, to: "/students" },
    { label: "Խմբեր", value: data.groups.length, to: "/groups" },
    { label: "Դասախոսներ", value: data.users.filter((u) => u.type === "department").length, to: "/users" },
  ];

  const rows = data.institutes.map((institute) => {
    const own = dataOfInstitute(data, institute.id);
    return {
      id: institute.id,
      institute,
      deans: own.users.filter((u) => u.type === "dean").length,
      departments: own.departments.length,
      specialties: own.specialties.length,
      groups: own.groups.length,
      students: own.students.length,
      teachers: own.users.filter((u) => u.type === "department").length,
    };
  });

  return (
    <>
      <PageTitle
        title={`Բարև, ${user.firstName}`}
        subtitle="Համալսարանի ընդհանուր պատկերը"
        actions={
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
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="stat-card">
            <span className="stat-card__value">{s.value}</span>
            <span className="stat-card__label">{s.label}</span>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2 className="card__title">Ինստիտուտներ</h2>
        <DataTable
          empty="Ինստիտուտներ չկան"
          rows={rows}
          onRowClick={(r) => navigate(`/institutes/${r.id}`)}
          columns={[
            { key: "name", label: "Ինստիտուտ", render: (r) => r.institute.name },
            {
              key: "deans",
              label: "Դեկանատ",
              render: (r) => (r.deans ? `${r.deans} հաշիվ` : <Badge tone="warning">Չկա</Badge>),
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
