// Who may see, change or move a grade sheet (տեղեկագիր), step by step:
//
//   draft              → a responsible teacher (or the վարիչ) fills in grades
//   headReview         → the ամբիոնի վարիչ checks it, can fix it, sends it on or back
//   deansOfficeReview  → the դեկանատ checks it, can fix it, signs and approves it
//   approved           → signed, read-only, counted in առաջադիմություն.
//                        The դեկանատ can remove the signature to fix a mistake.
//
// `currentUser` comes from useCurrentUser(); the sheet details from gradeSheetDetails() in data/lookups.js.

export function gradeSheetActions(currentUser, { gradeSheet, teachingAssignment, subject, responsibleTeacherIds }) {
  const { user, hasPermission, ledDepartment } = currentUser;
  const isDeansOffice = user.type === "deansOffice";
  const isHead = ledDepartment?.id === subject.departmentId;
  const isResponsible = responsibleTeacherIds.includes(user.id);
  const teachesThisSubject =
    isResponsible || [teachingAssignment.lecturerId, teachingAssignment.labTeacherId].includes(user.id);
  const deansOfficeCanApprove = isDeansOffice && hasPermission("approveGradeSheet");
  const status = gradeSheet.status;

  const canEdit =
    (status === "draft" && (isResponsible || isHead) && hasPermission("enterGrades")) ||
    (status === "headReview" && isHead && hasPermission("enterGrades")) ||
    (status === "deansOfficeReview" && deansOfficeCanApprove);

  // The main "next step" button. `needsSignature: true` means the password is asked first.
  let nextStep = null;
  if (status === "draft" && (isResponsible || isHead) && hasPermission("sendGradeSheet")) {
    nextStep = isHead
      ? { label: "Ուղարկել դեկանատ", status: "deansOfficeReview" }
      : { label: "Ուղարկել ամբիոնի վարիչին", status: "headReview" };
  } else if (status === "headReview" && isHead) {
    nextStep = { label: "Հաստատել և ուղարկել դեկանատ", status: "deansOfficeReview" };
  } else if (status === "deansOfficeReview" && deansOfficeCanApprove) {
    nextStep = { label: "Ստորագրել և հաստատել", status: "approved", needsSignature: true };
  }

  return {
    canView: isDeansOffice || isHead || teachesThisSubject,
    canEdit,
    nextStep,
    canSendBack: status === "headReview" && isHead, // back to the teacher
    canRemoveSignature: status === "approved" && deansOfficeCanApprove,
  };
}
