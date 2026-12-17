// The rule for new passwords (account activation and password reset):
// at least 8 characters, and typed the same way twice.

export const PASSWORD_HINT = "Օգտագործեք առնվազն 8 նիշ։";

/** What is wrong with a new password, or "" when it is fine. */
export function newPasswordProblem(password, repeatedPassword) {
  if (password.length < 8) return PASSWORD_HINT;
  if (password !== repeatedPassword) return "Գաղտնաբառերը չեն համընկնում։";
  return "";
}
