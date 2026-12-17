// One ամբիոն (/departments/:id): its members (teachers, վարիչ first) and the specialties it runs,
// each with its groups and number of students. Opened from a card on the Ամբիոններ page.

import { Link, Navigate, useParams } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import Badge from "../../components/common/Badge.jsx";
import BackButton from "../../components/common/BackButton.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { findById, specialtiesOfDepartment, studentsOfSpecialty, teachersOfDepartment } from "../../data/lookups.js";
import { DEGREE_LEVELS } from "../../data/constants.js";
import { fullName } from "../../helpers/format.js";

export default function DepartmentDetailsPage() {
  const params = useParams();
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
      <BackButton to="/departments" />

      <PageTitle
        title={department.name}
        subtitle={
          isAcademicOffice ? `${findById(data.institutes, department.instituteId)?.name} · ${headLine}` : headLine
        }
      />

      <div className="department-details">
        <section className="card">
          <h2 className="card__title">Անդամներ ({members.length})</h2>
          {members.length === 0 ? (
            <p className="empty-message">Դասախոսներ չկան</p>
          ) : (
            <ul className="item-list">
              {members.map((teacher) => (
                <li key={teacher.id} className="item-list__person">
                  <span className="avatar avatar--small">{teacher.firstName[0] + teacher.lastName[0]}</span>
                  <div>
                    <p className="item-list__name">
                      {fullName(teacher)} {isHead(teacher) && <Badge tone="success">Վարիչ</Badge>}
                    </p>
                    <p className="item-list__meta">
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
            <p className="empty-message">Մասնագիտություններ չկան</p>
          ) : (
            <ul className="item-list">
              {specialties.map((specialty) => {
                const groups = data.groups.filter((group) => group.specialtyId === specialty.id);
                const studentCount = studentsOfSpecialty(data, specialty.id).length;
                return (
                  <li key={specialty.id} className="item-list__item">
                    <p className="item-list__name">{specialty.name}</p>
                    <p className="item-list__meta">
                      {DEGREE_LEVELS[specialty.level].label} · {studentCount} ուսանող
                    </p>
                    <div className="chips">
                      {groups.map((group) => (
                        // A group chip opens that group's students.
                        <Link key={group.id} to={`/students?group=${group.id}`} className="chip chip--link">
                          {group.code}
                        </Link>
                      ))}
                      {groups.length === 0 && <span className="secondary-text">Խմբեր չկան</span>}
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
