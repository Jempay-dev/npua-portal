import { useState } from "react";
import Dialog from "./Dialog.jsx";

/**
 * Deleting something that still has people / groups in it (an ամբիոն, a մասնագիտություն):
 * everything inside is first moved to another one of the same kind, then it is deleted,
 * so nothing is left without an owner.
 *
 * contents: what will be moved, e.g. ["3 խումբ (57 ուսանող)"]
 * targets: [{ value, label }] — where it can go
 * onConfirm(targetId)
 */
export default function MoveAndDeleteDialog({ title, name, contents, targetLabel, targets, onConfirm, onClose }) {
  const [targetId, setTargetId] = useState("");

  return (
    <Dialog
      title={title}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Չեղարկել
          </button>
          {targets.length > 0 && (
            <button type="button" className="btn btn--danger" disabled={!targetId} onClick={() => onConfirm(targetId)}>
              Տեղափոխել և ջնջել
            </button>
          )}
        </>
      }
    >
      <p>
        «<strong>{name}</strong>» դատարկ չէ․ {contents.join(", ")}։
      </p>
      {targets.length === 0 ? (
        <p className="notice notice--warning">Տեղափոխելու տեղ չկա։ Նախ ստեղծեք ևս մեկը, հետո ջնջեք այս մեկը։</p>
      ) : (
        <>
          <p className="muted">Ջնջելուց առաջ ամբողջը կտեղափոխվի ձեր ընտրածին։</p>
          <label className="form-field">
            <span className="form-label">{targetLabel}</span>
            <select className="input" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              <option value="">— Ընտրել —</option>
              {targets.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
    </Dialog>
  );
}
