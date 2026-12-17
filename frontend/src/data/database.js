// The site's database. For now it lives in the browser (localStorage), so changes survive a page refresh.
// Later every function here will be replaced by calls to the real server; the pages won't need to change.
// Read with useDatabase() / readDatabase(); change with addItem, updateItem, removeItem or updateDatabase.

import { useSyncExternalStore } from "react";
import { createDemoData } from "./demoData.js";

// Change the version when the shape of the data changes, so old saved data is replaced.
const STORAGE_KEY = "npua-data-v13";
const listeners = new Set(); // pages to tell when the data changes
let database = loadSavedData();

function loadSavedData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {
    // storage blocked or broken → start from the demo data
  }
  return createDemoData();
}

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
  } catch {
    // ignore: the site still works, it just won't remember changes
  }
}

function replaceDatabase(newDatabase) {
  database = newDatabase;
  saveData();
  listeners.forEach((tellPage) => tellPage());
}

/* ---------- Reading ---------- */

export const readDatabase = () => database;

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook: the whole database. The page redraws itself when the data changes. */
export function useDatabase() {
  return useSyncExternalStore(subscribe, readDatabase, readDatabase);
}

/* ---------- Writing ---------- */

/** A new unique id: the prefix, then the time and a few random letters, e.g. newId("st"). */
export const newId = (prefix) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Adds one item to a list, e.g. addItem("rooms", room). */
export function addItem(listName, item) {
  replaceDatabase({ ...database, [listName]: [...database[listName], item] });
}

/** Changes some fields of one item, e.g. updateItem("rooms", "r3", { seats: 40 }). */
export function updateItem(listName, id, changes) {
  replaceDatabase({
    ...database,
    [listName]: database[listName].map((item) => (item.id === id ? { ...item, ...changes } : item)),
  });
}

/** Deletes one item, e.g. removeItem("rooms", "r3"). */
export function removeItem(listName, id) {
  replaceDatabase({ ...database, [listName]: database[listName].filter((item) => item.id !== id) });
}

/** Replaces several lists at once, e.g. updateDatabase({ students: [...], users: [...] }). */
export function updateDatabase(changes) {
  replaceDatabase({ ...database, ...changes });
}

/** Puts the original demo data back. */
export function resetToDemoData() {
  replaceDatabase(createDemoData());
}
