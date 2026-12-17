// The sidebar menus, one per kind of user, in the order they are shown.
// { section } is a small grey heading; { path, label, icon } is a link.
// permission: shown only to accounts with that permission. onlyForHead: shown only to an ամբիոնի վարիչ.

import {
  BookIcon,
  BuildingIcon,
  CalendarIcon,
  ChartIcon,
  DoorIcon,
  GroupIcon,
  HomeIcon,
  LinkIcon,
  ListIcon,
  SheetIcon,
  StudentIcon,
  UniversityIcon,
  UserCogIcon,
} from "../common/Icons.jsx";

// Ուսումնական մաս: makes ինստիտուտներ, rooms and the Քննատախտակ; everything else is view only.
const ACADEMIC_OFFICE_MENU = [
  { path: "/", label: "Գլխավոր", icon: HomeIcon },
  { section: "Կառուցվածք" },
  { path: "/institutes", label: "Ինստիտուտներ", icon: UniversityIcon },
  { path: "/departments", label: "Ամբիոններ", icon: BuildingIcon },
  { path: "/specialties", label: "Մասնագիտություններ", icon: ListIcon },
  { section: "Տվյալներ" },
  { path: "/students", label: "Ուսանողներ", icon: StudentIcon },
  { path: "/groups", label: "Խմբեր", icon: GroupIcon },
  { path: "/subjects", label: "Առարկաներ", icon: BookIcon },
  { path: "/rooms", label: "Դասասենյակներ", icon: DoorIcon },
  { path: "/users", label: "Օգտատերեր", icon: UserCogIcon },
  { section: "Քննություններ" },
  { path: "/schedule", label: "Քննատախտակ", icon: CalendarIcon },
];

const DEANS_OFFICE_MENU = [
  { path: "/", label: "Գլխավոր", icon: HomeIcon },
  { section: "Տվյալներ" },
  { path: "/departments", label: "Ամբիոններ", icon: BuildingIcon },
  { path: "/specialties", label: "Մասնագիտություններ", icon: ListIcon },
  { path: "/students", label: "Ուսանողներ", icon: StudentIcon },
  { path: "/groups", label: "Խմբեր", icon: GroupIcon },
  { path: "/subjects", label: "Առարկաներ", icon: BookIcon },
  { path: "/rooms", label: "Դասասենյակներ", icon: DoorIcon },
  { path: "/workload", label: "Բեռնվածություն", icon: LinkIcon },
  { section: "Քննություններ" },
  { path: "/sheets", label: "Տեղեկագրեր", icon: SheetIcon },
  { path: "/progress", label: "Առաջադիմություն", icon: ChartIcon },
  { path: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
  { section: "Կառավարում", permission: "manageAccounts" },
  { path: "/users", label: "Օգտատերեր", icon: UserCogIcon, permission: "manageAccounts" },
];

const TEACHER_MENU = [
  { path: "/department", label: "Ամբիոն", icon: BuildingIcon, onlyForHead: true },
  { path: "/", label: "Իմ առարկաները", icon: BookIcon },
  { path: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
  { path: "/department-rooms", label: "Դասասենյակներ", icon: DoorIcon, onlyForHead: true },
];

const STUDENT_MENU = [
  { path: "/", label: "Իմ գնահատականները", icon: SheetIcon },
  { path: "/my-progress", label: "Առաջադիմություն", icon: ChartIcon },
  { path: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
];

/** The menu of the signed-in user: only the items their kind of user, permissions and role allow. */
export function sidebarMenuFor({ isAcademicOffice, isDeansOffice, isStudent, ledDepartment, hasPermission }) {
  const menu = isAcademicOffice
    ? ACADEMIC_OFFICE_MENU
    : isDeansOffice
      ? DEANS_OFFICE_MENU
      : isStudent
        ? STUDENT_MENU
        : TEACHER_MENU;
  return menu.filter((item) => {
    if (item.permission && !hasPermission(item.permission)) return false;
    if (item.onlyForHead && !ledDepartment) return false;
    return true;
  });
}
