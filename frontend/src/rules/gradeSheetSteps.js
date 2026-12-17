// Who can see / edit / move a grade sheet (տեղեկագիր), step by step:
//
//   draft        → a responsible teacher (or the վարիչ) fills in grades
//   head_review  → the ամբիոնի վարիչ checks it, can fix it, sends it on or back
//   dean_review  → the դեկանատ checks it, can fix it, signs and approves it
//   approved     → signed, read-only, counted in առաջադիմություն.
//                  The դեկանատ can remove the signature to fix a mistake.
//
// `details` comes from gradeSheetDetails() in data/queries.js.

export function gradeSheetActions(auth, { sheet, assignment, subject, responsibleIds }) {
  const { user, can, ledDepartment } = auth;
  const isDeansOffice = user.type === "dean";
  const isHead = ledDepartment?.id === subject.departmentId;
  const isResponsible = responsibleIds.includes(user.id);
  const teachesIt = isResponsible || [assignment.lecturerId, assignment.labTeacherId].includes(user.id);
  const deanCanApprove = isDeansOffice && can("approveSheet");
  const status = sheet.status;

  const canEdit =
    (status === "draft" && (isResponsible || isHead) && can("enterGrades")) ||
    (status === "head_review" && isHead && can("enterGrades")) ||
    (status === "dean_review" && deanCanApprove);

  // The main "next step" button. `sign: true` means a password check comes first.
  let nextStep = null;
  if (status === "draft" && (isResponsible || isHead) && can("submitSheet")) {
    nextStep = isHead
      ? { label: "Ուղարկել դեկանատ", status: "dean_review" }
      : { label: "Ուղարկել ամբիոնի վարիչին", status: "head_review" };
  } else if (status === "head_review" && isHead) {
    nextStep = { label: "Հաստատել և ուղարկել դեկանատ", status: "dean_review" };
  } else if (status === "dean_review" && deanCanApprove) {
    nextStep = { label: "Ստորագրել և հաստատել", status: "approved", sign: true };
  }

  return {
    canView: isDeansOffice || isHead || teachesIt,
    canEdit,
    nextStep,
    canReturn: status === "head_review" && isHead, // send back to the teacher
    canUnsign: status === "approved" && deanCanApprove,
  };
}
