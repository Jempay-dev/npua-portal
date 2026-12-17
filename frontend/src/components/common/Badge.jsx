import { GRADE_SHEET_STATUSES } from "../../data/constants.js";

/** Small colored label. tone: neutral | success | warning | info | danger */
export default function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function GradeSheetStatusBadge({ status }) {
  const { label, tone } = GRADE_SHEET_STATUSES[status];
  return <Badge tone={tone}>{label}</Badge>;
}
