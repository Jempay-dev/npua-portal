// The frame of every login page: the university picture on the left, a white card with the form on the right.

import { Outlet } from "react-router-dom";

export default function LoginLayout() {
  return (
    <div className="auth">
      <aside className="auth__brand" aria-label="National Polytechnic University of Armenia" />
      <main className="auth__main">
        <div className="auth__card">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
