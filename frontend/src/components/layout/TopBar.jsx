// The bar at the top of every portal page.
// Left: the ինստիտուտ's name (the university's for the Ուսումնական մաս) and, under it, where the user
// belongs: Ուսումնական մաս / Դեկանատ / their ամբիոն / their group.
// Right: the dark mode switch, the user's initials, name and role, and the sign-out button.

import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { useDatabase } from "../../data/database.js";
import { findById } from "../../data/lookups.js";
import { UNIVERSITY_NAME } from "../../data/constants.js";
import { LogoutIcon } from "../common/Icons.jsx";
import DarkModeSwitch from "./DarkModeSwitch.jsx";

export default function TopBar() {
  const navigate = useNavigate();
  const data = useDatabase();
  const { user, isAcademicOffice, isDeansOffice, userInstituteId, student, ledDepartment, logout } = useCurrentUser();

  const title = isAcademicOffice ? UNIVERSITY_NAME : findById(data.institutes, userInstituteId)?.name;
  const whereUserBelongs = isAcademicOffice
    ? "Ուսումնական մաս"
    : isDeansOffice
      ? "Դեկանատ"
      : student
        ? `Խումբ ${findById(data.groups, student.groupId)?.code}`
        : findById(data.departments, user.departmentId)?.name;
  const role = ledDepartment ? "Ամբիոնի վարիչ" : user.position;
  const initials = `${user.firstName[0]}${user.lastName[0]}`;

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="top-bar">
      <div className="top-bar__brand">
        <img src="/logo.png" alt="" className="top-bar__logo" />
        <div className="top-bar__brand-text">
          <p className="top-bar__title" title={title}>
            {title}
          </p>
          <p className="top-bar__subtitle">{whereUserBelongs}</p>
        </div>
      </div>

      <div className="top-bar__user">
        <DarkModeSwitch />
        <span className="avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="top-bar__user-text">
          <p className="top-bar__name">
            {user.firstName} {user.lastName}
          </p>
          <p className="top-bar__role">{role}</p>
        </div>
        <button type="button" className="icon-button" onClick={signOut} aria-label="Ելք" title="Ելք">
          <LogoutIcon />
        </button>
      </div>
    </header>
  );
}
