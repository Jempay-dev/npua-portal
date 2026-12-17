// Ակադեմիական տեղեկանք — one student's approved grades, laid out as an A4 page.
// "Ներբեռնել PDF" opens the browser's print dialog → choose "Save as PDF".
//
// Used twice:
//   /students/:id/transcript  → the դեկանատ opens a student of its ինստիտուտ, the Ուսումնական մաս any student
//   /my-progress              → a student sees their own (studentId is given by App.jsx)

import { Navigate, useParams } from "react-router-dom";
import { DownloadIcon } from "../../components/common/Icons.jsx";
import BackButton from "../../components/common/BackButton.jsx";
import { useVisibleData } from "../../CurrentUser.jsx";
import { findById, specialtyOfGroup, studentTranscript } from "../../data/lookups.js";
import { semesterLabel } from "../../helpers/semesters.js";
import { formatNumber, fullName } from "../../helpers/format.js";

export default function TranscriptPage({ studentId }) {
  const params = useParams();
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
        {isOwnTranscript ? <h1 className="page-title__heading">Առաջադիմություն</h1> : <BackButton />}
        <button type="button" className="button button--main" onClick={() => window.print()}>
          <DownloadIcon /> Ներբեռնել PDF
        </button>
      </div>

      <article className="transcript">
        <header className="transcript__header">
          <p>ՀԱՅԱՍՏԱՆԻ ԱԶԳԱՅԻՆ ՊՈԼԻՏԵԽՆԻԿԱԿԱՆ ՀԱՄԱԼՍԱՐԱՆ</p>
          <h1>ԱԿԱԴԵՄԻԱԿԱՆ ՏԵՂԵԿԱՆՔ</h1>
        </header>

        <table className="transcript-table transcript-table--info">
          <tbody>
            <tr>
              <th>Ազգանուն Անուն Հայրանուն</th>
              <td className="bold">{fullName(student)}</td>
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

        {semesters.length === 0 && <p className="empty-message">Հաստատված գնահատականներ դեռ չկան։</p>}

        {semesters.map(({ semester, results, summary, cumulative }) => (
          <section key={semester} className="transcript__semester">
            <h2>{semesterLabel(semester)}</h2>
            <table className="transcript-table">
              <thead>
                <tr>
                  <th>Դասընթացի անվանում</th>
                  <th className="number">Կրեդիտ</th>
                  <th className="number">Գնահատական</th>
                  <th className="number">Թվանիշ</th>
                </tr>
              </thead>
              <tbody>
                {results.map(({ subject, result }) => (
                  <tr key={subject.id}>
                    <td>{subject.name}</td>
                    <td className="number">{subject.credits}</td>
                    <td className="number">
                      {result.assessment === "passFail" ? result.label : (result.total ?? "—")}
                    </td>
                    <td className="number">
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
            <p className="transcript__category">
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
    <table className="transcript-table transcript-table--summary">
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
          <td className="bold">{formatNumber(summary.gpa)}</td>
        </tr>
      </tbody>
    </table>
  );
}
