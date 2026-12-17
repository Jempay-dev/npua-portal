# ՀԱՊՀ ուսումնական պորտալ — Frontend

React + Vite. Front end only: all data is made up and saved in the browser (localStorage).
There is no backend yet; `src/server/` and `src/data/database.js` are the parts a real server will replace.

## Run

```
npm install
npm run dev       # the site at http://localhost:5173
npm run build     # the finished site, into dist/
npm run lint      # ESLint: looks for mistakes in the code
npm run format    # Prettier: formats every file the same way
```

On Windows PowerShell, write `npm.cmd` instead of `npm` (for example `npm.cmd run dev`).

## Demo accounts

Password for all accounts: `password123`

| Email                   | Who                                        | Sees                                            |
| ----------------------- | ------------------------------------------ | ----------------------------------------------- |
| `admin@polytech.am`     | Ուսումնական մաս (the whole university)     | ինստիտուտներ, rooms, makes the Քննատախտակ       |
| `dean@polytech.am`      | Դեկանատ of ՏՀՏԷ, all permissions           | every դեկանատ page of its ինստիտուտ             |
| `secretary@polytech.am` | Դեկանատ of ՏՀՏԷ, only "edit study data"    | data pages, no accounts, can't sign sheets      |
| `dean2@polytech.am`     | Դեկանատ of ԿՄՖ (a second, small ինստիտուտ) | only ԿՄՖ's data                                 |
| `head@polytech.am`      | Ամբիոնի վարիչ                              | own subjects + the "Ամբիոն" page                |
| `teacher@polytech.am`   | Teacher in the same ամբիոն                 | own subjects and grade sheets                   |
| `student@polytech.am`   | Student of group SS-311                    | own grades, առաջադիմություն, exam schedule      |
| `new@polytech.am`       | Not activated yet                          | use "Ակտիվացրեք ձեր հաշիվը" with code `123456`  |

**Reset the demo data:** sign in as `admin@polytech.am` → "Վերականգնել դեմո տվյալները" on the home page.

## Where to find what

| I want to change…                                       | Open                                                     |
| ------------------------------------------------------- | -------------------------------------------------------- |
| which page belongs to which address, who may open it    | `src/App.jsx`                                            |
| the menu on the left (per kind of user)                 | `src/components/layout/sidebarMenus.js`                  |
| who is signed in, kinds of users, permissions           | `src/CurrentUser.jsx`; the permission list in `src/data/constants.js` |
| fixed lists and the current semester                    | `src/data/constants.js`                                  |
| how grades, ՄՈԳ and առաջադիմություն are calculated      | `src/rules/grading.js`                                   |
| the rules of the exam schedule                          | `src/rules/examSchedule.js`                              |
| who may fill in / send / sign a grade sheet             | `src/rules/gradeSheetSteps.js`                           |
| account rules (activation code, account states)         | `src/rules/accounts.js`                                  |
| the demo data                                           | `src/data/demoData.js`                                   |
| colors, fonts, the dark theme                           | `src/styles/tokens.css`                                  |
| an Armenian text on the screen                          | VS Code: `Ctrl+Shift+F`, type the text                   |
| the style of something                                  | see "Styles" below                                       |

### Pages

