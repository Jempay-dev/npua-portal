import { useNavigate } from "react-router-dom";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { useDatabase } from "../../data/database.js";
import { findById } from "../../data/lookups.js";
import { LogoutIcon } from "../common/Icons.jsx";
import DarkModeSwitch from "./DarkModeSwitch.jsx";
import { UNIVERSITY_NAME } from "../../data/constants.js";

// Top bar. Left: the ինստիտուտ's name (the university's for the Ուսումնական մաս) and, under it,
// where the user belongs: Ուսումնական մաս / Դեկանատ / their ամբիոն / their group.

export default function TopBar() {
  const navigate = useNavigate();
  const data = useDatabase();
  const { user, isAcademicOffice, isDeansOffice, instituteId, student, ledDepartment, logout } = useCurrentUser();

  const title = isAcademicOffice ? UNIVERSITY_NAME : findById(data.institutes, instituteId)?.name;
  const place = isAcademicOffice
    ? "Ուսումնական մաս"
    : isDeansOffice
      ? "Դեկանատ"
      : student
        ? `Խումբ ${findById(data.groups, student.groupId)?.code}`
        : findById(data.departments, user.departmentId)?.name;
  const role = ledDepartment ? "Ամբիոնի վարիչ" : user.position;
  const initials = `${user.firstName[0]}${user.lastName[0]}`;

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <img src="/logo.png" alt="" className="topbar__logo" />
        <div className="topbar__brand-text">
          <p className="topbar__title" title={title}>
            {title}
          </p>
          <p className="topbar__subtitle">{place}</p>
        </div>
      </div>

      <div className="topbar__user">
        <DarkModeSwitch />
        <span className="avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="topbar__user-text">
          <p className="topbar__name">
            {user.firstName} {user.lastName}
          </p>
          <p className="topbar__role">{role}</p>
        </div>
        <button type="button" className="icon-btn" onClick={handleLogout} aria-label="Ելք" title="Ելք">
          <LogoutIcon />
        </button>
      </div>
    </header>
  );
}
