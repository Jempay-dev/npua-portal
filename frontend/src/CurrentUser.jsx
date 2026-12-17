// Who is signed in, what kind of user they are, and which data they may see.
// "Հիշել ինձ" keeps the session after the browser is closed (localStorage); otherwise it ends with the tab.
//
// Kinds of users (user.type):
//   "academicOffice" — the Ուսումնական մաս, above every ինստիտուտ
//   "deansOffice"    — a Դեկանատ account of one ինստիտուտ
//   "teacher"        — a teacher of an ամբիոն (the վարիչ is a teacher who leads it)
//   "student"        — a student

import { createContext, useContext, useMemo, useState } from "react";
import { useDatabase } from "./data/database.js";
import { findById, instituteIdOfUser, departmentLedBy, dataOfInstitute } from "./data/lookups.js";

const SESSION_KEY = "npua-session";
const CurrentUserContext = createContext(null);

function readSavedSession() {
  try {
    return localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function CurrentUserProvider({ children }) {
  const data = useDatabase();
  const [userId, setUserId] = useState(readSavedSession);
  const user = data.users.find((candidate) => candidate.id === userId && candidate.isActive) ?? null;

  const login = (signedInUser, rememberMe) => {
    try {
      (rememberMe ? localStorage : sessionStorage).setItem(SESSION_KEY, signedInUser.id);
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

  const currentUser = {
    user,
    isAcademicOffice: user?.type === "academicOffice",
    isDeansOffice: user?.type === "deansOffice",
    isStudent: user?.type === "student",
    student: user?.type === "student" ? findById(data.students, user.studentId) : null, // the student's own record
    userInstituteId: instituteIdOfUser(data, user), // null for the Ուսումնական մաս
    ledDepartment: departmentLedBy(data, user), // the ամբիոն this user leads as վարիչ, or null
    hasPermission: (permission) => Boolean(user?.permissions.includes(permission)),
    login,
    logout,
  };

  return <CurrentUserContext.Provider value={currentUser}>{children}</CurrentUserContext.Provider>;
}

/** The signed-in user and what they may do (see the list in CurrentUserProvider). */
export const useCurrentUser = () => useContext(CurrentUserContext);

/**
 * The data this user may see: only their own ինստիտուտ, or everything for the Ուսումնական մաս.
 * Pages read with this instead of useDatabase(); changes still go through data/database.js.
 */
export function useVisibleData() {
  const data = useDatabase();
  const { userInstituteId } = useCurrentUser();
  return useMemo(() => (userInstituteId ? dataOfInstitute(data, userInstituteId) : data), [data, userInstituteId]);
}
