// Rules for accounts: every new account starts inactive, with a one-time 6-digit activation code.
// The person types the code on the «Ակտիվացրեք ձեր հաշիվը» page and then chooses a password.
// An account is in one of three states (see accountStatus): active, waiting for activation, deactivated.

import { fullName } from "../helpers/format.js";

/** A random 6-digit code, e.g. "482913". */
export const newActivationCode = () => String(Math.floor(100000 + Math.random() * 900000));

export const ACCOUNT_STATUSES = {
  active: { label: "Ակտիվ", tone: "success" },
  waiting: { label: "Սպասում է ակտիվացման", tone: "warning" }, // has a code, not activated yet
  deactivated: { label: "Ապաակտիվացված", tone: "neutral" }, // no code: can't sign in until it gets a new one
};

export function accountStatus(account) {
  if (account.isActive) return "active";
  if (account.activationCode) return "waiting";
  return "deactivated";
}

/** A new code switches an active account off until it is activated again, so the user is asked first. */
export const newCodeQuestion = (account) =>
  `Ստեղծե՞լ նոր կոդ՝ ${fullName(account)}։ Հաշիվն ակտիվ է․ նոր կոդից հետո այն կանջատվի, մինչև նորից ակտիվացվի։`;
