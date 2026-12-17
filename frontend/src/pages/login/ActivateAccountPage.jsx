// Ակտիվացրեք ձեր հաշիվը, step 1: the email and the 6-digit code the person got from the office.
// Step 2, choosing a password, is CreatePasswordPage.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import TextField from "../../components/login/TextField.jsx";
import CodeInput from "../../components/login/CodeInput.jsx";
import BackToSignInLink from "../../components/login/BackToSignInLink.jsx";
import { MailIcon } from "../../components/login/LoginIcons.jsx";
import { checkActivationCode } from "../../server/login.js";

export default function ActivateAccountPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState(Array(6).fill(""));
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sendForm = async (event) => {
    event.preventDefault();
    setError("");
    if (!email.trim()) return setError("Մուտքագրեք ձեր համալսարանական էլ. հասցեն։");
    setIsLoading(true);
    try {
      const result = await checkActivationCode({ email, code: code.join("") });
      navigate("/activate/password", { state: { email: result.email } });
    } catch (failure) {
      setError(failure.message);
      setIsLoading(false);
    }
  };

  return (
    <>
      <header className="login__header">
        <h1 className="login__title">Ակտիվացրեք ձեր հաշիվը</h1>
        <p className="login__subtitle login__subtitle--small">
          Մուտքագրեք ձեր համալսարանական էլ. հասցեն և ադմինիստրացիայից ստացված մեկանգամյա կոդը։
        </p>
      </header>

      <form className="login__form" onSubmit={sendForm} noValidate>
        <TextField
          label="Համալսարանական էլ. հասցե"
          icon={MailIcon}
          type="email"
          placeholder="name@polytech.am"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <CodeInput label="Մեկանգամյա ակտիվացման կոդ" value={code} onChange={setCode} />

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="login-button" disabled={isLoading}>
          {isLoading ? "Ստուգվում է…" : "Ստուգել կոդը"}
        </button>
      </form>

      <p className="login__footer">
        Նոր կոդի կարիք ունե՞ք
        <a href="mailto:admin@polytech.am" className="login-link">
          Կապվեք ադմինիստրացիայի հետ
        </a>
      </p>
      <BackToSignInLink />
    </>
  );
}
