import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";

import AuthLayout from "./components/auth/AuthLayout.jsx";
import AppLayout, { Guard } from "./components/layout/AppLayout.jsx";

// Login screens
import SignIn from "./pages/auth/SignIn.jsx";
import ActivateAccount from "./pages/auth/ActivateAccount.jsx";
import CreatePassword from "./pages/auth/CreatePassword.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetLinkSent from "./pages/auth/ResetLinkSent.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";

// Ուսումնական մաս
import RectorHome from "./pages/rector/RectorHome.jsx";
import InstitutesPage from "./pages/rector/InstitutesPage.jsx";
import InstituteDetailPage from "./pages/rector/InstituteDetailPage.jsx";

// Դեկանատ (most of these pages are also the Ուսումնական մաս's view-only pages)
import DeanHome from "./pages/dean/DeanHome.jsx";
import StudentsPage from "./pages/dean/StudentsPage.jsx";
import GroupsPage from "./pages/dean/GroupsPage.jsx";
import SubjectsPage from "./pages/dean/SubjectsPage.jsx";
import DepartmentDetailPage from "./pages/dean/DepartmentDetailPage.jsx";
import DepartmentsPage from "./pages/dean/DepartmentsPage.jsx";
import SpecialtiesPage from "./pages/dean/SpecialtiesPage.jsx";
import RoomsPage from "./pages/dean/RoomsPage.jsx";
import WorkloadPage from "./pages/dean/WorkloadPage.jsx";
import SheetsPage from "./pages/dean/SheetsPage.jsx";
import ProgressPage from "./pages/dean/ProgressPage.jsx";
import TranscriptPage from "./pages/dean/TranscriptPage.jsx";
import SchedulePage from "./pages/dean/SchedulePage.jsx";
import UsersPage from "./pages/dean/UsersPage.jsx";

// Ամբիոն
import TeacherHome from "./pages/department/TeacherHome.jsx";
import DepartmentPage from "./pages/department/DepartmentPage.jsx";
import DepartmentRoomsPage from "./pages/department/DepartmentRoomsPage.jsx";

// Ուսանող
import StudentGrades from "./pages/student/StudentGrades.jsx";

// Shared
import SheetPage from "./pages/shared/SheetPage.jsx";
import ExamsPage from "./pages/shared/ExamsPage.jsx";

export default function App() {
  const { isRector, isDean, isStudent, student, headOf, can } = useAuth();

  // Wrap a page so only these users can open it.
  // dean: only the դեկանատ (optionally with a permission). office: the դեկանատ or the Ուսումնական մաս
  // (the Ուսումնական մաս has no edit permissions there, so the page is view only). rector: only the Ուսումնական մաս.
  const dean = (page, permission) => <Guard allowed={isDean && (!permission || can(permission))}>{page}</Guard>;
  const office = (page, permission) => (
    <Guard allowed={isRector || (isDean && (!permission || can(permission)))}>{page}</Guard>
  );
  const rector = (page) => <Guard allowed={isRector}>{page}</Guard>;

  const home = isRector ? <RectorHome /> : isDean ? <DeanHome /> : isStudent ? <StudentGrades /> : <TeacherHome />;

  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<SignIn />} />
        <Route path="/activate" element={<ActivateAccount />} />
        <Route path="/activate/password" element={<CreatePassword />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/forgot-password/sent" element={<ResetLinkSent />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      <Route element={<AppLayout />}>
        <Route path="/" element={home} />
        <Route
          path="/sheets/:id"
          element={
            <Guard allowed={!isStudent && !isRector}>
              <SheetPage />
            </Guard>
          }
        />
        <Route
          path="/exams"
          element={
            <Guard allowed={!isRector}>
              <ExamsPage />
            </Guard>
          }
        />
        <Route
          path="/my-progress"
          element={
            <Guard allowed={isStudent}>
              <TranscriptPage studentId={student?.id} />
            </Guard>
          }
        />

        <Route path="/institutes" element={rector(<InstitutesPage />)} />
        <Route path="/institutes/:id" element={rector(<InstituteDetailPage />)} />
        <Route path="/schedule" element={rector(<SchedulePage />)} />

        <Route path="/students" element={office(<StudentsPage />)} />
        <Route path="/students/:id/transcript" element={office(<TranscriptPage />)} />
        <Route path="/groups" element={office(<GroupsPage />)} />
        <Route path="/subjects" element={office(<SubjectsPage />)} />
        <Route path="/departments" element={office(<DepartmentsPage />)} />
        <Route path="/departments/:id" element={office(<DepartmentDetailPage />)} />
        <Route path="/specialties" element={office(<SpecialtiesPage />)} />
        <Route path="/rooms" element={office(<RoomsPage />)} />
        <Route path="/users" element={office(<UsersPage />, "manageAccounts")} />

        <Route path="/workload" element={dean(<WorkloadPage />)} />
        <Route path="/sheets" element={dean(<SheetsPage />)} />
        <Route path="/progress" element={dean(<ProgressPage />)} />

        <Route
          path="/department"
          element={
            <Guard allowed={Boolean(headOf)}>
              <DepartmentPage />
            </Guard>
          }
        />
        <Route
          path="/department-rooms"
          element={
            <Guard allowed={Boolean(headOf)}>
              <DepartmentRoomsPage />
            </Guard>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
