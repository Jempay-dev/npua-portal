import { Link } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { ArrowRightIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { resetToDemoData } from "../../data/database.js";
import { gradeSheetDetails } from "../../data/lookups.js";

// Դեկանատ home: counts and sheets waiting for signing — only of its own ինստիտուտ.

export default function DeansOfficeHomePage() {
  const data = useVisibleData();
  const { user, can } = useCurrentUser();

  const waiting = data.sheets.filter((s) => s.status === "dean_review").map((s) => gradeSheetDetails(data, s));
  const stats = [
    { label: "Ուսանողներ", value: data.students.length, to: "/students" },
    { label: "Խմբեր", value: data.groups.length, to: "/groups" },
    { label: "Դասախոսներ", value: data.users.filter((u) => u.type === "department").length, to: "/departments" },
    { label: "Առարկաներ", value: data.subjects.length, to: "/subjects" },
  ];

  return (
    <>
      <PageTitle
        title={`Բարև, ${user.firstName}`}
        subtitle="Դեկանատի ընդհանուր պատկերը"
        actions={
          can("manageAccounts") && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() =>
                confirm("Ջնջե՞լ բոլոր փոփոխությունները և վերադարձնել դեմո տվյալները։") && resetToDemoData()
              }
            >
              Վերականգնել դեմո տվյալները
            </button>
          )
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
        <h2 className="card__title">Հաստատման սպասող տեղեկագրեր ({waiting.length})</h2>
        <DataTable
          empty="Հաստատման սպասող տեղեկագրեր չկան"
          rows={waiting.map((d) => ({ id: d.sheet.id, ...d }))}
          columns={[
            { key: "group", label: "Խումբ", render: (r) => r.group.code },
            { key: "subject", label: "Առարկա", render: (r) => r.subject.name },
            { key: "department", label: "Ամբիոն", render: (r) => r.department.name },
            { key: "responsible", label: "Պատասխանատու", render: (r) => r.responsibleTeachersText },
            { key: "status", label: "Կարգավիճակ", render: (r) => <GradeSheetStatusBadge status={r.sheet.status} /> },
            {
              key: "open",
              label: "",
              className: "table__actions",
              render: (r) => (
                <Link to={`/sheets/${r.sheet.id}`} className="btn btn--ghost btn--sm">
                  Բացել <ArrowRightIcon size={16} />
                </Link>
              ),
            },
          ]}
        />
      </section>
    </>
  );
}
