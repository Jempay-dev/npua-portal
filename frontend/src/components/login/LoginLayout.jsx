// The frame of every login page: the university picture on the left, a white card with the form on the right.

import { Outlet } from "react-router-dom";

export default function LoginLayout() {
  return (
    <div className="login">
      <aside className="login__picture" aria-label="National Polytechnic University of Armenia" />
      <main className="login__main">
        <div className="login__card">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
