import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Badge from "../../components/ui/Badge.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { resetData, useData } from "../../data/store.js";
import { instituteLabel, scopeToInstitute } from "../../data/queries.js";

// Ուսումնական մաս home: totals for the whole university and one row per ինստիտուտ.
// The counts per ինստիտուտ use scopeToInstitute — the same rule that limits what its դեկանատ sees.

export default function RectorHome() {
  const navigate = useNavigate();
  const data = useData();
  const { user } = useAuth();

  const stats = [
    { label: "Ինստիտուտներ", value: data.institutes.length, to: "/institutes" },
    { label: "Ուսանողներ", value: data.students.length, to: "/students" },
    { label: "Խմբեր", value: data.groups.length, to: "/groups" },
    { label: "Դասախոսներ", value: data.users.filter((u) => u.type === "department").length, to: "/users" },
  ];

  const rows = data.institutes.map((institute) => {
    const own = scopeToInstitute(data, institute.id);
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
      <PageHeader
        title={`Բարև, ${user.firstName}`}
        subtitle="Համալսարանի ընդհանուր պատկերը"
        actions={
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => confirm("Ջնջե՞լ բոլոր փոփոխությունները և վերադարձնել դեմո տվյալները։") && resetData()}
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
            { key: "name", label: "Ինստիտուտ", render: (r) => instituteLabel(r.institute) },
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
