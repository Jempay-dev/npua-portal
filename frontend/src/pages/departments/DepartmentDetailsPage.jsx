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
  // The վարիչ goes first, the others keep their order.
  const isHead = (teacher) => teacher.id === department.headId;
  const members = teachersOfDepartment(data, department.id).sort((first, second) => isHead(second) - isHead(first));
  const specialties = specialtiesOfDepartment(data, department.id);
  const headLine = `Վարիչ՝ ${head ? fullName(head) : "նշանակված չէ"}`;

  return (
    <>
      <button type="button" className="link-btn back-btn" onClick={() => navigate("/departments")}>
        <ArrowLeftIcon size={16} /> Հետ
      </button>

      <PageTitle
        title={department.name}
        subtitle={
          isAcademicOffice ? `${findById(data.institutes, department.instituteId)?.name} · ${headLine}` : headLine
        }
      />

      <div className="department-detail">
        <section className="card">
          <h2 className="card__title">Անդամներ ({members.length})</h2>
          {members.length === 0 ? (
            <p className="empty">Դասախոսներ չկան</p>
          ) : (
            <ul className="people">
              {members.map((teacher) => (
                <li key={teacher.id} className="people__item">
                  <span className="avatar avatar--sm">{teacher.firstName[0] + teacher.lastName[0]}</span>
                  <div>
                    <p className="people__name">
                      {fullName(teacher)} {isHead(teacher) && <Badge tone="success">Վարիչ</Badge>}
                    </p>
                    <p className="people__meta">
                      {teacher.position} · {teacher.email}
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
              {specialties.map((specialty) => {
                const groups = data.groups.filter((group) => group.specialtyId === specialty.id);
                const studentCount = groups.reduce((sum, group) => sum + studentsOfGroup(data, group.id).length, 0);
                return (
                  <li key={specialty.id} className="specialty-item">
                    <p className="people__name">{specialty.name}</p>
                    <p className="people__meta">
                      {DEGREE_LEVELS[specialty.level].label} · {studentCount} ուսանող
                    </p>
                    <div className="chips">
                      {groups.map((group) => (
                        // A group chip opens that group's students.
                        <Link key={group.id} to={`/students?group=${group.id}`} className="chip chip--link">
                          {group.code}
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
