// Ակադեմիական տեղեկանք — one student's approved grades, laid out as an A4 page.
// "Ներբեռնել PDF" opens the browser's print dialog → choose "Save as PDF".
//
// Used twice:
//   /students/:id/transcript  → the դեկանատ opens a student of its ինստիտուտ, the Ուսումնական մաս any student
//   /my-progress              → a student sees their own (studentId is given by App.jsx)

import { Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeftIcon, DownloadIcon } from "../../components/common/Icons.jsx";
import { useVisibleData } from "../../CurrentUser.jsx";
import { findById, specialtyOfGroup, studentTranscript } from "../../data/lookups.js";
import { semesterLabel } from "../../helpers/semesters.js";
import { formatNumber, fullName } from "../../helpers/format.js";

export default function TranscriptPage({ studentId }) {
  const params = useParams();
  const navigate = useNavigate();
  const data = useVisibleData();
  const isOwnTranscript = Boolean(studentId);
  const student = findById(data.students, studentId ?? params.id);
  if (!student) return <Navigate to="/" replace />;

  const group = findById(data.groups, student.groupId);
  const specialty = specialtyOfGroup(data, group);
  const semesters = studentTranscript(data, student.id);

  return (
    <>
      <div className="transcript-toolbar no-print">
        {isOwnTranscript ? (
          <h1 className="page-header__title">Առաջադիմություն</h1>
        ) : (
          <button type="button" className="link-btn back-btn" onClick={() => navigate(-1)}>
            <ArrowLeftIcon size={16} /> Հետ
          </button>
        )}
        <button type="button" className="btn btn--primary" onClick={() => window.print()}>
          <DownloadIcon /> Ներբեռնել PDF
        </button>
      </div>

      <article className="paper">
        <header className="paper__header">
          <p>ՀԱՅԱՍՏԱՆԻ ԱԶԳԱՅԻՆ ՊՈԼԻՏԵԽՆԻԿԱԿԱՆ ՀԱՄԱԼՍԱՐԱՆ</p>
          <h1>ԱԿԱԴԵՄԻԱԿԱՆ ՏԵՂԵԿԱՆՔ</h1>
        </header>

        <table className="paper-table paper-table--info">
          <tbody>
            <tr>
              <th>Ազգանուն Անուն Հայրանուն</th>
              <td className="strong">{fullName(student)}</td>
            </tr>
            <tr>
              <th>Մասնագիտություն</th>
              <td>{specialty?.name}</td>
            </tr>
            <tr>
              <th>Որակավորում</th>
              <td>{specialty?.qualification}</td>
            </tr>
            <tr>
              <th>Խումբ · Ուսուցման ձև</th>
              <td>{group?.code} · Առկա</td>
            </tr>
          </tbody>
        </table>

        {semesters.length === 0 && <p className="empty">Հաստատված գնահատականներ դեռ չկան։</p>}

        {semesters.map(({ semester, results, summary, cumulative }) => (
          <section key={semester} className="paper__semester">
            <h2>{semesterLabel(semester)}</h2>
            <table className="paper-table">
              <thead>
                <tr>
                  <th>Դասընթացի անվանում</th>
                  <th className="num">Կրեդիտ</th>
                  <th className="num">Գնահատական</th>
                  <th className="num">Թվանիշ</th>
                </tr>
              </thead>
              <tbody>
                {results.map(({ subject, result }) => (
                  <tr key={subject.id}>
                    <td>{subject.name}</td>
                    <td className="num">{subject.credits}</td>
                    <td className="num">{result.assessment === "passFail" ? result.label : (result.total ?? "—")}</td>
                    <td className="num">
                      {result.assessment === "exam" && result.isComplete
                        ? `${formatNumber(result.points)} (${result.letter})`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <SummaryRow title="Կիսամյակային արդյունքներ" summary={summary} />
            <SummaryRow title="Կուտակային արդյունքներ" summary={cumulative} />
            <p className="paper__category">
              Կիսամյակային առաջադիմություն՝ <strong>{summary.progressCategory}</strong>
            </p>
          </section>
        ))}
      </article>
    </>
  );
}

/** The credits, scores and ՄՈԳ of one semester, or of all semesters so far (cumulative). */
function SummaryRow({ title, summary }) {
  return (
    <table className="paper-table paper-table--summary">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th>Ընդհանուր կրեդիտներ</th>
          <th>Որակական կրեդիտներ</th>
          <th>Կշռված միավորների գումար</th>
          <th>Միջին միավոր</th>
          <th>ՄՈԳ</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>{summary.totalCredits}</td>
          <td>{summary.qualityCredits}</td>
          <td>{formatNumber(summary.weightedScore)}</td>
          <td>{formatNumber(summary.averageScore)}</td>
          <td className="strong">{formatNumber(summary.gpa)}</td>
        </tr>
      </tbody>
    </table>
  );
}
