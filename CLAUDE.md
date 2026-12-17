# CLAUDE.md

University project: a web portal for the National Polytechnic University of Armenia (ՀԱՊՀ).
The university is split into **ինստիտուտներ** (not "ֆակուլտետ"; no մասնաճյուղեր), each into **ամբիոններ**,
each ամբիոն runs **մասնագիտություններ**. Four kinds of users: **Ուսումնական մաս** (super admin over all ինստիտուտներ),
**Դեկանատ** (one ինստիտուտ's office), **Ամբիոն** (teachers + one վարիչ/head), **Ուսանող** (students).
Main ինստիտուտ in focus: *ՏՀՏԷ — Տեղեկատվական և հաղորդակցական տեխնոլոգիաների ու էլեկտրոնիկայի ինստիտուտ*,
main ամբիոն: *Ծրագրային ապահովման և կիբերանվտանգության ամբիոն*.

Status: **front end only** (React + Vite). All data is made up and lives in the browser
(localStorage). No backend yet — `server/` and `data/database.js` are the seams to replace.

## How to work with this user

- **Ask questions before coding.** For any non-trivial request: list your questions (or say
  "I don't have questions"), then wait for the user to write **start**. Don't change code before that.
- **Keep code simple, readable and easy to change.** No clever abstractions, no new libraries
  unless clearly needed. One rule / formula = one place in the code.
- **Names must explain themselves**, even to someone who doesn't code (see "Names" below).
- The user writes English mixed with Armenian (and some Russian, e.g. "ведомасть"). Reply in English,
  keep their terms. **Everything in the UI is in Armenian.**
- Explain simply; the user is a student, not a senior developer. Give exact commands for Windows/PowerShell.
  The code will be shown to the user's teacher: keep it easy to find, read and explain.
- Only commit / push when asked. Commits use `Jempay-dev <Jempay-dev@users.noreply.github.com>`
  (keeps the real email private). If `git push` can't authenticate from your shell, ask the user to
  run it in their own terminal.
- After changes: `npm run lint` and `npm run build` must pass. Render-check pages if you can (see Testing).

## Run

```
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into frontend/dist
npm run lint       # ESLint
npm run format     # Prettier (print width 120)
```

Demo accounts (password `password123`): `admin@` (Ուսումնական մաս), `dean@`, `secretary@` (դեկանատ of ՏՀՏԷ),
`dean2@` (դեկանատ of ԿՄՖ), `head@`, `teacher@`, `student@` + `polytech.am`; `new@polytech.am` is not
activated (code `123456`). Demo ինստիտուտներ: ՏՀՏԷ (full data), ԿՄՖ (small: 2 ամբիոն, 1 մասնագիտություն, 2 groups),
ՄՏՀԴ (empty, no դեկանատ — e.g. to try deleting).
Data shape changed? Bump `STORAGE_KEY` in `data/database.js` so old browser data is replaced (now `npua-data-v13`).
Git stores LF; `core.autocrlf=true` checks files out with CRLF. Scripts that search/replace in files must expect `\r\n`.

**This PC's quirks:** PowerShell blocks `npm.ps1`, so tell the user `npm.cmd run dev` / `npm.cmd run build`
(or run npm through Git Bash). Python is not installed — use Node for scripts. `.claude/launch.json` has a
preview config named `frontend` (port 5173). The real repo is `C:\Users\Jemtay\OneDrive\Desktop\npua-portal`;
`npua-portal-main` is an old ZIP copy — never edit it.

## Where we are (summary for a new conversation, Dec 2026)

**Repo and hosting.** GitHub `Jempay-dev/npua-portal`, branch `main`; work is committed straight to `main`
when the user asks ("push and merge"). Fetch first — the user sometimes edits on GitHub. `gh` CLI is not
installed. Hosting is Vercel (root directory `frontend`, `frontend/vercel.json` rewrites every path to
`index.html` so refreshes work); it redeploys from `main` automatically.

**Built:**
- **Ուսումնական մաս**: Գլխավոր (counts per ինստիտուտ), Ինստիտուտներ (add / rename / delete only when empty) →
  `/institutes/:id` (creates and manages the դեկանատ accounts: new code, deactivate, delete), Դասասենյակներ
  (add / edit / delete, picks the ինստիտուտ or Համալսարանային), Քննատախտակ (the only one who makes and publishes
  it — one schedule for the whole university). View only: Ամբիոններ, Մասնագիտություններ, Ուսանողներ (+ transcript),
  Խմբեր, Առարկաներ, Օգտատերեր. Nothing to do with Տեղեկագրեր, Առաջադիմություն, Բեռնվածություն.
  Only the Ուսումնական մաս has "Վերականգնել դեմո տվյալները" (it resets every ինստիտուտ).
- **Separation:** every դեկանատ / ամբիոն / student page reads through `useVisibleData()` (`CurrentUser.jsx`), which
  calls `dataOfInstitute()` in `data/lookups.js` — the one rule that keeps ինստիտուտներ apart. The Ուսումնական մաս
  gets all data. Top bar: ինստիտուտ name, and under it Դեկանատ / ամբիոն / group (university name + Ուսումնական մաս
  for admin).
- **Filter chain everywhere:** (Ինստիտուտ, Ուսումնական մաս only →) Ամբիոն → Մասնագիտություն (→ Խումբ) → then the
  page's own filters. One shared piece: `components/common/StructureFilters.jsx` (`useStructureFilter` +
  `<StructureFilters showGroup />`).
