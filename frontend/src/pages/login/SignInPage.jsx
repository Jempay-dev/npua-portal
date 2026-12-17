// Մուտք: signing in with email and password.
// "Հիշել ինձ" keeps the user signed in after the browser is closed (see CurrentUser.jsx).

import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import TextField from "../../components/login/TextField.jsx";
import { LockIcon, MailIcon } from "../../components/login/LoginIcons.jsx";
import { signIn } from "../../server/login.js";
import { useCurrentUser } from "../../CurrentUser.jsx";

export default function SignInPage() {
  const navigate = useNavigate();
  const { user, login } = useCurrentUser();
  const [form, setForm] = useState({ email: "", password: "", rememberMe: false });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  // One change handler for every field of the form; a checkbox gives true / false.
  const updateField = (name) => (event) =>
    setForm((current) => ({
      ...current,
      [name]: event.target.type === "checkbox" ? event.target.checked : event.target.value,
    }));

  const sendForm = async (event) => {
    event.preventDefault();
    setError("");
    setIsLoading(true);
    try {
      const signedInUser = await signIn(form);
      login(signedInUser, form.rememberMe);
      navigate("/", { replace: true });
    } catch (failure) {
      setError(failure.message);
      setIsLoading(false);
    }
  };

  return (
    <>
      <header className="login__header">
        <h1 className="login__title">Բարի վերադարձ</h1>
        <p className="login__subtitle">Մուտք գործեք ձեր համալսարանական հաշիվ</p>
      </header>

      <form className="login__form" onSubmit={sendForm} noValidate>
        <TextField
          label="Էլ. հասցե"
          icon={MailIcon}
          type="email"
          placeholder="name@polytech.am"
          autoComplete="email"
          value={form.email}
          onChange={updateField("email")}
        />
        <TextField
          label="Գաղտնաբառ"
          icon={LockIcon}
          type="password"
          placeholder="••••••••••••"
          autoComplete="current-password"
          value={form.password}
          onChange={updateField("password")}
        />

        <div className="login__row">
          <label className="login-checkbox">
            <input type="checkbox" checked={form.rememberMe} onChange={updateField("rememberMe")} />
            <span className="login-checkbox__box" aria-hidden="true" />
            Հիշել ինձ
          </label>
          <Link to="/forgot-password" className="login-link">
            Մոռացե՞լ եք գաղտնաբառը
          </Link>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Մուտք…" : "Մուտք"}
        </button>
      </form>

      <p className="login__footer login__footer--center">
        Առաջին անգա՞մ եք այստեղ
        <Link to="/activate" className="login-link">
          Ակտիվացրեք ձեր հաշիվը
        </Link>
      </p>
    </>
  );
}
