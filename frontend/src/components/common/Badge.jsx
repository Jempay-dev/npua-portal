// Small colored labels: a general one, and the one that shows the step of a grade sheet.

import { GRADE_SHEET_STATUSES } from "../../data/constants.js";

/** tone (the color): neutral | success | warning | info | danger */
export default function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function GradeSheetStatusBadge({ status }) {
  const { label, tone } = GRADE_SHEET_STATUSES[status];
  return <Badge tone={tone}>{label}</Badge>;
}
