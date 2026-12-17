// Deleting something that still has things in it (an ամբիոն, a մասնագիտություն):
// everything inside is first moved to another one of the same kind, then it is deleted,
// so nothing is left without an owner.
//
//   itemName: the name of what is being deleted
//   contents: what will be moved, e.g. ["3 խումբ (57 ուսանող)"]
//   targetLabel / targets: the dropdown of where it can go — [{ value, label }]
//   onConfirm(targetId): called with the chosen target

import { useState } from "react";
import Dialog from "./Dialog.jsx";

export default function MoveAndDeleteDialog({ title, itemName, contents, targetLabel, targets, onConfirm, onClose }) {
  const [targetId, setTargetId] = useState("");

  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--plain" onClick={onClose}>
            Չեղարկել
          </button>
          {targets.length > 0 && (
            <button
              type="button"
              className="button button--danger"
              disabled={!targetId}
              onClick={() => onConfirm(targetId)}
            >
              Տեղափոխել և ջնջել
            </button>
          )}
        </>
      }
    >
      <p>
        «<strong>{itemName}</strong>» դատարկ չէ․ {contents.join(", ")}։
      </p>
      {targets.length === 0 ? (
        <p className="message message--warning">Տեղափոխելու տեղ չկա։ Նախ ստեղծեք ևս մեկը, հետո ջնջեք այս մեկը։</p>
      ) : (
        <>
          <p className="secondary-text">Ջնջելուց առաջ ամբողջը կտեղափոխվի ձեր ընտրածին։</p>
          <label className="form-field">
            <span className="form-label">{targetLabel}</span>
            <select className="input" value={targetId} onChange={(event) => setTargetId(event.target.value)}>
              <option value="">— Ընտրել —</option>
              {targets.map((target) => (
                <option key={target.value} value={target.value}>
                  {target.label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </Dialog>
  );
}
