// The small icon buttons of table rows and cards: edit (a pencil) and delete (a red bin).
// `title` is the tooltip; iconSize makes the icon smaller (16 in cards).

import { EditIcon, TrashIcon } from "./Icons.jsx";

export function EditButton({ onClick, title = "Խմբագրել", iconSize }) {
  return (
    <button type="button" className="icon-button" title={title} onClick={onClick}>
      <EditIcon size={iconSize} />
    </button>
  );
}

export function DeleteButton({ onClick, title = "Ջնջել", iconSize }) {
  return (
    <button type="button" className="icon-button icon-button--danger" title={title} onClick={onClick}>
      <TrashIcon size={iconSize} />
    </button>
  );
}
