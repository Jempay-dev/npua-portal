// Auth API layer.
// For now these functions check the made-up users in the local store.
// When the backend is ready, replace each body with a real fetch() call —
// the pages won't need to change.

import { readDatabase, updateItem } from "../data/database.js";

const wait = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

const findUser = (email) => readDatabase().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

export async function signIn({ email, password }) {
  await wait();
  const user = findUser(email);
  if (!user || !user.active || user.password !== password) {
    throw new Error("Սխալ էլ. հասցե կամ գաղտնաբառ։");
  }
  return user;
}

/** Asks the signed-in user for their password again (used before signing). */
export async function checkPassword({ userId, password }) {
  await wait(300);
  const user = readDatabase().users.find((u) => u.id === userId);
  if (!user || user.password !== password) throw new Error("Գաղտնաբառը սխալ է։");
  return true;
}

export async function checkActivationCode({ email, code }) {
  await wait();
  if (code.length !== 6) throw new Error("Մուտքագրեք 6 նիշանոց կոդը։");
  const user = findUser(email);
  if (!user || user.active || user.activationCode !== code) {
    throw new Error("Էլ. հասցեն կամ կոդը սխալ է։");
  }
  return { email: user.email };
}

export async function activateAccount({ email, password }) {
  await wait();
  const user = findUser(email);
  if (!user) throw new Error("Հաշիվը չի գտնվել։");
  updateItem("users", user.id, { password, active: true, activationCode: null });
  return { email };
}

export async function requestPasswordReset() {
  await wait();
  return { ok: true };
}

export async function resetPassword() {
  await wait();
  return { ok: true };
}
