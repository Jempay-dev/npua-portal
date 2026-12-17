import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "../common/Icons.jsx";

// Light / dark switch in the top bar. It only puts data-theme="dark" on <html>;
// the dark colors themselves live in styles/tokens.css.
// Not saved yet: every page load starts light. Leaving the portal (sign-out → login)
// removes the dark theme, so the login pages always look the same.

export default function DarkModeSwitch() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (dark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    return () => delete document.documentElement.dataset.theme;
  }, [dark]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label="Մուգ թեմա"
      title={dark ? "Բաց թեմա" : "Մուգ թեմա"}
      className={`theme-switch ${dark ? "is-active" : ""}`}
      onClick={() => setDark(!dark)}
    >
      <span className="theme-switch__knob">{dark ? <MoonIcon size={14} /> : <SunIcon size={14} />}</span>
    </button>
  );
}
