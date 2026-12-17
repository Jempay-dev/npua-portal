import { Navigate, Route, Routes } from "react-router-dom";
import { useCurrentUser } from "./CurrentUser.jsx";

import LoginLayout from "./components/login/LoginLayout.jsx";
import PortalLayout, { Guard } from "./components/layout/PortalLayout.jsx";

// Login screens
import SignInPage from "./pages/login/SignInPage.jsx";
import ActivateAccountPage from "./pages/login/ActivateAccountPage.jsx";
import CreatePasswordPage from "./pages/login/CreatePasswordPage.jsx";
import ForgotPasswordPage from "./pages/login/ForgotPasswordPage.jsx";
import ResetLinkSentPage from "./pages/login/ResetLinkSentPage.jsx";
import ResetPasswordPage from "./pages/login/ResetPasswordPage.jsx";

// Ուսումնական մաս
import AcademicOfficeHomePage from "./pages/home/AcademicOfficeHomePage.jsx";
import InstitutesPage from "./pages/institutes/InstitutesPage.jsx";
import InstituteDetailsPage from "./pages/institutes/InstituteDetailsPage.jsx";

// Դեկանատ (most of these pages are also the Ուսումնական մաս's view-only pages)
import DeansOfficeHomePage from "./pages/home/DeansOfficeHomePage.jsx";
import StudentsPage from "./pages/students/StudentsPage.jsx";
import GroupsPage from "./pages/groups/GroupsPage.jsx";
import SubjectsPage from "./pages/subjects/SubjectsPage.jsx";
import DepartmentDetailsPage from "./pages/departments/DepartmentDetailsPage.jsx";
import DepartmentsPage from "./pages/departments/DepartmentsPage.jsx";
import SpecialtiesPage from "./pages/specialties/SpecialtiesPage.jsx";
import RoomsPage from "./pages/rooms/RoomsPage.jsx";
import WorkloadPage from "./pages/workload/WorkloadPage.jsx";
import GradeSheetsPage from "./pages/grade-sheets/GradeSheetsPage.jsx";
import ProgressPage from "./pages/progress/ProgressPage.jsx";
import TranscriptPage from "./pages/progress/TranscriptPage.jsx";
import ExamScheduleEditorPage from "./pages/exam-schedule/ExamScheduleEditorPage.jsx";
import UsersPage from "./pages/users/UsersPage.jsx";

// Ամբիոն
import TeacherHomePage from "./pages/home/TeacherHomePage.jsx";
import HeadOfDepartmentPage from "./pages/departments/HeadOfDepartmentPage.jsx";
import DepartmentRoomsPage from "./pages/rooms/DepartmentRoomsPage.jsx";

// Ուսանող
import StudentHomePage from "./pages/home/StudentHomePage.jsx";

// Shared
import GradeSheetPage from "./pages/grade-sheets/GradeSheetPage.jsx";
import ExamScheduleViewPage from "./pages/exam-schedule/ExamScheduleViewPage.jsx";

export default function App() {
  const { isAcademicOffice, isDeansOffice, isStudent, student, ledDepartment, can } = useCurrentUser();

  // Wrap a page so only these users can open it.
  // dean: only the դեկանատ (optionally with a permission). office: the դեկանատ or the Ուսումնական մաս
  // (the Ուսումնական մաս has no edit permissions there, so the page is view only). rector: only the Ուսումնական մաս.
  const dean = (page, permission) => <Guard allowed={isDeansOffice && (!permission || can(permission))}>{page}</Guard>;
  const office = (page, permission) => (
    <Guard allowed={isAcademicOffice || (isDeansOffice && (!permission || can(permission)))}>{page}</Guard>
  );
  const rector = (page) => <Guard allowed={isAcademicOffice}>{page}</Guard>;

  const home = isAcademicOffice ? (
    <AcademicOfficeHomePage />
  ) : isDeansOffice ? (
    <DeansOfficeHomePage />
  ) : isStudent ? (
    <StudentHomePage />
  ) : (
    <TeacherHomePage />
  );

  return (
    <Routes>
      <Route element={<LoginLayout />}>
        <Route path="/login" element={<SignInPage />} />
        <Route path="/activate" element={<ActivateAccountPage />} />
        <Route path="/activate/password" element={<CreatePasswordPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/forgot-password/sent" element={<ResetLinkSentPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<PortalLayout />}>
        <Route path="/" element={home} />
        <Route
          path="/sheets/:id"
          element={
            <Guard allowed={!isStudent && !isAcademicOffice}>
              <GradeSheetPage />
            </Guard>
          }
        />
        <Route
          path="/exams"
          element={
            <Guard allowed={!isAcademicOffice}>
              <ExamScheduleViewPage />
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
        <Route path="/institutes/:id" element={rector(<InstituteDetailsPage />)} />
        <Route path="/schedule" element={rector(<ExamScheduleEditorPage />)} />

        <Route path="/students" element={office(<StudentsPage />)} />
        <Route path="/students/:id/transcript" element={office(<TranscriptPage />)} />
        <Route path="/groups" element={office(<GroupsPage />)} />
        <Route path="/subjects" element={office(<SubjectsPage />)} />
        <Route path="/departments" element={office(<DepartmentsPage />)} />
        <Route path="/departments/:id" element={office(<DepartmentDetailsPage />)} />
        <Route path="/specialties" element={office(<SpecialtiesPage />)} />
        <Route path="/rooms" element={office(<RoomsPage />)} />
        <Route path="/users" element={office(<UsersPage />, "manageAccounts")} />

        <Route path="/workload" element={dean(<WorkloadPage />)} />
        <Route path="/sheets" element={dean(<GradeSheetsPage />)} />
        <Route path="/progress" element={dean(<ProgressPage />)} />

        <Route
          path="/department"
          element={
            <Guard allowed={Boolean(ledDepartment)}>
              <HeadOfDepartmentPage />
            </Guard>
          }
        />
        <Route
          path="/department-rooms"
          element={
            <Guard allowed={Boolean(ledDepartment)}>
              <DepartmentRoomsPage />
            </Guard>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
