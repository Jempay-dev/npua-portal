// Small colored labels: a general one, and the ones that show the step of a grade sheet
// and the state of an account.

import { GRADE_SHEET_STATUSES } from "../../data/constants.js";
import { ACCOUNT_STATUSES, accountStatus } from "../../rules/accounts.js";

/** tone (the color): neutral | success | warning | info | danger */
export default function Badge({ tone = "neutral", children }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function GradeSheetStatusBadge({ status }) {
  const { label, tone } = GRADE_SHEET_STATUSES[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function AccountStatusBadge({ account }) {
  const { label, tone } = ACCOUNT_STATUSES[accountStatus(account)];
  return <Badge tone={tone}>{label}</Badge>;
}
