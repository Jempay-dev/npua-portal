// Changing accounts in the database (the rules about accounts are in rules/accounts.js).

import { updateItem } from "./database.js";
import { newActivationCode } from "../rules/accounts.js";

/**
 * Gives an account a new one-time activation code: the account is switched off and its password removed
 * until the person activates it again. Returns the account with its new code (to show it).
 */
export function giveNewActivationCode(account) {
  const activationCode = newActivationCode();
  updateItem("users", account.id, { activationCode, isActive: false, password: null });
  return { ...account, activationCode, isActive: false, password: null };
}
