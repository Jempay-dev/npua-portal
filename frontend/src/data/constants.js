// Fixed values used across the whole site.

// The semester "today" (Nov 2026). Lists use it as the default filter.
export const CURRENT_YEAR = "2026-2027";
export const CURRENT_TERM = 1;

export const ACADEMIC_YEARS = ["2023-2024", "2024-2025", "2025-2026", "2026-2027"];

// Shown at the top for the Ուսումնական մաս (who belongs to no ինստիտուտ).
export const UNIVERSITY_NAME = "Հայաստանի ազգային պոլիտեխնիկական համալսարան";

export const DEGREE_LEVELS = {
  bachelor: { label: "Բակալավր", short: "Բ" },
  master: { label: "Մագիստրոս", short: "Մ" },
};

export const ASSESSMENT_TYPES = {
  exam: "Քննություն",
  credit: "Ստուգարք",
};

export const FUNDING_TYPES = {
  state: { label: "Պետպատվեր", short: "Պ" },
  paid: { label: "Վճարովի", short: "Վ" },
};

export const GENDERS = {
  male: "Արական",
  female: "Իգական",
};

// Staff account types (shown on the Օգտատերեր page).
// Students have type "student"; their accounts are made on the Ուսանողներ page.
export const STAFF_ACCOUNT_TYPES = {
  dean: "Դեկանատ",
  department: "Ամբիոն",
};

// Shown instead of names when the whole ամբիոն is responsible for an exam.
export const COMMISSION_LABEL = "Հանձնաժողով";

// Permissions given to each account (by the Ուսումնական մաս for դեկանատ accounts, by the դեկանատ for the rest).
// The Քննատախտակ is not here: only the Ուսումնական մաս makes it.
export const PERMISSIONS = {
  enterGrades: "Գնահատականների մուտքագրում",
  submitSheet: "Տեղեկագրի ուղարկում",
  approveSheet: "Տեղեկագրի հաստատում",
  editData: "Ուսանողների և ուսումնական տվյալների խմբագրում",
  manageAccounts: "Հաշիվների ստեղծում և կառավարում",
};

// Ведомость (քննական տեղեկագիր) life cycle:
// draft → head_review (ամբիոնի վարիչ) → dean_review (դեկանատ) → approved
export const GRADE_SHEET_STATUSES = {
  draft: { label: "Սևագիր", tone: "neutral" },
  head_review: { label: "Վարիչի մոտ", tone: "warning" },
  dean_review: { label: "Դեկանատում", tone: "info" },
  approved: { label: "Հաստատված", tone: "success" },
};

export const POSITIONS = ["Պրոֆեսոր", "Դոցենտ", "Ավագ դասախոս", "Ասիստենտ", "Մասնագետ"];
