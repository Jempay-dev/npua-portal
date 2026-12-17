// One ամբիոն (/departments/:id): its members (teachers, վարիչ first) and the specialties it runs,
// each with its groups and number of students. Opened from a card on the Ամբիոններ page.

import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import Badge from "../../components/common/Badge.jsx";
import { ArrowLeftIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { findById, specialtiesOfDepartment, studentsOfGroup, teachersOfDepartment } from "../../data/lookups.js";
import { DEGREE_LEVELS } from "../../data/constants.js";
import { fullName } from "../../helpers/format.js";

export default function DepartmentDetailsPage() {
  const params = useParams();
  const navigate = useNavigate();
  const data = useVisibleData();
  const { isAcademicOffice } = useCurrentUser();
  const department = findById(data.departments, params.id);
  if (!department) return <Navigate to="/departments" replace />;

  const head = findById(data.users, department.headId);
  // The վարիչ goes first, the rest keep their order.
  const members = teachersOfDepartment(data, department.id).sort(
    (a, b) => (b.id === department.headId) - (a.id === department.headId),
  );
  const specialties = specialtiesOfDepartment(data, department.id);
  const subtitle = `Վարիչ՝ ${head ? fullName(head) : "նշանակված չէ"}`;

  return (
    <>
      <button type="button" className="link-btn back-btn" onClick={() => navigate("/departments")}>
        <ArrowLeftIcon size={16} /> Հետ
      </button>

      <PageTitle
        title={department.name}
        subtitle={
          isAcademicOffice ? `${findById(data.institutes, department.instituteId)?.name} · ${subtitle}` : subtitle
        }
      />

      <div className="department-detail">
        <section className="card">
          <h2 className="card__title">Անդամներ ({members.length})</h2>
          {members.length === 0 ? (
            <p className="empty">Դասախոսներ չկան</p>
          ) : (
            <ul className="people">
              {members.map((t) => (
                <li key={t.id} className="people__item">
                  <span className="avatar avatar--sm">{t.firstName[0] + t.lastName[0]}</span>
                  <div>
                    <p className="people__name">
                      {fullName(t)} {t.id === department.headId && <Badge tone="success">Վարիչ</Badge>}
                    </p>
                    <p className="people__meta">
                      {t.position} · {t.email}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="card__title">Մասնագիտություններ ({specialties.length})</h2>
          {specialties.length === 0 ? (
            <p className="empty">Մասնագիտություններ չկան</p>
          ) : (
            <ul className="people">
              {specialties.map((s) => {
                const groups = data.groups.filter((g) => g.specialtyId === s.id);
                const studentCount = groups.reduce((sum, g) => sum + studentsOfGroup(data, g.id).length, 0);
                return (
                  <li key={s.id} className="specialty-item">
                    <p className="people__name">{s.name}</p>
                    <p className="people__meta">
                      {DEGREE_LEVELS[s.level].label} · {studentCount} ուսանող
                    </p>
                    <div className="chips">
                      {groups.map((g) => (
                        // A group chip opens that group's students.
                        <Link key={g.id} to={`/students?group=${g.id}`} className="chip chip--link">
                          {g.code}
                        </Link>
                      ))}
                      {groups.length === 0 && <span className="muted">Խմբեր չկան</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
