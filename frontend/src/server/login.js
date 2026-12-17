// The (for now fake) server for signing in, account activation and passwords.
// These functions check the made-up users in the browser database. When the real server is ready,
// each body becomes a call to it — the pages won't need to change.

import { readDatabase, updateItem } from "../data/database.js";

/** Waits a little, like a real server would. */
const fakeNetworkDelay = (milliseconds = 400) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const findUserByEmail = (email) =>
  readDatabase().users.find((user) => user.email.toLowerCase() === email.trim().toLowerCase());

export async function signIn({ email, password }) {
  await fakeNetworkDelay();
  const user = findUserByEmail(email);
  if (!user || !user.isActive || user.password !== password) {
    throw new Error("Սխալ էլ. հասցե կամ գաղտնաբառ։");
  }
  return user;
}

/** Asks the signed-in user for their password again (used before signing a grade sheet). */
export async function checkPassword({ userId, password }) {
  await fakeNetworkDelay(300);
  const user = readDatabase().users.find((candidate) => candidate.id === userId);
  if (!user || user.password !== password) throw new Error("Գաղտնաբառը սխալ է։");
  return true;
}

export async function checkActivationCode({ email, code }) {
  await fakeNetworkDelay();
  if (code.length !== 6) throw new Error("Մուտքագրեք 6 նիշանոց կոդը։");
  const user = findUserByEmail(email);
  if (!user || user.isActive || user.activationCode !== code) {
    throw new Error("Էլ. հասցեն կամ կոդը սխալ է։");
  }
  return { email: user.email };
}

export async function activateAccount({ email, password }) {
  await fakeNetworkDelay();
  const user = findUserByEmail(email);
  if (!user) throw new Error("Հաշիվը չի գտնվել։");
  updateItem("users", user.id, { password, isActive: true, activationCode: null });
  return { email };
}

export async function requestPasswordReset() {
  await fakeNetworkDelay();
  return { ok: true };
}

export async function resetPassword() {
  await fakeNetworkDelay();
  return { ok: true };
}
