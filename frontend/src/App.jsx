// Every page address of the site and who may open it.
// Login pages use the login layout; all other pages use the portal layout (top bar + sidebar).
// Someone who opens an address they may not use is sent to their home page.

import { Navigate, Route, Routes } from "react-router-dom";
import { useCurrentUser } from "./CurrentUser.jsx";

import LoginLayout from "./components/login/LoginLayout.jsx";
import PortalLayout from "./components/layout/PortalLayout.jsx";

import SignInPage from "./pages/login/SignInPage.jsx";
import ActivateAccountPage from "./pages/login/ActivateAccountPage.jsx";
import CreatePasswordPage from "./pages/login/CreatePasswordPage.jsx";
import ForgotPasswordPage from "./pages/login/ForgotPasswordPage.jsx";
import ResetLinkSentPage from "./pages/login/ResetLinkSentPage.jsx";
import ResetPasswordPage from "./pages/login/ResetPasswordPage.jsx";

import AcademicOfficeHomePage from "./pages/home/AcademicOfficeHomePage.jsx";
import DeansOfficeHomePage from "./pages/home/DeansOfficeHomePage.jsx";
import TeacherHomePage from "./pages/home/TeacherHomePage.jsx";
import StudentHomePage from "./pages/home/StudentHomePage.jsx";

import InstitutesPage from "./pages/institutes/InstitutesPage.jsx";
import InstituteDetailsPage from "./pages/institutes/InstituteDetailsPage.jsx";
import DepartmentsPage from "./pages/departments/DepartmentsPage.jsx";
import DepartmentDetailsPage from "./pages/departments/DepartmentDetailsPage.jsx";
import HeadOfDepartmentPage from "./pages/departments/HeadOfDepartmentPage.jsx";
import SpecialtiesPage from "./pages/specialties/SpecialtiesPage.jsx";
import StudentsPage from "./pages/students/StudentsPage.jsx";
import GroupsPage from "./pages/groups/GroupsPage.jsx";
import SubjectsPage from "./pages/subjects/SubjectsPage.jsx";
import RoomsPage from "./pages/rooms/RoomsPage.jsx";
import DepartmentRoomsPage from "./pages/rooms/DepartmentRoomsPage.jsx";
import UsersPage from "./pages/users/UsersPage.jsx";
import WorkloadPage from "./pages/workload/WorkloadPage.jsx";
import GradeSheetsPage from "./pages/grade-sheets/GradeSheetsPage.jsx";
import GradeSheetPage from "./pages/grade-sheets/GradeSheetPage.jsx";
import ProgressPage from "./pages/progress/ProgressPage.jsx";
import TranscriptPage from "./pages/progress/TranscriptPage.jsx";
import ExamScheduleEditorPage from "./pages/exam-schedule/ExamScheduleEditorPage.jsx";
import ExamScheduleViewPage from "./pages/exam-schedule/ExamScheduleViewPage.jsx";

export default function App() {
  const { isAcademicOffice, isDeansOffice, isStudent, student, ledDepartment, hasPermission } = useCurrentUser();

  // The Ուսումնական մաս opens the դեկանատ's pages too, but only to look (it has no edit permissions there).
  const isOffice = isAcademicOffice || isDeansOffice;
  const isHeadOfDepartment = Boolean(ledDepartment);
  const onlyIf = (allowed, page) => (allowed ? page : <Navigate to="/" replace />);

  const homePage = isAcademicOffice ? (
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
        <Route path="/" element={homePage} />

        {/* Ուսումնական մաս only */}
        <Route path="/institutes" element={onlyIf(isAcademicOffice, <InstitutesPage />)} />
        <Route path="/institutes/:id" element={onlyIf(isAcademicOffice, <InstituteDetailsPage />)} />
        <Route path="/schedule" element={onlyIf(isAcademicOffice, <ExamScheduleEditorPage />)} />

        {/* Դեկանատ, and the Ուսումնական մաս to look */}
        <Route path="/departments" element={onlyIf(isOffice, <DepartmentsPage />)} />
        <Route path="/departments/:id" element={onlyIf(isOffice, <DepartmentDetailsPage />)} />
        <Route path="/specialties" element={onlyIf(isOffice, <SpecialtiesPage />)} />
        <Route path="/students" element={onlyIf(isOffice, <StudentsPage />)} />
        <Route path="/students/:id/transcript" element={onlyIf(isOffice, <TranscriptPage />)} />
        <Route path="/groups" element={onlyIf(isOffice, <GroupsPage />)} />
        <Route path="/subjects" element={onlyIf(isOffice, <SubjectsPage />)} />
        <Route path="/rooms" element={onlyIf(isOffice, <RoomsPage />)} />
        <Route
          path="/users"
          element={onlyIf(isAcademicOffice || (isDeansOffice && hasPermission("manageAccounts")), <UsersPage />)}
        />

        {/* Դեկանատ only */}
        <Route path="/workload" element={onlyIf(isDeansOffice, <WorkloadPage />)} />
        <Route path="/sheets" element={onlyIf(isDeansOffice, <GradeSheetsPage />)} />
        <Route path="/progress" element={onlyIf(isDeansOffice, <ProgressPage />)} />

        {/* Ամբիոնի վարիչ only */}
        <Route path="/department" element={onlyIf(isHeadOfDepartment, <HeadOfDepartmentPage />)} />
        <Route path="/department-rooms" element={onlyIf(isHeadOfDepartment, <DepartmentRoomsPage />)} />

        {/* Pages for several kinds of users */}
        <Route path="/sheets/:id" element={onlyIf(!isStudent && !isAcademicOffice, <GradeSheetPage />)} />
        <Route path="/exams" element={onlyIf(!isAcademicOffice, <ExamScheduleViewPage />)} />
        <Route path="/my-progress" element={onlyIf(isStudent, <TranscriptPage studentId={student?.id} />)} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
