import { NavLink } from "react-router-dom";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { sidebarMenuFor } from "./sidebarMenus.js";

export default function Sidebar() {
  const auth = useCurrentUser();

  return (
    <nav className="sidebar" aria-label="Գլխավոր մենյու">
      {sidebarMenuFor(auth).map((item) =>
        item.section ? (
          <p key={item.section} className="sidebar__section">
            {item.section}
          </p>
        ) : (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} className="sidebar__link">
            <item.icon />
            {item.label}
          </NavLink>
        ),
      )}
    </nav>
  );
}