- Login, activation, password reset (`styles/login.css`, dark navy design — **don't change the look** unless asked).
- Դեկանատ: dashboard, Ամբիոններ (colored cards → `/departments/:id` with members and specialties; add / edit /
  delete), Մասնագիտություններ, Ուսանողներ, Խմբեր, Առարկաներ (study plans), Դասասենյակներ, Բեռնվածություն,
  Տեղեկագրեր (signing), Առաջադիմություն, Քննատախտակ (view only), Օգտատերեր, student transcript (print → PDF).
- Ամբիոն: Իմ առարկաները, Քննատախտակ (read-only); վարիչ also gets Ամբիոն (first in the menu) and
  Դասասենյակներ (`/department-rooms`, view-only, own rooms only).
- Ուսանող: own grades, Առաջադիմություն / transcript, own group's exams.
- Rooms: name, seats, ինստիտուտ (or none = "Համալսարանային"), ամբիոն (or none = "Ընդհանուր" in the ինստիտուտ),
  hasProjector, hasComputer. The դեկանատ may only change the ամբիոն of its own ինստիտուտ's rooms. Search +
  Նվազագույն / Առավելագույն տեղեր filters on both rooms pages (one rule: `roomMatchesFilters` in `pages/rooms/roomTable.jsx`).
- Exam schedule settings: period, minimum days between a group's exams, Օրվա սկիզբ / Օրվա ավարտ; the Կազմել
  button sits in the Կարգավորումներ title row.
- **Dark theme:** switch (`components/layout/DarkModeSwitch.jsx`) left of the avatar. It only sets
  `data-theme="dark"` on `<html>`; the dark colors are one override block in `tokens.css` (screen only, so
  printing stays light). Not saved — every load starts light. Signing out removes it, so login is never dark.
  `.transcript` (the transcript paper) re-sets the light neutrals so it always looks like white paper.
  New colors must go through tokens, or they won't switch.
- **Dec 2026 cleanup** (for the teacher's review): Prettier + ESLint, topic folders, clear names everywhere,
  bug fixes, shared pieces, CSS split into small files. `frontend/README.md` has a "where to find what" map
  and a glossary (Armenian term ↔ code name).

**Decisions made along the way:**
- ինստիտուտներ have **no numbers**: a full `name` (filters, titles, top bar) and a unique `shortName`
  (table columns, cards, Excel) — `instituteShortNameOf()` in `lookups.js`. Specialties have no codes either.
- The super admin is called **Ուսումնական մաս** in the UI (it was Ռեկտորատ); in the code it is `academicOffice`
  (user type `"academicOffice"`, `isAcademicOffice`). Kinds of users in the code: `academicOffice`, `deansOffice`,
  `teacher` (the վարիչ too), `student`.
- Ուսանողական № removed everywhere (also the transcript). Demo student email = lowercase passport number.
- Everything belongs to one ինստիտուտ: a subject is taught by an ամբիոն of the **same** ինստիտուտ (no
  cross-ինստիտուտ teaching). Specialties are data (`data.specialties`), not a constant.
- Deleting a non-empty ամբիոն / մասնագիտություն = **move, then delete** (`MoveAndDeleteDialog`): an ամբիոն's
  specialties, teachers, subjects and rooms go to another ամբիոն of the ինստիտուտ; a specialty's groups go to
  another specialty (and follow its plan). Nothing is left without an owner.
- The `makeSchedule` permission is gone (only the Ուսումնական մաս makes the schedule).
- A group's ամբիոն and degree level come from its specialty (`departmentOfGroup()`, `levelOfGroup()` in
  `lookups.js`); groups store neither.
- Ամբիոններ and Բեռնվածություն are edited with the `editStudyData` permission, like the other data pages.
- No duplicates: emails (whole university, also between students), group codes (whole university), ամբիոն
  names (in an ինստիտուտ), subject names (in an ամբիոն). A teacher who is in the workload can't be deleted.
- An account is active, waiting for activation, or deactivated (`accountStatus()` in `rules/accounts.js`);
  "Նոր կոդ" on an active account asks first, because it signs the person out.
- The Պարտքեր filter was removed. Rooms have no status.
- Design for real data volume: the demo data is small, but lists must work with many rows (filters, search,
  scrolling tables).

**Still open / waiting on the user:**
- Official grade scale (`GRADE_SCALE` in `rules/grading.js` is a guess; its letter "B." is copied from the photo).
- A clean Armenian login side image (`public/brand-panel.jpg` has English text).
- Առաջադիմություն categories are not confirmed yet.
- Possibly: remember the dark-theme choice (user said "not for now").
- Leaving a grade sheet with unsaved grades through the sidebar doesn't warn yet ("Հետ" and closing the tab do).
- Backend / real database — not started.

## Code style

- **Plain JavaScript + JSX**, React 18 function components, hooks only. No TypeScript, no state
  library, no CSS framework.
- Prettier formats everything (`npm run format`): 2-space indent, double quotes, semicolons, trailing commas,
  lines up to 120 chars. ESLint (`npm run lint`) must show no problems.
- One component per file, `export default function PageName()`. Small helper components may live
  at the bottom of the same file.
- **Every file starts with a short comment** saying what it is / the rules it follows (in English).
  Comment the *why*, not the obvious.
- Pages follow the same shape: `useVisibleData()` → filter state with `useState` → derived rows →
  `columns` array for `DataTable` → `FormDialog` for add/edit (fields described as an array:
  `{ name, label, type, options, required, fullWidth, hiddenWhen }`).
- Read data with helpers from `data/lookups.js`; write with `addItem / updateItem / removeItem /
  updateDatabase` from `data/database.js` (accounts: `addAccount`, `giveNewActivationCode` in `data/accounts.js`).
  Never change data in place.
- UI text is Armenian strings inline in the JSX (no i18n layer). Armenian full stop is `։`,
  question mark `՞` goes on the stressed vowel. "1-ին, 2-րդ…" comes from `ordinal()` in `helpers/semesters.js`.
- Prefer one shared component over copy-paste once something is used twice
  (e.g. `ScrollableTable`, `FormDialog`, `LinkCard`, `EditButton`, `BackButton`, `StructureFilters`).

### Names

- Whole English words, no abbreviations (`button`, not `btn`; `semesterNumber`, not `semesterNo`).
- The university's own terms (glossary in `frontend/README.md`): `academicOffice` = Ուսումնական մաս,
  `deansOffice` = Դեկանատ, `teachingAssignment` = one line of Բեռնվածություն, `gradeSheet` = տեղեկագիր,
  `studyPlan` = ուսումնական պլան, `assessment` `"exam"` / `"passFail"` = Քննություն / Ստուգարք,
  `byCommission` = Հանձնաժողով, `examSchedule` = Քննատախտակ, `studyYear` = կուրս.
- `camelCase` values and functions, `PascalCase` components (and their files), `UPPER_SNAKE` fixed lists;
  folders and CSS files `kebab-case`. Yes/no values start with `is` / `has` / `can`. Lookups read like a
  phrase (`studentsOfGroup`, `gradeSheetOf`).
- Data ids are short strings (`st12`, `g3`, `a40`); new ones come from `newId(prefix)`.

## CSS

Plain CSS in `frontend/src/styles/`. `index.css` is the table of contents (load order):
`tokens` → `base` → `login` → `layout/…` → `components/…` → `pages/…` → `print`.

- A CSS file is named after what it styles and **every class starts with its file's name**:
  `components/dialog.css` ↔ `components/common/Dialog.jsx` (`.dialog__title`), `pages/exam-schedule.css` ↔
  `pages/exam-schedule/` (`.exam-schedule__table`), everything in `login.css` starts with `login`.
- `css.devSourcemap` is on: in `npm run dev`, Inspect shows the CSS file and line of each style.
- Colors and sizes only through variables in `tokens.css` (`--green-600`, `--border`, `--radius`…).
- Class names are BEM-like: `.link-card`, `.link-card__head`, `.link-card__head--blue`, state `.is-active`.
- Helpers in `base.css`: `.number` (right-aligned digits), `.bold`, `.one-line`, `.centered`, `.secondary-text`,
  `.print-only`; `.no-print` is hidden on paper (`print.css`).
- Font: **Noto Sans Armenian** (Google Fonts) — other fonts lack Armenian letters.
- Palette: green `#0f7a5c` (main buttons, active menu), blue `#2c62b0`, white cards on `#f4f6f8`.
- Phone layout (`layout/phone.css`): sidebar becomes a horizontal row under 900px.

## Project structure

```
frontend/src/
  main.jsx                 starts the site
  App.jsx                  every page address + who may open it (onlyIf)
  CurrentUser.jsx          signed-in user: isAcademicOffice, isDeansOffice, isStudent, student, userInstituteId,
                           ledDepartment, hasPermission(permission); useVisibleData() = the data this user may see
  server/login.js          sign in, activation, password check (fake server)
  data/
    constants.js           fixed lists: degree levels, assessment types, permissions, grade sheet statuses…
    demoData.js            builds the demo data (seeded random → same data on every reset)
    database.js            localStorage "database" + useDatabase() hook; addItem / updateItem / removeItem / updateDatabase
    accounts.js            addAccount, giveNewActivationCode
    lookups.js             subjectWithPlan, gradeSheetDetails, groupProgress, studentTranscript, dataOfInstitute…
  rules/
    grading.js             score → letter → թվանիշ, ՄՈԳ, առաջադիմություն category
    examSchedule.js        exam schedule maker + problem check
    gradeSheetSteps.js     who can view / edit / send / sign a grade sheet
    accounts.js, passwords.js
  helpers/                 format.js (names, dates, numbers as text), semesters.js, excel.js
  components/  common/ (tables, dialogs, forms, filters, cards, buttons…)  layout/ (top bar, sidebar, menus)
               login/ (login pieces)
  pages/       login/ home/ institutes/ departments/ specialties/ students/ groups/ subjects/ rooms/ users/
               workload/ grade-sheets/ progress/ exam-schedule/   (one folder per sidebar topic)
  styles/      index.css, tokens, base, login, print + layout/ components/ pages/
```

## Domain rules (decided with the user — don't change without asking)

- **Grades:** each subject each semester = midterm 1 (0–20) + midterm 2 (0–20) + final exam (0–60).
  Pass ≥ 50. Ստուգարք subjects are only pass/fail (S/U).
  `GRADE_SCALE` in `rules/grading.js` is a **guess** until the official table arrives.
- **ՄՈԳ** = credit-weighted average of grade points; ստուգարք subjects are not counted.
- **Առաջադիմություն categories:** Գերազանց (all A), Լավ և Գերազանց (A/B), Խառը, Բավարար (C/D/E),
  Անբավարար (any fail). Pending confirmation.
- **Subjects** have only name + ամբիոն. Semester, credits and assessment come from the **specialty's study plan**
  (`studyPlan`) — use `subjectWithPlan(data, teachingAssignment)`, never read credits from the subject.
  No subject codes shown.
- **Տեղեկագիր (ведомость)** flow: `draft` (responsible teacher) → `headReview` (վարիչ, can send back)
  → `deansOfficeReview` → `approved`. The դեկանատ approves by **signing** (password check, one shared
  "Դեկանատ" signature showing who/when) and can remove the signature to fix mistakes. Only approved sheets count.
- **Responsible teachers:** several per subject, or **Հանձնաժողով** (`byCommission: true` = the whole ամբիոն).
- **Students** see midterms immediately, final/total only after approval; only their own data and group.
- **Exam schedule:** made only by the **Ուսումնական մաս**, one for the whole university; only final exams; working
  days only; the Ուսումնական մաս sets the day window (default 09:30–15:00) and the start times are computed:
  each exam is 120 min with a 30 min break (fixed constants in `rules/examSchedule.js`, not shown in the UI;
  only the start time is displayed); a group has ≤ 1 exam/day and a minimum number of days between exams;
  no examiner or room clashes (Հանձնաժողով exams skip the examiner check); rooms must have enough seats and be
  allowed (`examMayUseRoom`): the subject's ամբիոն's room, a shared room of its ինստիտուտ, or a university-wide
  room. Rooms have **no status** (no "under repair") — removed on purpose. Hidden from others until the
  Ուսումնական մաս presses **Հաստատել և հրապարակել**; then each դեկանատ / ամբիոն / student sees only its own
  ինստիտուտ's exams. Exported to Excel (what the filters show).
- **Accounts:** the Ուսումնական մաս creates each ինստիտուտ's դեկանատ accounts; the դեկանատ creates all other accounts
  of its ինստիտուտ (staff on Օգտատերեր, students on Ուսանողներ); emails are unique in the whole university;
  each starts inactive with a 6-digit activation code. Permissions are per account:
  `enterGrades`, `sendGradeSheet`, `approveGradeSheet`, `editStudyData`, `manageAccounts`.
- PDFs are made with the browser print dialog ("Save as PDF") — keeps Armenian letters correct.

## Testing

There is no test framework in the project. What has worked:
- `npm run lint` (ESLint catches unknown / unused names) and `npm run build` (missing imports).
- A harness outside the project (Node + jsdom from a scratch folder, Vite in middleware mode) that boots
  `src/main.jsx` in a fake browser: it opens every route as every demo user (session key `npua-session` =
  user id) and clicks through the main flows (add / edit / delete, grade sheet steps, schedule, login),
  saving the HTML after each step. Run it before and after a change and compare: a pure refactor must
  give identical pages. Alert / confirm / print are stubbed and recorded.
- Logic checks by importing `data/demoData.js`, `data/lookups.js`, `rules/*.js` directly in Node.
