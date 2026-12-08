// Sidebar menu. Which items a user sees depends on their type and permissions.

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
} from "../ui/Icons.jsx";

// Ուսումնական մաս: makes ինստիտուտներ, rooms and the Քննատախտակ; everything else is view only.
const RECTOR_MENU = [
  { to: "/", label: "Գլխավոր", icon: HomeIcon },
  { section: "Կառուցվածք" },
  { to: "/institutes", label: "Ինստիտուտներ", icon: UniversityIcon },
  { to: "/departments", label: "Ամբիոններ", icon: BuildingIcon },
  { to: "/specialties", label: "Մասնագիտություններ", icon: ListIcon },
  { section: "Տվյալներ" },
  { to: "/students", label: "Ուսանողներ", icon: StudentIcon },
  { to: "/groups", label: "Խմբեր", icon: GroupIcon },
  { to: "/subjects", label: "Առարկաներ", icon: BookIcon },
  { to: "/rooms", label: "Դասասենյակներ", icon: DoorIcon },
  { to: "/users", label: "Օգտատերեր", icon: UserCogIcon },
  { section: "Քննություններ" },
  { to: "/schedule", label: "Քննատախտակ", icon: CalendarIcon },
];

const DEAN_MENU = [
  { to: "/", label: "Գլխավոր", icon: HomeIcon },
  { section: "Տվյալներ" },
  { to: "/departments", label: "Ամբիոններ", icon: BuildingIcon },
  { to: "/specialties", label: "Մասնագիտություններ", icon: ListIcon },
  { to: "/students", label: "Ուսանողներ", icon: StudentIcon },
  { to: "/groups", label: "Խմբեր", icon: GroupIcon },
  { to: "/subjects", label: "Առարկաներ", icon: BookIcon },
  { to: "/rooms", label: "Դասասենյակներ", icon: DoorIcon },
  { to: "/workload", label: "Բեռնվածություն", icon: LinkIcon },
  { section: "Քննություններ" },
  { to: "/sheets", label: "Տեղեկագրեր", icon: SheetIcon },
  { to: "/progress", label: "Առաջադիմություն", icon: ChartIcon },
  { to: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
  { section: "Կառավարում", permission: "manageAccounts" },
  { to: "/users", label: "Օգտատերեր", icon: UserCogIcon, permission: "manageAccounts" },
];

const DEPARTMENT_MENU = [
  { to: "/department", label: "Ամբիոն", icon: BuildingIcon, headOnly: true },
  { to: "/", label: "Իմ առարկաները", icon: BookIcon },
  { to: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
  { to: "/department-rooms", label: "Դասասենյակներ", icon: DoorIcon, headOnly: true },
];

const STUDENT_MENU = [
  { to: "/", label: "Իմ գնահատականները", icon: SheetIcon },
  { to: "/my-progress", label: "Առաջադիմություն", icon: ChartIcon },
  { to: "/exams", label: "Քննատախտակ", icon: CalendarIcon },
];

export function menuFor({ isRector, isDean, isStudent, headOf, can }) {
  const menu = isRector ? RECTOR_MENU : isDean ? DEAN_MENU : isStudent ? STUDENT_MENU : DEPARTMENT_MENU;
  return menu.filter((item) => {
    if (item.permission && !can(item.permission)) return false;
    if (item.headOnly && !headOf) return false;
    return true;
  });
}
