// Shared pieces of the two room (լսարան) lists: the Դասասենյակներ page of the Ուսումնական մաս / դեկանատ,
// and the ամբիոնի վարիչ's page. Who a room belongs to:
//   no instituteId                → Համալսարանային (the whole university may use it)
//   instituteId, no departmentId  → Ընդհանուր (any ամբիոն of that ինստիտուտ)
//   departmentId                  → only that ամբիոն
// The վարիչ sees only their own ամբիոն's rooms, so that page has no Ամբիոն column.

import { findById } from "../../data/lookups.js";
import { textMatches } from "../../helpers/format.js";

export const SHARED_ROOM = "Ընդհանուր";
export const UNIVERSITY_ROOM = "Համալսարանային";
const yesOrNo = (value) => (value ? "Այո" : "Ոչ");

/** The text of the Ամբիոն column: the ամբիոն's name, Ընդհանուր or Համալսարանային. */
export const roomOwnerName = (data, room) =>
  !room.instituteId ? UNIVERSITY_ROOM : (findById(data.departments, room.departmentId)?.name ?? SHARED_ROOM);

export function roomTableColumns(data, { showDepartment = true, showInstitute = false } = {}) {
  return [
    { key: "name", label: "Լսարան", className: "bold" },
    { key: "seats", label: "Տեղեր", className: "number" },
    showInstitute && {
      key: "institute",
      label: "Ինստիտուտ",
      render: (room) => findById(data.institutes, room.instituteId)?.shortName ?? "—",
    },
    showDepartment && { key: "department", label: "Ամբիոն", render: (room) => roomOwnerName(data, room) },
    { key: "hasProjector", label: "Պրոյեկտոր", render: (room) => yesOrNo(room.hasProjector) },
    { key: "hasComputer", label: "Համակարգիչ", render: (room) => yesOrNo(room.hasComputer) },
  ].filter(Boolean);
}

/** Search by room number / name, and "Նվազագույն / Առավելագույն տեղեր" ("" = no limit on that side). */
export const roomMatchesFilters = (room, search, minSeats, maxSeats) =>
  textMatches(room.name, search) &&
  (!minSeats || room.seats >= Number(minSeats)) &&
  (!maxSeats || room.seats <= Number(maxSeats));
