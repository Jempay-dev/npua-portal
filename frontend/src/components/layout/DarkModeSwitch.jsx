// Light / dark switch in the top bar. It only puts data-theme="dark" on <html>;
// the dark colors themselves live in styles/tokens.css.
// Not saved yet: every page load starts light. Leaving the portal (sign-out → login)
// removes the dark theme, so the login pages always look the same.

import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "../common/Icons.jsx";

export default function DarkModeSwitch() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (isDark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    return () => delete document.documentElement.dataset.theme;
  }, [isDark]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Մուգ թեմա"
      title={isDark ? "Բաց թեմա" : "Մուգ թեմա"}
      className={`dark-mode-switch ${isDark ? "is-active" : ""}`}
      onClick={() => setIsDark(!isDark)}
    >
      <span className="dark-mode-switch__knob">{isDark ? <MoonIcon size={14} /> : <SunIcon size={14} />}</span>
    </button>
  );
}
