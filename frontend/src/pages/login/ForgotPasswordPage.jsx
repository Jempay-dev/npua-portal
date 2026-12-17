// Մոռացե՞լ եք գաղտնաբառը: asks for the email to send a reset link to
// (nothing is really sent yet: there is no server).

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TextField from "../../components/login/TextField.jsx";
import BackToSignInLink from "../../components/login/BackToSignInLink.jsx";
import { MailIcon } from "../../components/login/LoginIcons.jsx";
import { requestPasswordReset } from "../../server/login.js";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sendForm = async (event) => {
    event.preventDefault();
    if (!email.trim()) return setError("Մուտքագրեք ձեր համալսարանական էլ. հասցեն։");
    setError("");
    setIsLoading(true);
    try {
      await requestPasswordReset({ email });
      navigate("/forgot-password/sent");
    } catch (failure) {
      setError(failure.message);
      setIsLoading(false);
    }
  };

  return (
    <>
      <header className="auth__header">
        <h1 className="auth__title">Վերականգնեք գաղտնաբառը</h1>
        <p className="auth__subtitle auth__subtitle--sm">
          Մուտքագրեք ձեր համալսարանական էլ. հասցեն, և մենք կուղարկենք վերականգնման հղում։
        </p>
      </header>

      <form className="auth__form auth__form--spaced" onSubmit={sendForm} noValidate>
        <div>
          <TextField
            label="Համալսարանական էլ. հասցե"
            icon={MailIcon}
            type="email"
            placeholder="name@polytech.am"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={error}
          />
          {!error && (
            <p className="hint hint--below">
              Եթե այս էլ. հասցեով հաշիվ գոյություն ունի, մենք կուղարկենք գաղտնաբառի վերականգնման հրահանգներ։
            </p>
          )}
        </div>

        <button type="submit" className="btn-primary" disabled={isLoading}>
          {isLoading ? "Ուղարկվում է…" : "Ուղարկել հղումը"}
        </button>
      </form>

      <BackToSignInLink />

      <p className="auth__footer auth__footer--center auth__footer--far">
        Օգնության կարիք ունե՞ք
        <a href="mailto:admin@polytech.am" className="link">
          Կապվեք ադմինիստրացիայի հետ
        </a>
      </p>
    </>
  );
}