| Menu item                        | Who                    | File (in `src/pages/`)                                       |
| -------------------------------- | ---------------------- | ------------------------------------------------------------ |
| Գլխավոր                          | Ուսումնական մաս        | `home/AcademicOfficeHomePage.jsx`                            |
| Գլխավոր                          | Դեկանատ                | `home/DeansOfficeHomePage.jsx`                               |
| Իմ առարկաները                    | Ամբիոն                 | `home/TeacherHomePage.jsx`                                   |
| Իմ գնահատականները                | Ուսանող                | `home/StudentHomePage.jsx`                                   |
| Ինստիտուտներ (and one ինստիտուտ) | Ուսումնական մաս        | `institutes/InstitutesPage.jsx`, `InstituteDetailsPage.jsx`  |
| Ամբիոններ (and one ամբիոն)       | Դեկանատ, Ուսում. մաս   | `departments/DepartmentsPage.jsx`, `DepartmentDetailsPage.jsx` |
| Ամբիոն                           | Ամբիոնի վարիչ          | `departments/HeadOfDepartmentPage.jsx`                       |
| Մասնագիտություններ               | Դեկանատ, Ուսում. մաս   | `specialties/SpecialtiesPage.jsx`                            |
| Ուսանողներ                       | Դեկանատ, Ուսում. մաս   | `students/StudentsPage.jsx`                                  |
| Խմբեր                            | Դեկանատ, Ուսում. մաս   | `groups/GroupsPage.jsx`                                      |
| Առարկաներ (study plans)          | Դեկանատ, Ուսում. մաս   | `subjects/SubjectsPage.jsx`                                  |
| Դասասենյակներ                    | Դեկանատ, Ուսում. մաս   | `rooms/RoomsPage.jsx` (the վարիչ's: `DepartmentRoomsPage.jsx`) |
| Օգտատերեր                        | Դեկանատ, Ուսում. մաս   | `users/UsersPage.jsx`                                        |
| Բեռնվածություն                   | Դեկանատ                | `workload/WorkloadPage.jsx`                                  |
| Տեղեկագրեր (and one sheet)       | Դեկանատ (sheet: also teachers) | `grade-sheets/GradeSheetsPage.jsx`, `GradeSheetPage.jsx` |
| Առաջադիմություն (and transcript) | Դեկանատ (transcript: also Ուսում. մաս, Ուսանող) | `progress/ProgressPage.jsx`, `TranscriptPage.jsx`            |
| Քննատախտակ                       | Ուսումնական մաս makes it | `exam-schedule/ExamScheduleEditorPage.jsx`                 |
| Քննատախտակ                       | everyone else looks    | `exam-schedule/ExamScheduleViewPage.jsx`                     |
| Մուտք, ակտիվացում, գաղտնաբառ     | everyone               | `login/`                                                     |

## Folders

```
src/
  main.jsx            starts the site
  App.jsx             every page address and who may open it
  CurrentUser.jsx     who is signed in and which data they may see
  server/             the (for now fake) server: signing in, activation, passwords
  data/               the database in the browser, the demo data, lookups that connect the lists
  rules/              the university's rules: grades, exam schedule, grade sheet steps, accounts, passwords
  helpers/            small helpers: names and dates as text, semesters, Excel export
  components/
    common/           pieces used on many pages: tables, dialogs, forms, filters, cards, buttons…
    layout/           the portal frame: top bar, sidebar and its menus, dark mode switch
    login/            pieces of the login pages
  pages/              one folder per topic of the sidebar (see the table above)
  styles/             the CSS (see below)
```

## Names in the code

The code uses whole English words for the university's own terms:

| On screen                 | In the code                                        |
| ------------------------- | -------------------------------------------------- |
| Ուսումնական մաս           | `academicOffice`                                   |
| Դեկանատ                   | `deansOffice`                                      |
| ինստիտուտ / ամբիոն        | `institute` / `department`                         |
| ամբիոնի վարիչ             | the head of a department (`department.headId`)     |
| մասնագիտություն / խումբ   | `specialty` / `group`                              |
| ուսումնական պլան          | `studyPlan` (semester, credits and assessment of each subject of a specialty) |
| Քննություն / Ստուգարք     | assessment `"exam"` / `"passFail"`                 |
| Բեռնվածություն (one line) | `teachingAssignment`: who teaches which subject to which group |
| տեղեկագիր                 | `gradeSheet`                                       |
| Հանձնաժողով               | `byCommission` (the whole ամբիոն is responsible)   |
| Քննատախտակ                | `examSchedule`                                     |
| կուրս                     | `studyYear`                                        |

- Components and pages: `PascalCase.jsx` (`TopBar.jsx`); other code: `camelCase.js` (`lookups.js`);
  folders and CSS files: `kebab-case` (`grade-sheets/`, `exam-schedule.css`).
- Yes/no values start with `is`, `has` or `can` (`isActive`, `hasPermission`, `canEdit`).
- Lookups read like a phrase: `studentsOfGroup`, `departmentOfGroup`, `gradeSheetOf`.

## Styles

`src/styles/index.css` lists every CSS file in the order they load. A CSS file is named after what it
styles, and every class starts with its file's name:

- `.dialog__title` → `styles/components/dialog.css` (for `components/common/Dialog.jsx`)
- `.exam-schedule__table` → `styles/pages/exam-schedule.css` (for `pages/exam-schedule/`)
- `.login-field` → `styles/login.css`

In the browser (`npm run dev`): right-click anything → **Inspect**; the Styles panel shows the file
and the line of each style. Colors and sizes only come from `styles/tokens.css`, so the dark theme works.

## How a grade sheet (տեղեկագիր / ведомость) moves

```
draft ──teacher──▶ headReview ──վարիչ──▶ deansOfficeReview ──դեկանատ signs──▶ approved
         ▲              │                       ▲                               │
         └── sent back ─┘                       └────── signature removed ──────┘
```

- Any **responsible** teacher can fill in and send the sheet. The վարիչ picks one or
  more responsible teachers, or **Հանձնաժողով** (the whole ամբիոն).
- The դեկանատ **signs** with its electronic signature (password confirmation) to approve,
  and can remove the signature to fix a mistake.
- Only **approved** sheets count in Առաջադիմություն and in the transcript.
- Students see midterms as soon as they are entered; the final exam and total only after approval.

## Exam schedule

Only the Ուսումնական մաս makes it, one for the whole university: it sets the period, the minimum days
between a group's exams and the exam day (start and end), presses **Կազմել**, fixes it by hand, then
presses **Հաստատել և հրապարակել**. Only then does everyone else see their own ինստիտուտ's exams
(students: only their group). Rooms come from the subject's ամբիոն, its ինստիտուտ's shared rooms or the
university-wide rooms, and must have enough seats. Each exam lasts 120 minutes with a 30-minute break,
so a 09:30–15:00 day has exams at 09:30 and 12:00.

## Things to replace later

- `src/rules/grading.js` → `GRADE_SCALE` is a guess; put the official table there.
- `public/brand-panel.jpg` → the login side image (cut from the mockup, has English text).
- `src/server/login.js` and `src/data/database.js` → calls to a real server.
