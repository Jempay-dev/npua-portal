// The row of one-digit boxes for the 6-digit activation code.
// `value` is a list of digits as text, one per box, e.g. ["1", "2", "", "", "", ""].
// Typing jumps to the next box, Backspace goes back, and a pasted code fills all the boxes.

import { useId, useRef } from "react";

export default function CodeInput({ value, onChange, label }) {
  const labelId = useId();
  const boxes = useRef([]);
  const boxCount = value.length;

  const focusBox = (index) => boxes.current[Math.max(0, Math.min(boxCount - 1, index))]?.focus();

  const setDigit = (index, digit) => {
    if (index < 0 || index >= boxCount) return;
    const digits = value.slice();
    digits[index] = digit;
    onChange(digits);
  };

  const typeDigit = (index, event) => {
    const digit = event.target.value.replace(/\D/g, "").slice(-1);
    if (!digit) return;
    setDigit(index, digit);
    focusBox(index + 1);
  };

  const handleKey = (index, event) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (value[index]) setDigit(index, "");
      else {
        setDigit(index - 1, "");
        focusBox(index - 1);
      }
    } else if (event.key === "ArrowLeft") focusBox(index - 1);
    else if (event.key === "ArrowRight") focusBox(index + 1);
  };

  const pasteCode = (event) => {
    const pastedDigits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, boxCount);
    if (!pastedDigits) return;
    event.preventDefault();
    onChange(Array.from({ length: boxCount }, (_, index) => pastedDigits[index] ?? ""));
    focusBox(pastedDigits.length);
  };

  return (
    <div className="login-field">
      <span className="login-field__label" id={labelId}>
        {label}
      </span>
      <div className="login-code" role="group" aria-labelledby={labelId}>
        {value.map((digit, index) => (
          <input
            key={index}
            ref={(box) => (boxes.current[index] = box)}
            className="login-code__box"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={1}
            placeholder="–"
            value={digit}
            aria-label={`Նիշ ${index + 1}`}
            onChange={(event) => typeDigit(index, event)}
            onKeyDown={(event) => handleKey(index, event)}
            onPaste={pasteCode}
            onFocus={(event) => event.target.select()}
          />
        ))}
      </div>
    </div>
  );
}
