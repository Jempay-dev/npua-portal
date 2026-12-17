// Making and changing accounts in the database (the rules about accounts are in rules/accounts.js).

import { addItem, newId, updateItem } from "./database.js";
import { newActivationCode } from "../rules/accounts.js";

/**
 * Adds a new account: it starts inactive, with a one-time activation code.
 * idPrefix: "u" for staff accounts, "us" for students. Returns the new account (to show its code).
 */
export function addAccount(fields, idPrefix = "u") {
  const account = {
    id: newId(idPrefix),
    ...fields,
    password: null,
    isActive: false,
    activationCode: newActivationCode(),
  };
  addItem("users", account);
  return account;
}

/**
 * Gives an account a new one-time activation code: the account is switched off and its password removed
 * until the person activates it again. Returns the account with its new code (to show it).
 */
export function giveNewActivationCode(account) {
  const activationCode = newActivationCode();
  updateItem("users", account.id, { activationCode, isActive: false, password: null });
  return { ...account, activationCode, isActive: false, password: null };
}
