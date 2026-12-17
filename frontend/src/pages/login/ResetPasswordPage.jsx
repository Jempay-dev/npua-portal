// Opened from the link in the reset email (/reset-password?token=…): choosing a new password.

import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import TextField from "../../components/login/TextField.jsx";
import BackToSignInLink from "../../components/login/BackToSignInLink.jsx";
import { LockIcon } from "../../components/login/LoginIcons.jsx";
import { resetPassword } from "../../server/login.js";
import { PASSWORD_HINT, newPasswordProblem } from "../../rules/passwords.js";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [repeatedPassword, setRepeatedPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sendForm = async (event) => {
    event.preventDefault();
    const problem = newPasswordProblem(password, repeatedPassword);
    if (problem) return setError(problem);
    setError("");
    setIsLoading(true);
    try {
      await resetPassword({ token, password });
      navigate("/login", { replace: true });
    } catch (failure) {
      setError(failure.message);
      setIsLoading(false);
    }
  };

  return (
    <>
      <header className="login__header">
        <h1 className="login__title">Ստեղծեք նոր գաղտնաբառ</h1>
        <p className="login__subtitle login__subtitle--small">Ընտրեք նոր գաղտնաբառ ձեր համալսարանական հաշվի համար։</p>
      </header>

      <form className="login__form login__form--tight" onSubmit={sendForm} noValidate>
        <TextField
          label="Նոր գաղտնաբառ"
          icon={LockIcon}
          type="password"
          placeholder="Մուտքագրեք նոր գաղտնաբառ"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TextField
          label="Հաստատեք գաղտնաբառը"
          icon={LockIcon}
          type="password"
          placeholder="Կրկին մուտքագրեք նոր գաղտնաբառը"
          autoComplete="new-password"
          value={repeatedPassword}
          onChange={(event) => setRepeatedPassword(event.target.value)}
        />
        <p className={error ? "form-error" : "login-hint"} role={error ? "alert" : undefined}>
          {error || PASSWORD_HINT}
        </p>

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Պահպանվում է…" : "Վերականգնել գաղտնաբառը"}
        </button>
      </form>

      <BackToSignInLink />
    </>
  );
}
