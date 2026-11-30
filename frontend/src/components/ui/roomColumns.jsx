import Badge from "./Badge.jsx";
import { byId } from "../../data/queries.js";
import { ROOM_STATUS } from "../../data/constants.js";

// Table columns for a list of rooms (լսարաններ), shared by the դեկանատ's Դասասենյակներ page
// and the ամբիոնի վարիչ's page. The վարիչ sees only his own ամբիոն, so he gets no Ամբիոն column.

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
    {
      key: "status",
      label: "Կարգավիճակ",
      render: (r) => <Badge tone={ROOM_STATUS[r.status].tone}>{ROOM_STATUS[r.status].label}</Badge>,
    },
  ].filter(Boolean);
}
