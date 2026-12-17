import { createContext, useContext, useMemo, useState } from "react";
import { useDatabase } from "./data/database.js";
import { findById, instituteIdOfUser, departmentLedBy, dataOfInstitute } from "./data/lookups.js";

// Remembers who is signed in.
// "Remember me" → localStorage (survives closing the browser), otherwise sessionStorage.
//
// User types: "rector" (Ուսումնական մաս, the whole university), "dean" (Դեկանատ of one ինստիտուտ),
// "department" (ամբիոն teacher / վարիչ), "student".

const SESSION_KEY = "npua-session";
const CurrentUserContext = createContext(null);

function readSession() {
  try {
    return localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function CurrentUserProvider({ children }) {
  const data = useDatabase();
  const [userId, setUserId] = useState(readSession);
  const user = data.users.find((u) => u.id === userId && u.active) ?? null;

  const login = (signedInUser, remember) => {
    try {
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, signedInUser.id);
    } catch {
      // storage blocked: the session just won't survive a refresh
    }
    setUserId(signedInUser.id);
  };

  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
    setUserId(null);
  };

  const value = {
    user,
    isAcademicOffice: user?.type === "rector",
    isDeansOffice: user?.type === "dean",
    instituteId: instituteIdOfUser(data, user), // null for the Ուսումնական մաս
    isStudent: user?.type === "student",
    student: user?.type === "student" ? findById(data.students, user.studentId) : null, // the student record
    ledDepartment: departmentLedBy(data, user), // the ամբիոն this user leads, or null
    can: (permission) => Boolean(user?.permissions.includes(permission)),
    login,
    logout,
  };

  return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

export const useCurrentUser = () => useContext(CurrentUserContext);

/**
 * The data this user may see: their own ինստիտուտ only, or everything for the Ուսումնական մաս.
 * Pages read with this instead of useDatabase(); writing still goes through data/store.js.
 */
export function useVisibleData() {
  const data = useDatabase();
  const { instituteId } = useCurrentUser();
  return useMemo(() => (instituteId ? dataOfInstitute(data, instituteId) : data), [data, instituteId]);
}
