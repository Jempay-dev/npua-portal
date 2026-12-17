import { findById } from "../../data/lookups.js";
import { textMatches } from "../../helpers/format.js";

// Shared pieces for room (լսարան) lists: the Ուսումնական մաս's / դեկանատ's Դասասենյակներ page and the ամբիոնի վարիչ's page.
// Who a room belongs to:
//   instituteId null            → Համալսարանային (the whole university may use it)
//   instituteId, no departmentId → Ընդհանուր (any ամբիոն of that ինստիտուտ)
//   departmentId                 → only that ամբիոն
// The վարիչ sees only his own ամբիոն, so he gets no Ամբիոն column.

export const SHARED_ROOM = "Ընդհանուր";
export const UNIVERSITY_ROOM = "Համալսարանային";
const yesNo = (value) => (value ? "Այո" : "Ոչ");

export const roomOwnerName = (data, room) =>
  !room.instituteId ? UNIVERSITY_ROOM : (findById(data.departments, room.departmentId)?.name ?? SHARED_ROOM);

export function roomTableColumns(data, { showDepartment = true, showInstitute = false } = {}) {
  return [
    { key: "name", label: "Լսարան", className: "strong" },
    { key: "capacity", label: "Տեղեր", className: "num" },
    showInstitute && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (r) => findById(data.institutes, r.instituteId)?.shortName ?? "—",
    },
    showDepartment && { key: "department", label: "Ամբիոն", render: (r) => roomOwnerName(data, r) },
    { key: "projector", label: "Պրոյեկտոր", render: (r) => yesNo(r.projector) },
    { key: "computer", label: "Համակարգիչ", render: (r) => yesNo(r.computer) },
  ].filter(Boolean);
}

/** Search by room number / name, and "Նվազագույն / Առավելագույն տեղեր" ("" = no limit on that side). */
export const roomMatchesFilters = (room, search, minSeats, maxSeats) =>
  textMatches(room.name, search) &&
  (!minSeats || room.capacity >= Number(minSeats)) &&
  (!maxSeats || room.capacity <= Number(maxSeats));
