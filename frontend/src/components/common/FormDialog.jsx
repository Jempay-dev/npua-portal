// A dialog window with a form, built from a list of fields. Every "add" and "edit" on the site uses it.
//
// fields: [{ name, label, type, options, required, fullWidth, hiddenWhen }]
//   type: "text" (the default) | "email" | "number" | "date" | "select" | "checkboxes" | "yesno"
//         ("yesno" is an Այո / Ոչ choice that gives true / false)
//   options: the choices of "select" and "checkboxes": [{ value, label }]
//   required: the form can't be saved while this field is empty
//   fullWidth: the field takes the whole row instead of half of it
//   hiddenWhen(values): return true to hide the field (e.g. depending on another field's value)
// onSubmit(values) gets every field's value; number fields come as numbers.

import { useState } from "react";
import Dialog from "./Dialog.jsx";

const EMPTY_VALUE = { checkboxes: [], yesno: false }; // every other type starts as ""

export default function FormDialog({ title, fields, initialValues = {}, submitLabel = "Պահպանել", onSubmit, onClose }) {
  const [values, setValues] = useState(() => {
    const startValues = {};
    for (const field of fields) {
      startValues[field.name] = initialValues[field.name] ?? EMPTY_VALUE[field.type] ?? "";
    }
    return startValues;
  });
  const [error, setError] = useState("");

  const setValue = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  const visibleFields = fields.filter((field) => !field.hiddenWhen?.(values));

  const save = (event) => {
    event.preventDefault();
    const emptyRequiredField = visibleFields.find(
      (field) => field.required && String(values[field.name] ?? "").trim() === "",
    );
    if (emptyRequiredField) return setError(`Լրացրեք «${emptyRequiredField.label}» դաշտը։`);

    // Number fields hold text while typing; turn them into numbers.
    const result = { ...values };
    for (const field of fields) {
      if (field.type === "number" && result[field.name] !== "") result[field.name] = Number(result[field.name]);
    }
    onSubmit(result);
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--plain" onClick={onClose}>
            Չեղարկել
          </button>
          <button type="submit" form="form-dialog" className="button button--main">
            {submitLabel}
          </button>
        </>
      }
    >
      <form id="form-dialog" className="form-grid" onSubmit={save} noValidate>
        {visibleFields.map((field) => (
          <div key={field.name} className={`form-field ${field.fullWidth ? "form-field--full-width" : ""}`}>
            <span className="form-label">
              {field.label}
              {field.required && <span className="form-required"> *</span>}
            </span>
            <FieldInput field={field} value={values[field.name]} onChange={(value) => setValue(field.name, value)} />
          </div>
        ))}
        {error && <p className="form-error form-field--full-width">{error}</p>}
      </form>
    </Dialog>
  );
}

/** The input of one field, chosen by its type. */
function FieldInput({ field, value, onChange }) {
  if (field.type === "yesno") {
    return (
      <select
        className="input"
        value={value ? "yes" : "no"}
        onChange={(event) => onChange(event.target.value === "yes")}
        aria-label={field.label}
      >
        <option value="yes">Այո</option>
        <option value="no">Ոչ</option>
      </select>
    );
  }

  if (field.type === "select") {
    return (
      <select
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={field.label}
      >
        <option value="">— Ընտրել —</option>
        {field.options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.type === "checkboxes") {
    const toggleChoice = (choice) =>
      onChange(value.includes(choice) ? value.filter((chosen) => chosen !== choice) : [...value, choice]);
    return (
      <div className="form-checkboxes">
        {field.options.map((option) => (
          <label key={option.value} className="form-checkbox">
            <input type="checkbox" checked={value.includes(option.value)} onChange={() => toggleChoice(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    );
  }

  return (
    <input
      className="input"
      type={field.type ?? "text"}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={field.label}
      step={field.type === "number" ? "any" : undefined}
    />
  );
}
