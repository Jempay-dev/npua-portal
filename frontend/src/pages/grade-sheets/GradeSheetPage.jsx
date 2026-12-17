// One grade sheet (քննական տեղեկագիր / ведомость): one group's grades in one subject.
// Who may see, fill in, send, sign it at each step is decided in rules/gradeSheetSteps.js.
// The sheet is read through the user's ինստիտուտ, so a sheet of another ինստիտուտ is simply "not found".

import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import ScrollableTable from "../../components/common/ScrollableTable.jsx";
import PageTitle from "../../components/common/PageTitle.jsx";
import Dialog from "../../components/common/Dialog.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { PrintIcon } from "../../components/common/Icons.jsx";
import BackButton from "../../components/common/BackButton.jsx";
import { checkPassword } from "../../server/login.js";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { updateItem } from "../../data/database.js";
import { findById, gradeSheetDetails } from "../../data/lookups.js";
import { ASSESSMENT_TYPES } from "../../data/constants.js";
import { MAX_POINTS, subjectResult } from "../../rules/grading.js";
import { gradeSheetActions } from "../../rules/gradeSheetSteps.js";
import { semesterLabel } from "../../helpers/semesters.js";
import { formatDate, formatNumber, fullName } from "../../helpers/format.js";

const EXAM_GRADE_FIELDS = ["midterm1", "midterm2", "finalExam"];

export default function GradeSheetPage() {
  const { id } = useParams();
  const data = useVisibleData();
  const gradeSheet = findById(data.gradeSheets, id);
  if (!gradeSheet) return <Navigate to="/" replace />;

  // `key` starts the editor fresh when the sheet moves to another step.
  return (
    <GradeSheetEditor key={`${gradeSheet.id}-${gradeSheet.status}`} details={gradeSheetDetails(data, gradeSheet)} />
  );
}

