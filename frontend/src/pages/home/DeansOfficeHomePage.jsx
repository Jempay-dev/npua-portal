// Գլխավոր of a Դեկանատ: counts, and the grade sheets waiting for its signature — only of its own ինստիտուտ.

import { Link } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { ArrowRightIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { resetToDemoData } from "../../data/database.js";
import { gradeSheetDetails } from "../../data/lookups.js";

export default function DeansOfficeHomePage() {
  const data = useVisibleData();
  const { user, hasPermission } = useCurrentUser();

  const waitingSheets = data.gradeSheets
    .filter((gradeSheet) => gradeSheet.status === "deansOfficeReview")
    .map((gradeSheet) => gradeSheetDetails(data, gradeSheet));
  const totals = [
    { label: "Ուսանողներ", value: data.students.length, path: "/students" },
    { label: "Խմբեր", value: data.groups.length, path: "/groups" },
    {
      label: "Դասախոսներ",
      value: data.users.filter((account) => account.type === "teacher").length,
      path: "/departments",
    },
    { label: "Առարկաներ", value: data.subjects.length, path: "/subjects" },
  ];

  return (
    <>
      <PageTitle
        title={`Բարև, ${user.firstName}`}
        subtitle="Դեկանատի ընդհանուր պատկերը"
        buttons={
          hasPermission("manageAccounts") && (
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
        {totals.map((total) => (
          <Link key={total.label} to={total.path} className="stat-card">
            <span className="stat-card__value">{total.value}</span>
            <span className="stat-card__label">{total.label}</span>
          </Link>
        ))}
      </div>

      <section className="card">
        <h2 className="card__title">Հաստատման սպասող տեղեկագրեր ({waitingSheets.length})</h2>
        <DataTable
          emptyText="Հաստատման սպասող տեղեկագրեր չկան"
          rows={waitingSheets.map((details) => ({ id: details.gradeSheet.id, ...details }))}
          columns={[
            { key: "group", label: "Խումբ", render: (row) => row.group.code },
            { key: "subject", label: "Առարկա", render: (row) => row.subject.name },
            { key: "department", label: "Ամբիոն", render: (row) => row.department.name },
            { key: "responsible", label: "Պատասխանատու", render: (row) => row.responsibleTeachersText },
            {
              key: "status",
              label: "Կարգավիճակ",
              render: (row) => <GradeSheetStatusBadge status={row.gradeSheet.status} />,
            },
            {
              key: "open",
              label: "",
              className: "table__actions",
              render: (row) => (
                <Link to={`/sheets/${row.gradeSheet.id}`} className="btn btn--ghost btn--sm">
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
