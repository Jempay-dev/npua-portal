import { byId } from "../../data/queries.js";
import { matches } from "../../utils/format.js";

// Shared pieces for room (լսարան) lists: the դեկանատ's Դասասենյակներ page and the ամբիոնի վարիչ's page.
// The վարիչ sees only his own ամբիոն, so he gets no Ամբիոն column.

export const SHARED_ROOM = "Ընդհանուր"; // a room that belongs to no ամբիոն
const yesNo = (value) => (value ? "Այո" : "Ոչ");

export function roomColumns(data, { showDepartment = true } = {}) {
  return [
    { key: "name", label: "Լսարան", className: "strong" },
    { key: "capacity", label: "Տեղեր", className: "num" },
    showDepartment && {
      key: "department",
      label: "Ամբիոն",
      render: (r) => byId(data.departments, r.departmentId)?.name ?? SHARED_ROOM,
    },
    { key: "projector", label: "Պրոյեկտոր", render: (r) => yesNo(r.projector) },
    { key: "computer", label: "Համակարգիչ", render: (r) => yesNo(r.computer) },
  ].filter(Boolean);
}

/** Search by room number / name, and "Նվազագույն տեղեր": rooms with at least that many seats ("" = any). */
// Empty min / max ("") means no limit on that side.
export const roomMatches = (room, search, minSeats, maxSeats) =>
  matches(room.name, search) &&
  (!minSeats || room.capacity >= Number(minSeats)) &&
  (!maxSeats || room.capacity <= Number(maxSeats));
