# CLAUDE.md

University project: a web portal for the National Polytechnic University of Armenia (ՀԱՊՀ).
The university is split into **ինստիտուտներ** (not "ֆակուլտետ"; no մասնաճյուղեր), each into **ամբիոններ**,
each ամբիոն runs **մասնագիտություններ**. Four kinds of users: **Ուսումնական մաս** (super admin over all ինստիտուտներ),
**Դեկանատ** (one ինստիտուտ's office), **Ամբիոն** (teachers + one վարիչ/head), **Ուսանող** (students).
Main ինստիտուտ in focus: *ՏՀՏԷ — Տեղեկատվական և հաղորդակցական տեխնոլոգիաների ու էլեկտրոնիկայի ինստիտուտ*,
main ամբիոն: *Ծրագրային ապահովման և կիբերանվտանգության ամբիոն*.

Status: **front end only** (React + Vite). All data is made up and lives in the browser
(localStorage). No backend yet — the `api/` and `data/store.js` layers are the seams to replace.

## How to work with this user

- **Ask questions before coding.** For any non-trivial request: list your questions (or say
  "I don't have questions"), then wait for the user to write **start**. Don't change code before that.
- **Keep code simple, readable and easy to change.** No clever abstractions, no new libraries
  unless clearly needed. One rule / formula = one place in the code.
- The user writes English mixed with Armenian (and some Russian, e.g. "ведомасть"). Reply in English,
  keep their terms. **Everything in the UI is in Armenian.**
- Explain simply; the user is a student, not a senior developer. Give exact commands for Windows/PowerShell.
- Only commit / push when asked. Commits use `Jempay-dev <Jempay-dev@users.noreply.github.com>`
  (keeps the real email private). If `git push` can't authenticate from your shell, ask the user to
  run it in their own terminal.
- After changes: `npm run build` must pass. Render-check pages if you can (see Testing).

## Run

```
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into frontend/dist
```

Demo accounts (password `password123`): `admin@` (Ուսումնական մաս), `dean@`, `secretary@` (դեկանատ of ՏՀՏԷ),
`dean2@` (դեկանատ of ԿՄՖ), `head@`, `teacher@`, `student@` + `polytech.am`; `new@polytech.am` is not
activated (code `123456`). Demo ինստիտուտներ: ՏՀՏԷ (full data), ԿՄՖ (small: 2 ամբիոն, 1 մասնագիտություն, 2 groups),
ՄՏՀԴ (empty, no դեկանատ — e.g. to try deleting).
Data shape changed? Bump `STORAGE_KEY` in `data/store.js` so old browser data is replaced (now `npua-data-v12`).
Git stores LF; `core.autocrlf=true` checks files out with CRLF. Scripts that search/replace in files must expect `
`.

**This PC's quirks:** PowerShell blocks `npm.ps1`, so tell the user `npm.cmd run dev` / `npm.cmd run build`
(or run npm through Git Bash). Python is not installed — use Node for scripts. `.claude/launch.json` has a
preview config named `frontend` (port 5173). The real repo is `C:\Users\Jemtay\OneDrive\Desktop\npua-portal`;
`npua-portal-main` is an old ZIP copy — never edit it.

## Where we are (summary for a new conversation, Dec 2026)

**Repo and hosting.** GitHub `Jempay-dev/npua-portal`, branch `main`; work is committed straight to `main`
when the user asks ("push and merge"). Fetch first — the user sometimes edits on GitHub. `gh` CLI is not
installed. Hosting is Vercel (root directory `frontend`, `frontend/vercel.json` rewrites every path to
`index.html` so refreshes work); it redeploys from `main` automatically.

**Built and on `main`:**
- **Ուսումնական մաս** (`pages/rector/`): Գլխավոր (counts per ինստիտուտ), Ինստիտուտներ (add / rename / delete only
  when empty) → `/institutes/:id` (creates and manages the դեկանատ accounts: new code, deactivate, delete),
  Դասասենյակներ (add / edit / delete, picks the ինստիտուտ or Համալսարանային), Քննատախտակ (the only one who
  makes and publishes it — one schedule for the whole university). View only: Ամբիոններ, Մասնագիտություններ,
  Ուսանողներ (+ transcript), Խմբեր, Առարկաներ, Օգտատերեր. Nothing to do with Տեղեկագրեր, Առաջադիմություն,
  Բեռնվածություն.
- **Separation:** every դեկանատ / ամբիոն / student page reads through `useInstituteData()` (AuthContext), which
  calls `scopeToInstitute()` in `queries.js` — the one rule that keeps ինստիտուտներ apart. The Ուսումնական մաս gets all
  data. Top bar: ինստիտուտ name, and under it Դեկանատ / ամբիոն / group (university name + Ուսումնական մաս for admin).
- **Filter chain everywhere:** (Ինստիտուտ, Ուսումնական մաս only →) Ամբիոն → Մասնագիտություն → then the page's own
  filters. One shared piece: `components/ui/PlaceFilters.jsx` (`usePlaceFilter` + `<PlaceFilters>`).
- Login, activation, password reset (`auth.css`, dark navy design — **don't touch** unless asked).
- Դեկանատ: dashboard, Ամբիոններ (colored cards → `/departments/:id` with members and specialties; add / edit /
  delete), Մասնագիտություններ (table; add / edit / delete),
  Ուսանողներ (filters: Խումբ, Ամբիոն, Մասնագիտություն, Ընդունման տարի, Ուսուցման վճար; Ամբիոն column),
  Խմբեր (cards, Ամբիոն filter), Առարկաներ, Դասասենյակներ, Բեռնվածություն, Տեղեկագրեր (signing),
  Առաջադիմություն, Քննատախտակ (view only now), Օգտատերեր, student transcript (print → PDF).
- Ամբիոն: Իմ առարկաները, Քննատախտակ (read-only); վարիչ also gets Ամբիոն (first in the menu) and
  Դասասենյակներ (`/department-rooms`, view-only, own rooms only).
- Ուսանող: own grades, Առաջադիմություն / transcript, own group's exams.
- Rooms: name, seats, ինստիտուտ (or none = "Համալսարանային"), ամբիոն (or none = "Ընդհանուր" in the ինստիտուտ),
  projector, computer. The դեկանատ may only change the ամբիոն of its own ինստիտուտ's rooms. Search + Նվազագույն / Առավելագույն
  տեղեր filters on both rooms pages (one rule: `roomMatches` in `components/ui/roomColumns.jsx`).
- Exam schedule settings: period, gap days, Օրվա սկիզբ / Օրվա ավարտ; the Կազմել button sits in the
  Կարգավորումներ title row.
- **Dark theme:** switch (`components/layout/ThemeSwitch.jsx`) left of the avatar. It only sets
  `data-theme="dark"` on `<html>`; the dark colors are one override block in `tokens.css` (screen only, so
  printing stays light). Not saved — every load starts light. Signing out removes it, so login is never dark.
  `.paper` (transcript) re-sets the light neutrals so it always looks like white paper.
  New colors must go through tokens, or they won't switch.

**Decisions made along the way:**
- ինստիտուտներ have **no numbers**: a full `name` (filters, titles, top bar) and a unique `shortName`
  (table columns, cards, Excel) — `instituteShortName()` in `queries.js`. Specialties have no codes either.
- The super admin is called **Ուսումնական մաս** in the UI (it was Ռեկտորատ). Code names stay `rector` (`isRector`,
  `pages/rector/`, user type `"rector"`) — only the Armenian text changed.
- Ուսանողական № removed everywhere (also the transcript). Demo student email = lowercase passport number.
- Everything belongs to one ինստիտուտ: a subject is taught by an ամբիոն of the **same** ինստիտուտ (no
  cross-ինստիտուտ teaching). Specialties are data now (`data.specialties`), not a constant.
- Deleting a non-empty ամբիոն / մասնագիտություն = **move, then delete** (`MoveAndDeleteModal`): an ամբիոն's
  specialties, teachers, subjects and rooms go to another ամբիոն of the ինստիտուտ; a specialty's groups go to
  another specialty (and follow its plan). Nothing is left without an owner.
- The `makeSchedule` permission is gone (only the Ուսումնական մաս makes the schedule).
- A group's ամբիոն comes from its specialty (`departmentOfGroup()` in `queries.js`); groups don't store it.
- The Պարտքեր filter was removed. Rooms have no status.
- Design for real data volume: the demo data is small, but lists must work with many rows (filters, search,
  scrolling tables).

**Still open / waiting on the user:**
- Official grade scale (`GRADE_SCALE` in `utils/grading.js` is a guess).
- A clean Armenian login side image (`public/brand-panel.jpg` has English text).
- Առաջադիմություն categories are not confirmed yet.
- Possibly: remember the dark-theme choice (user said "not for now").
- Backend / real database — not started.

## Code style

- **Plain JavaScript + JSX**, React 18 function components, hooks only. No TypeScript, no state
  library, no CSS framework.
- 2-space indent, double quotes, semicolons, trailing commas, lines up to ~120 chars.
- One component per file, `export default function PageName()`. Small helper components may live
  at the bottom of the same file.
- **Every file starts with a short comment** saying what it is / the rules it follows (in English).
  Comment the *why*, not the obvious.
- Names: `camelCase` for values/functions, `PascalCase` for components, `UPPER_SNAKE` for fixed
  lists/constants. Data ids are short strings (`st12`, `g3`, `a40`); new ones come from `newId(prefix)`.
- Pages follow the same shape: `useData()` → filter state with `useState` → derived rows →
  `columns` array for `DataTable` → `FormModal` for add/edit (fields described as an array).
- Read data with helpers from `data/queries.js`; write with `addItem / updateItem / removeItem /
  setValues` from `data/store.js`. Never mutate data in place.
- UI text is Armenian strings inline in the JSX (no i18n layer). Armenian full stop is `։`,
  question mark `՞` goes on the stressed vowel.
- Prefer one shared component over copy-paste once something is used twice
  (e.g. `TableScroll`, `ActivationCodeModal`, `FormModal`).

## CSS

Plain CSS in `frontend/src/styles/`, imported in this order by `index.css`:
`tokens` (colors, sizes, font) → `base` → `auth` → `layout` → `components` → `pages` → `print`.

- Colors and sizes only through variables in `tokens.css` (`--green-600`, `--border`, `--radius`…).
- Class names are BEM-like: `.group-card`, `.group-card__head`, `.group-card__head--blue`, state `.is-active`.
- Generic pieces go to `components.css`, single-page styles to `pages.css` under a comment header.
- Font: **Noto Sans Armenian** (Google Fonts) — other fonts lack Armenian letters.
- Palette: green `#0f7a5c` (primary buttons, active menu), blue `#2c62b0`, white cards on `#f4f6f8`.
- Phone layout: sidebar becomes a horizontal row under 900px.

## Project structure

```
frontend/src/
  App.jsx                  all routes + who may open them (Guard)
  api/auth.js              sign in, activation, password check (mock)
  context/AuthContext.jsx  signed-in user: isRector, isDean, isStudent, instituteId, student, headOf, can(permission);
                           useInstituteData() = the data this user may see
  data/
    constants.js           fixed lists: levels, permissions, statuses…
    seed.js                builds the demo data (seeded random → same data on every reset)
    store.js               localStorage "database" + useData() hook
    queries.js             joins: courseOf, sheetDetails, groupProgress, studentTranscript, scopeToInstitute…
  utils/
    grading.js             score → letter → թվանիշ, ՄՈԳ, առաջադիմություն category
    scheduler.js           exam schedule generator + conflict check
    sheetRules.js          who can view / edit / send / sign a grade sheet
    semester.js, format.js, validation.js, exportExcel.js
  components/  auth/ (login pieces)  layout/ (topbar, sidebar, menu)  ui/ (table, modal, form, filters…)
  pages/       auth/  rector/  dean/ (also the Ուսումնական մաս's view-only pages)  department/  student/
               shared/ (grade sheet, read-only exam schedule)
```

## Domain rules (decided with the user — don't change without asking)

- **Grades:** each subject each semester = midterm 1 (0–20) + midterm 2 (0–20) + final (0–60).
  Pass ≥ 50. Ստուգարք subjects are only pass/fail (S/U).
  `GRADE_SCALE` in `utils/grading.js` is a **guess** until the official table arrives.
- **ՄՈԳ** = credit-weighted average of grade points; ստուգարք subjects are not counted.
- **Առաջադիմություն categories:** Գերազանց (all A), Լավ և Գերազանց (A/B), Խառը, Բավարար (C/D/E),
  Անբավարար (any fail). Pending confirmation.
- **Subjects** have only name + ամբիոն. Semester, credits and type come from the **specialty's plan**
  (`curriculum`) — use `courseOf(data, assignment)`, never read credits from the subject. No subject codes shown.
- **Տեղեկագիր (ведомость)** flow: `draft` (responsible teacher) → `head_review` (վարիչ, can send back)
  → `dean_review` → `approved`. The դեկանատ approves by **signing** (password check, one shared
  "Դեկանատ" signature showing who/when) and can unsign to fix mistakes. Only approved sheets count.
- **Responsible teachers:** several per subject, or **Հանձնաժողով** (`commission: true` = the whole ամբիոն).
- **Students** see midterms immediately, final/total only after approval; only their own data and group.
- **Exam schedule:** made only by the **Ուսումնական մաս**, one for the whole university; only final exams; working
  days only; the Ուսումնական մաս sets the day window
  (default 09:30–15:00) and the start times are computed: each exam is 120 min with a 30 min break
  (fixed constants in `scheduler.js`, not shown in the UI; only the start time is displayed); a group has ≤ 1 exam/day and a minimum gap
  of N days; no examiner or room clashes (Հանձնաժողով exams skip the examiner check); rooms must have
  enough seats and be allowed (`roomAllowed`): the subject's ամբիոն's room, a shared room of its ինստիտուտ, or a
  university-wide room. Rooms have **no status** (no "under repair") — removed on purpose. Hidden from others
  until the Ուսումնական մաս presses **Հաստատել և հրապարակել**; then each դեկանատ / ամբիոն / student sees only its own
  ինստիտուտ's exams. Exported to Excel (what the filters show).
- **Accounts:** the Ուսումնական մաս creates each ինստիտուտ's դեկանատ accounts; the դեկանատ creates all other accounts
  of its ինստիտուտ (staff on Օգտատերեր, students on Ուսանողներ); emails are unique in the whole university;
  each starts inactive with a 6-digit activation code. Permissions are per account.
- PDFs are made with the browser print dialog ("Save as PDF") — keeps Armenian letters correct.

## Testing

There is no test framework. What has worked:
- `npm run build` for syntax/import errors.
- A Node script that starts Vite in middleware mode, `ssrLoadModule`s `App.jsx`, fakes
  `localStorage`/`sessionStorage`, and `renderToString`s every route for each demo user
  (session key `npua-session` = user id). Ignore React's `useLayoutEffect` SSR warnings.
- Logic checks by importing `data/seed.js`, `data/queries.js`, `utils/*.js` directly in Node.
