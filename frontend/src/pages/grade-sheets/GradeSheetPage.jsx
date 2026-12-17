import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import ScrollableTable from "../../components/common/ScrollableTable.jsx";
import PageTitle from "../../components/common/PageTitle.jsx";
import Dialog from "../../components/common/Dialog.jsx";
import { GradeSheetStatusBadge } from "../../components/common/Badge.jsx";
import { checkPassword } from "../../server/login.js";
import { ArrowLeftIcon, PrintIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { updateItem } from "../../data/database.js";
import { findById, gradeSheetDetails } from "../../data/lookups.js";
import { ASSESSMENT_TYPES } from "../../data/constants.js";
import { MAX_POINTS, formatNumber, subjectResult } from "../../rules/grading.js";
import { semesterLabel } from "../../helpers/semesters.js";
import { formatDate, fullName } from "../../helpers/format.js";
import { gradeSheetActions } from "../../rules/gradeSheetSteps.js";

// Grade sheet (քննական տեղեկագիր / ведомость) of one group in one subject.

// Read through the user's ինստիտուտ, so a sheet of another ինստիտուտ is simply "not found".

export default function GradeSheetPage() {
  const { id } = useParams();
  const data = useVisibleData();
  const sheet = findById(data.sheets, id);
  if (!sheet) return <Navigate to="/" replace />;

  // `key` resets the editor when the sheet moves to another step.
  return <GradeSheetEditor key={`${sheet.id}-${sheet.status}`} details={gradeSheetDetails(data, sheet)} />;
}

function GradeSheetEditor({ details }) {
  const navigate = useNavigate();
  const data = useVisibleData();
  const auth = useCurrentUser();
  const { sheet, assignment, group, subject, department, students } = details;
  const access = gradeSheetActions(auth, details);

  const [rows, setRows] = useState(sheet.rows);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState(null); // { tone, text }
  const [signing, setSigning] = useState(false); // password dialog open

  if (!access.canView) return <Navigate to="/" replace />;

  const isExam = subject.type === "exam";
  const teacher = (userId) => (userId ? fullName(findById(data.users, userId)) : "—");

  const setCell = (studentId, field, value) => {
    setRows((r) => ({ ...r, [studentId]: { ...r[studentId], [field]: value } }));
    setDirty(true);
    setMessage(null);
  };

  const problems = findProblems(students, rows, isExam);
  const graded = students.filter((s) => subjectResult(subject, rows[s.id]).complete);
  const passed = graded.filter((s) => subjectResult(subject, rows[s.id]).passed);

  const save = () => {
    updateItem("sheets", sheet.id, { rows });
    setDirty(false);
    setMessage({ tone: "success", text: "Փոփոխությունները պահպանված են։" });
  };

  const moveTo = (status, requireComplete = true) => {
    if (requireComplete && problems.length) {
      return setMessage({ tone: "danger", text: problems[0] });
    }
    updateItem("sheets", sheet.id, { rows, status });
  };

  // Main button: signing steps ask for the password first.
  const nextStep = () => {
    if (!access.nextStep.sign) return moveTo(access.nextStep.status);
    if (problems.length) return setMessage({ tone: "danger", text: problems[0] });
    setSigning(true);
  };

  const sign = () => {
    const signature = { userId: auth.user.id, name: fullName(auth.user), at: new Date().toISOString() };
    updateItem("sheets", sheet.id, { rows, status: "approved", signature });
  };

  const unsign = () => {
    if (confirm("Չեղարկե՞լ ստորագրությունը։ Տեղեկագիրը կվերադառնա «Դեկանատում» վիճակին և կարող եք ուղղել այն։")) {
      updateItem("sheets", sheet.id, { status: "dean_review", signature: null });
    }
  };

  return (
    <>
      <div className="no-print">
        <button type="button" className="link-btn back-btn" onClick={() => navigate(-1)}>
          <ArrowLeftIcon size={16} /> Հետ
        </button>
        <PageTitle
          title={`Տեղեկագիր · ${group.code}`}
          subtitle={subject.name}
          actions={
            <button type="button" className="btn btn--ghost" onClick={() => window.print()}>
              <PrintIcon /> Տպել / PDF
            </button>
          }
        />
      </div>

      {/* Only visible on paper */}
      <div className="print-only print-title">
        <p>ՀԱՅԱՍՏԱՆԻ ԱԶԳԱՅԻՆ ՊՈԼԻՏԵԽՆԻԿԱԿԱՆ ՀԱՄԱԼՍԱՐԱՆ</p>
        <h1>ՔՆՆԱԿԱՆ ՏԵՂԵԿԱԳԻՐ</h1>
      </div>

      <section className="card sheet-info">
        <Info label="Խումբ" value={group.code} />
        <Info label="Առարկա" value={subject.name} />
        <Info label="Տեսակ" value={`${ASSESSMENT_TYPES[subject.type]} · ${subject.credits} կրեդիտ`} />
        <Info label="Կիսամյակ" value={semesterLabel(assignment.semester)} />
        <Info label="Ամբիոն" value={department.name} />
        <Info label="Դասախոսություն" value={teacher(assignment.lecturerId)} />
        <Info label="Լաբ. / գործնական" value={teacher(assignment.labTeacherId)} />
        <Info label="Պատասխանատու" value={details.responsibleTeachersText} />
        <div className="no-print">
          <span className="info__label">Կարգավիճակ</span>
          <GradeSheetStatusBadge status={sheet.status} />
        </div>
      </section>

      <section className="card card--flush">
        <ScrollableTable>
          <table className="table sheet-table">
            <thead>
              <tr>
                <th className="num">Հ/Հ</th>
                <th>Ազգանուն Անուն Հայրանուն</th>
                {isExam ? (
                  <>
                    <th className="num">Մ1 (0–{MAX_POINTS.m1})</th>
                    <th className="num">Մ2 (0–{MAX_POINTS.m2})</th>
                    <th className="num">Եզրափ. (0–{MAX_POINTS.final})</th>
                    <th className="num">Ընդհանուր</th>
                    <th className="num">Գնահատական</th>
                    <th className="num">Թվանիշ</th>
                  </>
                ) : (
                  <th>Արդյունք</th>
                )}
              </tr>
            </thead>
            <tbody>
              {students.map((student, i) => {
                const row = rows[student.id] ?? {};
                const result = subjectResult(subject, row);
                return (
                  <tr key={student.id} className={result.complete && !result.passed ? "is-failed" : undefined}>
                    <td className="num">{i + 1}</td>
                    <td className="nowrap">{fullName(student)}</td>
                    {isExam ? (
                      <>
                        {["m1", "m2", "final"].map((field) => (
                          <td key={field} className="num">
                            <ScoreInput
                              value={row[field]}
                              max={MAX_POINTS[field]}
                              disabled={!access.canEdit}
                              onChange={(v) => setCell(student.id, field, v)}
                            />
                          </td>
                        ))}
                        <td className="num strong">{result.total ?? "—"}</td>
                        <td className="num">{result.letter ?? "—"}</td>
                        <td className="num">{result.complete ? formatNumber(result.points) : "—"}</td>
                      </>
                    ) : (
                      <td>
                        <select
                          className="input input--sm"
                          value={row.passed === undefined ? "" : String(row.passed)}
                          disabled={!access.canEdit}
                          onChange={(e) =>
                            setCell(student.id, "passed", e.target.value === "" ? undefined : e.target.value === "true")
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
        <p className="sheet-summary">
          Գնահատված՝ {graded.length}/{students.length} · Անցել՝ {passed.length} · Չի անցել՝{" "}
          {graded.length - passed.length}
        </p>
      </section>

      {sheet.signature && <SignatureStamp signature={sheet.signature} />}

      {/* Signature lines, only on paper */}
      <div className="print-only signatures">
        <p>Քննող՝ ____________________ {details.responsibleTeachersText}</p>
        <p>Ամբիոնի վարիչ՝ ____________________</p>
      </div>

      {message && <p className={`notice notice--${message.tone} no-print`}>{message.text}</p>}

      <div className="sheet-actions no-print">
        {access.canUnsign && (
          <button type="button" className="btn btn--ghost" onClick={unsign}>
            Չեղարկել ստորագրությունը
          </button>
        )}
        {access.canEdit && (
          <button type="button" className="btn btn--ghost" onClick={save} disabled={!dirty}>
            Պահպանել
          </button>
        )}
        {access.canReturn && (
          <button type="button" className="btn btn--ghost" onClick={() => moveTo("draft", false)}>
            Վերադարձնել դասախոսին
          </button>
        )}
        {access.nextStep && (
          <button type="button" className="btn btn--primary" onClick={nextStep}>
            {access.nextStep.label}
          </button>
        )}
      </div>

      {signing && <SignDialog userId={auth.user.id} onSigned={sign} onClose={() => setSigning(false)} />}
    </>
  );
}

/** The դեկանատ's electronic signature, shown on screen and on paper. */
function SignatureStamp({ signature }) {
  const at = new Date(signature.at);
  return (
    <div className="signature-stamp">
      <p className="signature-stamp__title">Էլեկտրոնային ստորագրություն · ՀԱՊՀ Դեկանատ</p>
      <p>
        Ստորագրեց՝ <strong>{signature.name}</strong>
      </p>
      <p>
        {formatDate(signature.at.slice(0, 10))},{" "}
        {at.toLocaleTimeString("hy-AM", { hour: "2-digit", minute: "2-digit" })}
      </p>
    </div>
  );
}

/** Asks for the password before the դեկանատ signature is put on the sheet. */
function SignDialog({ userId, onSigned, onClose }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    try {
      await checkPassword({ userId, password });
      onSigned();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Dialog
      title="Ստորագրել տեղեկագիրը"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Չեղարկել
          </button>
          <button type="submit" form="sign-form" className="btn btn--primary">
            Ստորագրել և հաստատել
          </button>
        </>
      }
    >
      <form id="sign-form" className="form-field" onSubmit={submit}>
        <p className="muted">
          Տեղեկագիրը կստորագրվի դեկանատի էլեկտրոնային ստորագրությամբ։ Հաստատելու համար մուտքագրեք ձեր գաղտնաբառը։
        </p>
        <input
          className="input"
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-label="Գաղտնաբառ"
          placeholder="Գաղտնաբառ"
        />
        {error && <p className="form-error">{error}</p>}
      </form>
    </Dialog>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <span className="info__label">{label}</span>
      <span className="info__value">{value}</span>
    </div>
  );
}

/** Number box that stores null when empty. */
function ScoreInput({ value, max, disabled, onChange }) {
  const invalid = typeof value === "number" && (value < 0 || value > max || !Number.isInteger(value));
  return (
    <input
      type="number"
      min="0"
      max={max}
      className={`grade-input ${invalid ? "is-invalid" : ""}`}
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
    />
  );
}

/** List of reasons the sheet can't be sent yet (empty = OK). */
function findProblems(students, rows, isExam) {
  const problems = [];
  for (const s of students) {
    const row = rows[s.id] ?? {};
    if (isExam) {
      for (const field of ["m1", "m2", "final"]) {
        const v = row[field];
        if (typeof v !== "number") problems.push(`${fullName(s)}՝ բոլոր գնահատականները լրացված չեն։`);
        else if (v < 0 || v > MAX_POINTS[field] || !Number.isInteger(v))
          problems.push(`${fullName(s)}՝ սխալ գնահատական (0–${MAX_POINTS[field]})։`);
      }
    } else if (typeof row.passed !== "boolean") {
      problems.push(`${fullName(s)}՝ արդյունքը նշված չէ։`);
    }
  }
  return problems;
}
