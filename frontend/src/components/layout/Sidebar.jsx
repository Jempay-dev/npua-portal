// The menu on the left. Its items for each kind of user are listed in sidebarMenus.js.

import { NavLink } from "react-router-dom";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { sidebarMenuFor } from "./sidebarMenus.js";

export default function Sidebar() {
  const currentUser = useCurrentUser();

  return (
    <nav className="sidebar" aria-label="Գլխավոր մենյու">
      {sidebarMenuFor(currentUser).map((item) =>
        item.section ? (
          <p key={item.section} className="sidebar__section">
            {item.section}
          </p>
        ) : (
          <NavLink key={item.path} to={item.path} end={item.path === "/"} className="sidebar__link">
            <item.icon />
            {item.label}
          </NavLink>
        ),
      )}
    </nav>
  );
}
