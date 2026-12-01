# ՀԱՊՀ ուսումնական պորտալ — Frontend

React + Vite. Front end only: all data is made up and saved in the browser
(localStorage). There is no backend yet.

## Run

```
npm install
npm run dev
```

Then open http://localhost:5173

## Demo accounts

Password for all accounts: `password123`

| Email                   | Who                                  | Sees                                        |
| ----------------------- | ------------------------------------ | ------------------------------------------- |
| `dean@polytech.am`      | Դեկանատ, all permissions             | every դեկանատ page                          |
| `secretary@polytech.am` | Դեկանատ, only "edit data"            | data pages, no schedule / accounts          |
| `head@polytech.am`      | Ամբիոնի վարիչ (ծրագրային ապ. և կիբեր.) | own subjects + "Ամբիոն" page                |
| `teacher@polytech.am`   | Teacher in the same ամբիոն           | own subjects and grade sheets               |
| `student@polytech.am`   | Student of group SS-311              | own grades, առաջադիմություն, exam schedule  |
| `new@polytech.am`       | Not activated yet                    | use "Activate" with code `123456`           |

**Reset the demo data:** sign in as `dean@polytech.am` → "Վերականգնել դեմո տվյալները" on the home page.

## How a grade sheet (տեղեկագիր / ведомость) moves

```
draft ──teacher──▶ head_review ──վարիչ──▶ dean_review ──դեկանատ signs──▶ approved
          ▲              │                      ▲                          │
          └── returned ──┘                      └──── signature removed ───┘
```

- Any **responsible** teacher can fill in and send the sheet. The վարիչ picks one or
  more responsible teachers, or **Հանձնաժողով** (the whole ամբիոն).
- The դեկանատ **signs** with its electronic signature (password confirmation) to approve,
  and can remove the signature to fix a mistake.
- Only **approved** sheets count in Առաջադիմություն and in the transcript.
- Students see midterms as soon as they are entered; the final and total only after approval.

## Exam schedule

The դեկանատ generates it (dates, gap days, start and end of the exam day), fixes it by hand, then presses
**Հաստատել և հրապարակել**. Only then do ամբիոն members (whole schedule) and students
(their group) see it. Rooms are taken from the subject's ամբիոն or shared rooms,
and must have enough seats for the group. Each exam lasts 120 minutes with a 30-minute
break, so a 09:30–15:00 day has exams at 09:30 and 12:00.

## Project structure

```
src/
  main.jsx, App.jsx          start-up and the list of pages (routes)
  api/auth.js                sign in / activation (mock, swap for real API later)
  context/AuthContext.jsx    who is signed in + their permissions
  data/
    constants.js             fixed lists: specialties, permissions, statuses…
    seed.js                  generates the made-up demo data
    store.js                 the in-browser "database" (read / add / update / delete)
    queries.js               helpers that join the data (sheet details, progress, transcript)
  utils/
    grading.js               score → letter → թվանիշ, ՄՈԳ, progress categories
    scheduler.js             automatic exam schedule + conflict check
    sheetRules.js            who can edit / send / approve a grade sheet
    semester.js, format.js, validation.js, exportExcel.js
  components/
    auth/                    pieces of the login screens
    layout/                  top bar, sidebar, page frame, menu
    ui/                      table, modal, form, filters, badges, icons
  pages/
    auth/                    login, activation, password reset
    dean/                    դեկանատ pages
    department/              ամբիոն pages (teacher, վարիչ)
    student/                 student pages
    shared/                  the grade sheet and the read-only exam schedule
  styles/                    tokens → base → auth → layout → components → pages → print
```

## Things to replace later

- `utils/grading.js` → `GRADE_SCALE` is a guess; put the official table there.
- `public/brand-panel.jpg` → the login side image (cut from the mockup, has English text).
- `api/auth.js` and `data/store.js` → real backend calls.
