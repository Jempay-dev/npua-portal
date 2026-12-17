import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useData } from "../../data/store.js";
import { byId } from "../../data/queries.js";
import { LogoutIcon } from "../ui/Icons.jsx";
import ThemeSwitch from "./ThemeSwitch.jsx";
import { UNIVERSITY_NAME } from "../../data/constants.js";

// Top bar. Left: the ինստիտուտ's name (the university's for the Ուսումնական մաս) and, under it,
// where the user belongs: Ուսումնական մաս / Դեկանատ / their ամբիոն / their group.

export default function Topbar() {
  const navigate = useNavigate();
  const data = useData();
  const { user, isRector, isDean, instituteId, student, headOf, logout } = useAuth();

  const title = isRector ? UNIVERSITY_NAME : byId(data.institutes, instituteId)?.name;
  const place = isRector
    ? "Ուսումնական մաս"
    : isDean
      ? "Դեկանատ"
      : student
        ? `Խումբ ${byId(data.groups, student.groupId)?.code}`
        : byId(data.departments, user.departmentId)?.name;
  const role = headOf ? "Ամբիոնի վարիչ" : user.position;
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
        <ThemeSwitch />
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
