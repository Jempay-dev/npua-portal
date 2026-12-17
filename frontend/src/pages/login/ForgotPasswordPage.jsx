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
      <header className="login__header">
        <h1 className="login__title">Վերականգնեք գաղտնաբառը</h1>
        <p className="login__subtitle login__subtitle--small">
          Մուտքագրեք ձեր համալսարանական էլ. հասցեն, և մենք կուղարկենք վերականգնման հղում։
        </p>
      </header>

      <form className="login__form login__form--spaced" onSubmit={sendForm} noValidate>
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
            <p className="login-hint login-hint--below">
              Եթե այս էլ. հասցեով հաշիվ գոյություն ունի, մենք կուղարկենք գաղտնաբառի վերականգնման հրահանգներ։
            </p>
          )}
        </div>

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Ուղարկվում է…" : "Ուղարկել հղումը"}
        </button>
      </form>

      <BackToSignInLink />

      <p className="login__footer login__footer--center login__footer--far">
        Օգնության կարիք ունե՞ք
        <a href="mailto:admin@polytech.am" className="login-link">
          Կապվեք ադմինիստրացիայի հետ
        </a>
      </p>
    </>
  );
}
