// Fixed values used all over the site: the current semester, the university's name and the fixed lists.
// In every list the left side is the name used in the code, the right side is the Armenian text on screen.

// The semester "today" (Nov 2026). Lists use it as the default filter.
export const CURRENT_YEAR = "2026-2027";
export const CURRENT_TERM = 1;

export const ACADEMIC_YEARS = ["2023-2024", "2024-2025", "2025-2026", "2026-2027"];

// Shown at the top for the Ուսումնական մաս (which belongs to no ինստիտուտ).
export const UNIVERSITY_NAME = "Հայաստանի ազգային պոլիտեխնիկական համալսարան";

export const DEGREE_LEVELS = {
  bachelor: { label: "Բակալավր", short: "Բ" },
  master: { label: "Մագիստրոս", short: "Մ" },
};

// How a subject is assessed at the end of the semester.
export const ASSESSMENT_TYPES = {
  exam: "Քննություն", // a score from 0 to 100
  passFail: "Ստուգարք", // only passed / not passed
};

export const FUNDING_TYPES = {
  state: { label: "Պետպատվեր", short: "Պ" },
  paid: { label: "Վճարովի", short: "Վ" },
};

export const GENDERS = {
  male: "Արական",
  female: "Իգական",
};

// Kinds of staff accounts (shown on the Օգտատերեր page).
// The other two kinds are "academicOffice" (the Ուսումնական մաս) and "student" (made on the Ուսանողներ page).
export const STAFF_ACCOUNT_TYPES = {
  deansOffice: "Դեկանատ",
  teacher: "Ամբիոն",
};

// Shown instead of names when the whole ամբիոն is responsible for an exam.
export const COMMISSION_LABEL = "Հանձնաժողով";

// Permissions given to each account (by the Ուսումնական մաս for դեկանատ accounts, by the դեկանատ for the rest).
// The Քննատախտակ is not here: only the Ուսումնական մաս makes it.
export const PERMISSIONS = {
  enterGrades: "Գնահատականների մուտքագրում",
  sendGradeSheet: "Տեղեկագրի ուղարկում",
  approveGradeSheet: "Տեղեկագրի հաստատում",
  editStudyData: "Ուսանողների և ուսումնական տվյալների խմբագրում",
  manageAccounts: "Հաշիվների ստեղծում և կառավարում",
};

// The steps of a grade sheet (ведомость, քննական տեղեկագիր), in order:
// draft → headReview (ամբիոնի վարիչ) → deansOfficeReview (դեկանատ) → approved
export const GRADE_SHEET_STATUSES = {
  draft: { label: "Սևագիր", tone: "neutral" },
  headReview: { label: "Վարիչի մոտ", tone: "warning" },
  deansOfficeReview: { label: "Դեկանատում", tone: "info" },
  approved: { label: "Հաստատված", tone: "success" },
};

// Job titles a staff account can have.
export const POSITIONS = ["Պրոֆեսոր", "Դոցենտ", "Ավագ դասախոս", "Դասախոս", "Ասիստենտ", "Մասնագետ"];