function GradeSheetEditor({ details }) {
  const data = useVisibleData();
  const currentUser = useCurrentUser();
  const { gradeSheet, teachingAssignment, group, subject, department, students } = details;
  const allowed = gradeSheetActions(currentUser, details);

  const [grades, setGrades] = useState(gradeSheet.gradesByStudent);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [message, setMessage] = useState(null); // { tone, text }
  const [isSigning, setIsSigning] = useState(false); // the password dialog is open

  // Closing or reloading the tab with unsaved grades makes the browser ask first.
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const askBeforeLeaving = (event) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeLeaving);
    return () => window.removeEventListener("beforeunload", askBeforeLeaving);
  }, [hasUnsavedChanges]);

  if (!allowed.canView) return <Navigate to="/" replace />;

  const isExam = subject.assessment === "exam";
  const teacherName = (userId) => (userId ? fullName(findById(data.users, userId)) : "—");

  const setGrade = (studentId, field, value) => {
    setGrades((current) => ({ ...current, [studentId]: { ...current[studentId], [field]: value } }));
    setHasUnsavedChanges(true);
    setMessage(null);
  };

  const problems = gradeSheetProblems(students, grades, isExam);
  const gradedStudents = students.filter((student) => subjectResult(subject, grades[student.id]).isComplete);
  const passedStudents = gradedStudents.filter((student) => subjectResult(subject, grades[student.id]).hasPassed);

  const save = () => {
    updateItem("gradeSheets", gradeSheet.id, { gradesByStudent: grades });
    setHasUnsavedChanges(false);
    setMessage({ tone: "success", text: "Փոփոխությունները պահպանված են։" });
  };

  const moveToStep = (status, needsAllGrades = true) => {
    if (needsAllGrades && problems.length) {
      return setMessage({ tone: "danger", text: problems[0] });
    }
    updateItem("gradeSheets", gradeSheet.id, { gradesByStudent: grades, status });
  };

  // The main button: the signing step asks for the password first.
  const goToNextStep = () => {
    if (!allowed.nextStep.needsSignature) return moveToStep(allowed.nextStep.status);
    if (problems.length) return setMessage({ tone: "danger", text: problems[0] });
    setIsSigning(true);
  };

  const signSheet = () => {
    const signature = {
      userId: currentUser.user.id,
      name: fullName(currentUser.user),
      signedAt: new Date().toISOString(),
    };
    updateItem("gradeSheets", gradeSheet.id, { gradesByStudent: grades, status: "approved", signature });
  };

  const removeSignature = () => {
    if (confirm("Չեղարկե՞լ ստորագրությունը։ Տեղեկագիրը կվերադառնա «Դեկանատում» վիճակին և կարող եք ուղղել այն։")) {
      updateItem("gradeSheets", gradeSheet.id, { status: "deansOfficeReview", signature: null });
    }
  };

  return (
    <>
      <div className="no-print">
        <BackButton
          askFirst={hasUnsavedChanges ? "Կան չպահպանված փոփոխություններ։ Դուրս գա՞լ առանց պահպանելու։" : null}
        />
        <PageTitle
          title={`Տեղեկագիր · ${group.code}`}
          subtitle={subject.name}
          buttons={
            <button type="button" className="button button--plain" onClick={() => window.print()}>
              <PrintIcon /> Տպել / PDF
            </button>
          }
        />
      </div>

      {/* Only visible on paper */}
      <div className="print-only grade-sheet__print-title">
        <p>ՀԱՅԱՍՏԱՆԻ ԱԶԳԱՅԻՆ ՊՈԼԻՏԵԽՆԻԿԱԿԱՆ ՀԱՄԱԼՍԱՐԱՆ</p>
        <h1>ՔՆՆԱԿԱՆ ՏԵՂԵԿԱԳԻՐ</h1>
      </div>

      <section className="card grade-sheet__info">
        <InfoItem label="Խումբ" value={group.code} />
        <InfoItem label="Առարկա" value={subject.name} />
        <InfoItem label="Տեսակ" value={`${ASSESSMENT_TYPES[subject.assessment]} · ${subject.credits} կրեդիտ`} />
        <InfoItem label="Կիսամյակ" value={semesterLabel(teachingAssignment.semester)} />
        <InfoItem label="Ամբիոն" value={department.name} />
        <InfoItem label="Դասախոսություն" value={teacherName(teachingAssignment.lecturerId)} />
        <InfoItem label="Լաբ. / գործնական" value={teacherName(teachingAssignment.labTeacherId)} />
        <InfoItem label="Պատասխանատու" value={details.responsibleTeachersText} />
        <div className="no-print">
          <span className="grade-sheet__label">Կարգավիճակ</span>
          <GradeSheetStatusBadge status={gradeSheet.status} />
        </div>
      </section>

      <section className="card card--no-padding">
        <ScrollableTable>
          <table className="table grade-sheet__table">
            <thead>
              <tr>
                <th className="number">Հ/Հ</th>
                <th>Ազգանուն Անուն Հայրանուն</th>
                {isExam ? (
                  <>
                    <th className="number">Մ1 (0–{MAX_POINTS.midterm1})</th>
                    <th className="number">Մ2 (0–{MAX_POINTS.midterm2})</th>
                    <th className="number">Եզրափ. (0–{MAX_POINTS.finalExam})</th>
                    <th className="number">Ընդհանուր</th>
                    <th className="number">Գնահատական</th>
                    <th className="number">Թվանիշ</th>
                  </>
                ) : (
                  <th>Արդյունք</th>
                )}
              </tr>
            </thead>
            <tbody>
              {students.map((student, index) => {
                const studentGrades = grades[student.id] ?? {};
                const result = subjectResult(subject, studentGrades);
                return (
                  <tr key={student.id} className={result.isComplete && !result.hasPassed ? "is-failed" : undefined}>
                    <td className="number">{index + 1}</td>
                    <td className="one-line">{fullName(student)}</td>
                    {isExam ? (
                      <>
                        {EXAM_GRADE_FIELDS.map((field) => (
                          <td key={field} className="number">
                            <ScoreInput
                              value={studentGrades[field]}
                              max={MAX_POINTS[field]}
                              disabled={!allowed.canEdit}
                              onChange={(value) => setGrade(student.id, field, value)}
                            />
                          </td>
                        ))}
                        <td className="number bold">{result.total ?? "—"}</td>
                        <td className="number">{result.letter ?? "—"}</td>
                        <td className="number">{result.isComplete ? formatNumber(result.points) : "—"}</td>
                      </>
                    ) : (
                      <td>
                        <select
                          className="input input--small"
                          value={studentGrades.hasPassed === undefined ? "" : String(studentGrades.hasPassed)}
                          disabled={!allowed.canEdit}
                          onChange={(event) =>
                            setGrade(
                              student.id,
                              "hasPassed",
                              event.target.value === "" ? undefined : event.target.value === "true",
                            )
                          }
                          aria-label={`${fullName(student)} արդյունք`}
                        >
                          <option value="">—</option>
                          <option value="true">Ստուգված (S)</option>
                          <option value="false">Չստուգված (U)</option>
                        </select>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollableTable>
        <p className="grade-sheet__summary">
          Գնահատված՝ {gradedStudents.length}/{students.length} · Անցել՝ {passedStudents.length} · Չի անցել՝{" "}
          {gradedStudents.length - passedStudents.length}
        </p>
      </section>

      {gradeSheet.signature && <SignatureStamp signature={gradeSheet.signature} />}

      {/* Signature lines, only on paper */}
      <div className="print-only grade-sheet__signature-lines">
        <p>Քննող՝ ____________________ {details.responsibleTeachersText}</p>
        <p>Ամբիոնի վարիչ՝ ____________________</p>
      </div>

      {message && <p className={`message message--${message.tone} no-print`}>{message.text}</p>}

      <div className="grade-sheet__buttons no-print">
        {allowed.canRemoveSignature && (
          <button type="button" className="button button--plain" onClick={removeSignature}>
            Չեղարկել ստորագրությունը
          </button>
        )}
        {allowed.canEdit && (
          <button type="button" className="button button--plain" onClick={save} disabled={!hasUnsavedChanges}>
            Պահպանել
          </button>
        )}
        {allowed.canSendBack && (
          <button type="button" className="button button--plain" onClick={() => moveToStep("draft", false)}>
            Վերադարձնել դասախոսին
          </button>
        )}
        {allowed.nextStep && (
          <button type="button" className="button button--main" onClick={goToNextStep}>
            {allowed.nextStep.label}
          </button>
        )}
      </div>

      {isSigning && (
        <SignDialog userId={currentUser.user.id} onSigned={signSheet} onClose={() => setIsSigning(false)} />
      )}
    </>
  );
}

/** The դեկանատ's electronic signature, shown on screen and on paper. */
function SignatureStamp({ signature }) {
  const signedAt = new Date(signature.signedAt);
  return (
    <div className="grade-sheet__signature">
      <p className="grade-sheet__signature-title">Էլեկտրոնային ստորագրություն · ՀԱՊՀ Դեկանատ</p>
      <p>
        Ստորագրեց՝ <strong>{signature.name}</strong>
      </p>
      <p>
        {formatDate(signature.signedAt.slice(0, 10))},{" "}
        {signedAt.toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" })}
      </p>
    </div>
  );
}

/** Asks for the password before the դեկանատ signature is put on the sheet. */
function SignDialog({ userId, onSigned, onClose }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const sign = async (event) => {
    event.preventDefault();
    try {
      await checkPassword({ userId, password });
      onSigned();
    } catch (failure) {
      setError(failure.message);
    }
  };

  return (
    <Dialog
      title="Ստորագրել տեղեկագիրը"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button--plain" onClick={onClose}>
            Չեղարկել
          </button>
          <button type="submit" form="sign-form" className="button button--main">
            Ստորագրել և հաստատել
          </button>
        </>
      }
    >
      <form id="sign-form" className="form-field" onSubmit={sign}>
        <p className="secondary-text">
          Տեղեկագիրը կստորագրվի դեկանատի էլեկտրոնային ստորագրությամբ։ Հաստատելու համար մուտքագրեք ձեր գաղտնաբառը։
        </p>
        <input
          className="input"
          type="password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-label="Գաղտնաբառ"
          placeholder="Գաղտնաբառ"
        />
        {error && <p className="form-error">{error}</p>}
      </form>
    </Dialog>
  );
}

/** One line of the information box at the top of the sheet. */
function InfoItem({ label, value }) {
  return (
    <div>
      <span className="grade-sheet__label">{label}</span>
      <span className="grade-sheet__value">{value}</span>
    </div>
  );
}

/** A number box for one grade; an empty box is stored as null. */
function ScoreInput({ value, max, disabled, onChange }) {
  const isWrong = typeof value === "number" && (value < 0 || value > max || !Number.isInteger(value));
  return (
    <input
      type="number"
      min="0"
      max={max}
      className={`grade-sheet__score ${isWrong ? "is-invalid" : ""}`}
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
    />
  );
}

/** Why the sheet can't be sent yet, one reason per problem (an empty list = it can be sent). */
function gradeSheetProblems(students, grades, isExam) {
  const problems = [];
  for (const student of students) {
    const studentGrades = grades[student.id] ?? {};
    if (isExam) {
      for (const field of EXAM_GRADE_FIELDS) {
        const grade = studentGrades[field];
        if (typeof grade !== "number") {
          problems.push(`${fullName(student)}՝ բոլոր գնահատականները լրացված չեն։`);
        } else if (grade < 0 || grade > MAX_POINTS[field] || !Number.isInteger(grade)) {
          problems.push(`${fullName(student)}՝ սխալ գնահատական (0–${MAX_POINTS[field]})։`);
        }
      }
    } else if (typeof studentGrades.hasPassed !== "boolean") {
      problems.push(`${fullName(student)}՝ արդյունքը նշված չէ։`);
    }
  }
  return problems;
}
