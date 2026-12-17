// A text box of the login pages: a label, an optional icon on the left, a show/hide button for passwords,
// and an optional "verified" look (read-only, with a green check).

import { useId, useState } from "react";
import { CheckIcon, EyeIcon, EyeOffIcon } from "./LoginIcons.jsx";

export default function TextField({ label, icon: Icon, type = "text", verified = false, error, ...inputProps }) {
  const inputId = useId();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && isPasswordVisible ? "text" : type;

  const controlClasses = [
    "login-field__box",
    verified && "login-field__box--verified",
    error && "login-field__box--error",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="login-field">
      <label className="login-field__label" htmlFor={inputId}>
        {label}
      </label>
      <div className={controlClasses}>
        {Icon && <Icon className="login-field__icon" />}
        <input
          id={inputId}
          type={inputType}
          className="login-field__input"
          readOnly={verified}
          aria-invalid={Boolean(error)}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            className="login-field__show-password"
            onClick={() => setIsPasswordVisible((shown) => !shown)}
            aria-label={isPasswordVisible ? "Թաքցնել գաղտնաբառը" : "Ցույց տալ գաղտնաբառը"}
          >
            {isPasswordVisible ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
        {verified && (
          <span className="login-field__check" aria-label="Հաստատված է">
            <CheckIcon />
          </span>
        )}
      </div>
      {error && <p className="login-field__error">{error}</p>}
    </div>
  );
}
