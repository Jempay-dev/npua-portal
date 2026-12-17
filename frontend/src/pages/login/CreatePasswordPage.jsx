// Account activation, step 2: choosing a password (after the code was checked on ActivateAccountPage).

import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import TextField from "../../components/login/TextField.jsx";
import { LockIcon } from "../../components/login/LoginIcons.jsx";
import { activateAccount } from "../../server/login.js";
import { PASSWORD_HINT, newPasswordProblem } from "../../rules/passwords.js";

export default function CreatePasswordPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const email = state?.email;

  const [password, setPassword] = useState("");
  const [repeatedPassword, setRepeatedPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // This step only makes sense after the code was verified.
  if (!email) return <Navigate to="/activate" replace />;

  const sendForm = async (event) => {
    event.preventDefault();
    const problem = newPasswordProblem(password, repeatedPassword);
    if (problem) return setError(problem);
    setError("");
    setIsLoading(true);
    try {
      await activateAccount({ email, password });
      navigate("/login", { replace: true });
    } catch (failure) {
      setError(failure.message);
      setIsLoading(false);
    }
  };

  return (
    <>
      <header className="login__header">
        <h1 className="login__title">Ստեղծեք ձեր գաղտնաբառը</h1>
        <p className="login__subtitle login__subtitle--small">
          Ձեր էլ. հասցեն հաստատված է։ Ընտրեք գաղտնաբառ հետագա մուտքերի համար։
        </p>
      </header>

      <form className="login__form login__form--tight" onSubmit={sendForm} noValidate>
        <TextField label="Համալսարանական էլ. հասցե" type="email" value={email} verified />
        <TextField
          label="Նոր գաղտնաբառ"
          icon={LockIcon}
          type="password"
          placeholder="Ստեղծեք գաղտնաբառ"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label="Հաստատեք գաղտնաբառը"
          icon={LockIcon}
          type="password"
          placeholder="Կրկին մուտքագրեք գաղտնաբառը"
          autoComplete="new-password"
          value={repeatedPassword}
          onChange={(event) => setRepeatedPassword(event.target.value)}
        />
        <p className={error ? "form-error" : "login-hint"} role={error ? "alert" : undefined}>
          {error || PASSWORD_HINT}
        </p>

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Ակտիվացվում է…" : "Ակտիվացնել հաշիվը"}
        </button>
      </form>

      <p className="login__footer login__footer--center">
        Արդեն ակտիվացրե՞լ եք
        <Link to="/login" className="login-link">
          Մուտք
        </Link>
      </p>
    </>
  );
}
