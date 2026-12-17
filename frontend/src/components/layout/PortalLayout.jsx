// The frame of every page after login: top bar, sidebar menu, and the page itself on the right.
// Someone who is not signed in is sent to the login page.

import { Navigate, Outlet } from "react-router-dom";
import { useCurrentUser } from "../../CurrentUser.jsx";
import Sidebar from "./Sidebar.jsx";
import TopBar from "./TopBar.jsx";

export default function PortalLayout() {
  const { user } = useCurrentUser();
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="app">
      <TopBar />
      <div className="app__body">
        <Sidebar />
        <main className="app__content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
