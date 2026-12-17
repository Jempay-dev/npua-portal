// Builds the made-up demo database.
// A seeded random generator is used, so the data is the same on every reset.
//
// Structure: ինստիտուտ → ամբիոն → մասնագիտություն → խումբ → ուսանող.
// Everything belongs to exactly one ինստիտուտ: a subject is taught by an ամբիոն of the same
// ինստիտուտ, so each դեկանատ sees a complete, separate set of data.
//   i1 ՏՀՏԷ — the full demo (our ամբիոն d1 lives here)
//   i2 ԿՄՖ  — a small second ինստիտուտ, so the Ուսումնական մաս's lists show more than one
//   i3 ՄՏՀԴ — empty (no ամբիոններ, no դեկանատ yet), e.g. to try deleting an ինստիտուտ

import { ACADEMIC_YEARS, CURRENT_TERM, CURRENT_YEAR } from "./constants.js";
import { groupSemesterNumber, semesterKey } from "../helpers/semesters.js";

/* ------------------------------------------------------------------ */
/* Random helpers                                                      */
/* ------------------------------------------------------------------ */

function createRandom(seed) {
  return function random() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let random = createRandom(2026); // restarted in createDemoData() so every reset gives the same data
const pickOne = (list) => list[Math.floor(random() * list.length)];
const randomBetween = (min, max) => Math.floor(min + random() * (max - min + 1));
const keepBetween = (number, min, max) => Math.max(min, Math.min(max, number));
const randomDigits = (count) => Array.from({ length: count }, () => randomBetween(0, 9)).join("");

/* ------------------------------------------------------------------ */
/* Ինստիտուտներ, ամբիոններ, մասնագիտություններ                         */
/* ------------------------------------------------------------------ */

const INSTITUTES = [
  { id: "i1", shortName: "ՏՀՏԷ", name: "Տեղեկատվական և հաղորդակցական տեխնոլոգիաների ու էլեկտրոնիկայի ինստիտուտ" },
  { id: "i2", shortName: "ԿՄՖ", name: "Կիրառական մաթեմատիկայի և ֆիզիկայի ինստիտուտ" },
  { id: "i3", shortName: "ՄՏՀԴ", name: "Մեխանիկամեքենաշինական, տրանսպորտային համակարգերի և դիզայնի ինստիտուտ" },
];

// headId = the teacher who leads the ամբիոն (վարիչ).
const DEPARTMENTS = [
  { id: "d1", instituteId: "i1", name: "Ծրագրային ապահովման և կիբերանվտանգության ամբիոն", headId: "t1" },
  { id: "d2", instituteId: "i1", name: "Բարձրագույն մաթեմատիկայի ամբիոն", headId: "t6" },
  { id: "d3", instituteId: "i1", name: "Ֆիզիկայի ամբիոն", headId: "t8" },
  { id: "d4", instituteId: "i1", name: "Օտար լեզուների ամբիոն", headId: "t10" },
  { id: "d5", instituteId: "i1", name: "Համակարգչային համակարգերի և ցանցերի ամբիոն", headId: "t12" },
  { id: "d6", instituteId: "i2", name: "Ընդհանուր մաթեմատիկական կրթության ամբիոն", headId: "t15" },
  { id: "d7", instituteId: "i2", name: "Մասնագիտական մաթեմատիկական կրթության ամբիոն", headId: "t17" },
];

// departmentId = the ամբիոն that runs the specialty.
const SPECIALTIES = [
  {
    id: "sp1",
    name: "Ծրագրային ճարտարագիտություն",
    level: "bachelor",
    qualification: "Ինֆորմատիկայի բակալավր",
    departmentId: "d1",
  },
  {
    id: "sp2",
    name: "Տեղեկատվական անվտանգություն",
    level: "bachelor",
    qualification: "Ինֆորմատիկայի բակալավր",
    departmentId: "d1",
  },
  {
    id: "sp3",
    name: "Կիբերանվտանգություն",
    level: "master",
    qualification: "Ինֆորմատիկայի մագիստրոս",
    departmentId: "d1",
  },
  {
    id: "sp4",
    name: "Ինֆորմատիկա (համակարգչային գիտություն)",
    level: "bachelor",
    qualification: "Ինֆորմատիկայի բակալավր",
    departmentId: "d7",
  },
];

/* ------------------------------------------------------------------ */
/* Staff                                                               */
/* ------------------------------------------------------------------ */

const TEACHER_PERMISSIONS = ["enterGrades", "sendGradeSheet"];

// [id, lastName, firstName, middleName, departmentId, position, email]
const TEACHERS = [
  ["t1", "Հովհաննիսյան", "Ալեն", "Գագիկի", "d1", "Պրոֆեսոր", "head@polytech.am"],
  ["t2", "Ընկերյան", "Ընկեր", "Արմենի", "d1", "Դասախոս", "teacher@polytech.am"],
  ["t3", "Գրիգորյան", "Դավիթ", "Սամվելի", "d1", "Դոցենտ", "d.grigoryan@polytech.am"],
  ["t4", "Պողոսյան", "Անահիտ", "Ռոբերտի", "d1", "Ավագ դասախոս", "a.poghosyan@polytech.am"],
  ["t5", "Սահակյան", "Տիգրան", "Վահեի", "d1", "Ասիստենտ", "t.sahakyan@polytech.am"],
  ["t6", "Ավետիսյան", "Կարեն", "Հրաչյայի", "d2", "Պրոֆեսոր", "k.avetisyan@polytech.am"],
  ["t7", "Մկրտչյան", "Նարինե", "Աշոտի", "d2", "Դոցենտ", "n.mkrtchyan@polytech.am"],
  ["t8", "Խաչատրյան", "Սուրեն", "Վարդանի", "d3", "Պրոֆեսոր", "s.khachatryan@polytech.am"],
  ["t9", "Ղազարյան", "Մարինե", "Էդուարդի", "d3", "Դոցենտ", "m.ghazaryan@polytech.am"],
  ["t10", "Բաղդասարյան", "Լուսինե", "Կարոյի", "d4", "Դոցենտ", "l.baghdasaryan@polytech.am"],
  ["t11", "Հարությունյան", "Աննա", "Սերգեյի", "d4", "Ավագ դասախոս", "a.harutyunyan@polytech.am"],
  ["t12", "Վարդանյան", "Արթուր", "Մհերի", "d5", "Պրոֆեսոր", "a.vardanyan@polytech.am"],
  ["t13", "Եղիազարյան", "Գոռ", "Արտակի", "d5", "Դոցենտ", "g.yeghiazaryan@polytech.am"],
  // ԿՄՖ
  ["t15", "Մովսիսյան", "Արտակ", "Լևոնի", "d6", "Պրոֆեսոր", "a.movsisyan@polytech.am"],
  ["t16", "Սաֆարյան", "Գոհար", "Արամի", "d6", "Դոցենտ", "g.safaryan@polytech.am"],
  ["t17", "Ղարիբյան", "Վարդան", "Ռաֆիկի", "d7", "Պրոֆեսոր", "v.gharibyan@polytech.am"],
  ["t18", "Երիցյան", "Քնարիկ", "Սուրենի", "d7", "Դոցենտ", "k.yeritsyan@polytech.am"],
];

// A դեկանատ account belongs to one ինստիտուտ (instituteId). All permissions except the Քննատախտակ.
const DEANS_OFFICE_PERMISSIONS = ["approveGradeSheet", "editStudyData", "manageAccounts"];

const deansOfficeAccount = ({ id, instituteId, lastName, firstName, middleName, position, email, permissions }) => ({
  id,
  type: "deansOffice",
  instituteId,
  lastName,
  firstName,
  middleName,
  departmentId: null,
  position,
  email,
  password: "password123",
  isActive: true,
  activationCode: null,
  permissions,
});

function buildStaff() {
  const teachers = TEACHERS.map(([id, lastName, firstName, middleName, departmentId, position, email]) => ({
    id,
    type: "teacher",
    lastName,
    firstName,
    middleName,
    departmentId,
    position,
    email,
    password: "password123",
    isActive: true,
    activationCode: null,
    permissions: TEACHER_PERMISSIONS,
  }));

  return [
    // The Ուսումնական մաս: above every ինստիտուտ, no permissions list (its rights come from its type).
    {
      id: "u0",
      type: "academicOffice",
      lastName: "Ադմինյան",
      firstName: "Ադմին",
      middleName: "Վաչագանի",
      departmentId: null,
      position: "Ադմինիստրատոր",
      email: "admin@polytech.am",
      password: "password123",
      isActive: true,
      activationCode: null,
      permissions: [],
    },
    deansOfficeAccount({
      id: "u1",
      instituteId: "i1",
      lastName: "Ավետիսյան",
      firstName: "Վահե",
      middleName: "Հակոբի",
      position: "Դեկան",
      email: "dean@polytech.am",
      permissions: DEANS_OFFICE_PERMISSIONS,
    }),
    deansOfficeAccount({
      id: "u2",
      instituteId: "i1",
      lastName: "Թորոսյան",
      firstName: "Էլեն",
      middleName: "Գևորգի",
      position: "Մասնագետ",
      email: "secretary@polytech.am",
      permissions: ["editStudyData"],
    }),
    deansOfficeAccount({
      id: "u3",
      instituteId: "i2",
      lastName: "Ադամյան",
      firstName: "Հրանտ",
      middleName: "Մանվելի",
      position: "Դեկան",
      email: "dean2@polytech.am",
      permissions: DEANS_OFFICE_PERMISSIONS,
    }),
    ...teachers,
    // Not activated yet: try "Ակտիվացրեք ձեր հաշիվը" with new@polytech.am and the code 123456.
    {
      id: "t14",
      type: "teacher",
      lastName: "Դանիելյան",
      firstName: "Վահե",
      middleName: "Արսենի",
      departmentId: "d1",
      position: "Ասիստենտ",
      email: "new@polytech.am",
      password: null,
      isActive: false,
      activationCode: "123456",
      permissions: TEACHER_PERMISSIONS,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Subjects and study plans (ուսումնական պլան)                         */
/* ------------------------------------------------------------------ */

// One list per semester of study: [subject name, departmentId, credits, assessment]
const BACHELOR_PLAN = [
  [
    ["Բարձրագույն մաթեմատիկա 1", "d2", 6, "exam"],
    ["Ֆիզիկա 1", "d3", 5, "exam"],
    ["Ծրագրավորման հիմունքներ", "d1", 6, "exam"],
    ["Անգլերեն 1", "d4", 2, "passFail"],
  ],
  [
    ["Բարձրագույն մաթեմատիկա 2", "d2", 6, "exam"],
    ["Ֆիզիկա 2", "d3", 5, "exam"],
    ["Օբյեկտ կողմնորոշված ծրագրավորում", "d1", 6, "exam"],
    ["Անգլերեն 2", "d4", 2, "passFail"],
  ],
  [
    ["Դիսկրետ մաթեմատիկա", "d2", 5, "exam"],
    ["Տվյալների կառուցվածքներ և ալգորիթմներ", "d1", 6, "exam"],
    ["Համակարգչային ճարտարապետություն", "d5", 5, "exam"],
    ["Անգլերեն 3", "d4", 2, "passFail"],
  ],
  [
    ["Հավանականությունների տեսություն", "d2", 5, "exam"],
    ["Օպերացիոն համակարգերի հիմունքներ", "d1", 6, "exam"],
    ["Տվյալների բազաներ", "d1", 6, "exam"],
    ["Մասնագիտական անգլերեն", "d4", 2, "passFail"],
  ],
  [
    ["Համակարգչային ցանցեր", "d5", 6, "exam"],
    ["Վեբ ծրագրավորում", "d1", 6, "exam"],
    ["Կրիպտոգրաֆիայի հիմունքներ", "d1", 5, "exam"],
    ["Կուրսային աշխատանք 1", "d1", 2, "passFail"],
  ],
  [
    ["Ծրագրային ճարտարագիտություն", "d1", 6, "exam"],
    ["Տեղեկատվական անվտանգության հիմունքներ", "d1", 6, "exam"],
    ["Թվային մեթոդներ", "d2", 5, "exam"],
    ["Կուրսային աշխատանք 2", "d1", 2, "passFail"],
  ],
  [
    ["Բաշխված համակարգեր", "d5", 6, "exam"],
    ["Մեքենայական ուսուցում", "d1", 6, "exam"],
    ["Ցանցային անվտանգություն", "d1", 5, "exam"],
    ["Արտադրական պրակտիկա", "d1", 3, "passFail"],
  ],
  [
    ["Ծրագրային ապահովման թեստավորում", "d1", 6, "exam"],
    ["Ներթափանցման թեստավորում", "d1", 5, "exam"],
    ["Նախագծերի կառավարում", "d1", 4, "exam"],
    ["Նախադիպլոմային պրակտիկա", "d1", 3, "passFail"],
  ],
];

const MASTER_PLAN = [
  [
    ["Կիբերանվտանգության ժամանակակից մեթոդներ", "d1", 6, "exam"],
    ["Ալգորիթմների վերլուծություն", "d1", 6, "exam"],
    ["Գիտական հետազոտության մեթոդներ", "d2", 4, "exam"],
    ["Ակադեմիական անգլերեն", "d4", 2, "passFail"],
  ],
  [
    ["Անվտանգ ծրագրավորում", "d1", 6, "exam"],
    ["Թվային դատաբժշկություն", "d1", 6, "exam"],
    ["Ամպային համակարգերի անվտանգություն", "d5", 5, "exam"],
    ["Գիտահետազոտական աշխատանք", "d1", 3, "passFail"],
  ],
];

// The same subject can sit in another semester or have other credits in another specialty.
// Here: Տեղեկատվական անվտանգություն learns cryptography earlier and databases later.
const STUDY_PLAN_CHANGES = {
  sp2: {
    "Կրիպտոգրաֆիայի հիմունքներ": { semesterNumber: 4, credits: 6 },
    "Տվյալների բազաներ": { semesterNumber: 5, credits: 5 },
  },
};

// ԿՄՖ: taught only by its own ամբիոններ (d6, d7).
const INFORMATICS_PLAN = [
  [
    ["Մաթեմատիկական անալիզ 1", "d6", 6, "exam"],
    ["Գծային հանրահաշիվ", "d6", 5, "exam"],
    ["Ինֆորմատիկայի ներածություն", "d7", 4, "passFail"],
  ],
  [
    ["Մաթեմատիկական անալիզ 2", "d6", 6, "exam"],
    ["Անալիտիկ երկրաչափություն", "d6", 5, "exam"],
    ["Ծրագրավորում C++ լեզվով", "d7", 5, "exam"],
  ],
  [
    ["Դիֆերենցիալ հավասարումներ", "d6", 6, "exam"],
    ["Ալգորիթմների տեսություն", "d7", 5, "exam"],
    ["Կիրառական ծրագրավորում", "d7", 3, "passFail"],
  ],
  [
    ["Հավանականություն և վիճակագրություն", "d6", 6, "exam"],
    ["Թվային անալիզ", "d7", 5, "exam"],
    ["Տվյալների բազաների տեսություն", "d7", 4, "exam"],
  ],
  [
    ["Օպտիմիզացման մեթոդներ", "d7", 6, "exam"],
    ["Մաթեմատիկական տրամաբանություն", "d6", 5, "exam"],
    ["Կուրսային նախագիծ", "d7", 3, "passFail"],
  ],
  [
    ["Մաթեմատիկական մոդելավորում", "d7", 6, "exam"],
    ["Կոմպիլյատորների տեսություն", "d7", 5, "exam"],
    ["Ֆունկցիոնալ անալիզ", "d6", 4, "exam"],
  ],
  [
    ["Արհեստական բանականության հիմունքներ", "d7", 6, "exam"],
    ["Զուգահեռ հաշվարկներ", "d7", 5, "exam"],
    ["Ուսումնական պրակտիկա", "d7", 3, "passFail"],
  ],
  [
    ["Տվյալների վերլուծություն", "d7", 6, "exam"],
    ["Գրաֆների տեսություն", "d6", 5, "exam"],
    ["Ավարտական պրակտիկա", "d7", 3, "passFail"],
  ],
];

const STUDY_PLANS = { sp1: BACHELOR_PLAN, sp2: BACHELOR_PLAN, sp3: MASTER_PLAN, sp4: INFORMATICS_PLAN };

function buildSubjectsAndStudyPlan() {
  const subjects = [];
  const studyPlan = [];

  // The same subject (name + ամբիոն) is shared by every specialty that studies it.
  const subjectIdFor = (name, departmentId) => {
    let subject = subjects.find((existing) => existing.name === name && existing.departmentId === departmentId);
    if (!subject) {
      subject = { id: `s${subjects.length + 1}`, name, departmentId };
      subjects.push(subject);
    }
    return subject.id;
  };

  for (const [specialtyId, plan] of Object.entries(STUDY_PLANS)) {
    plan.forEach((semesterSubjects, index) => {
      for (const [name, departmentId, credits, assessment] of semesterSubjects) {
        studyPlan.push({
          id: `p${studyPlan.length + 1}`,
          specialtyId,
          subjectId: subjectIdFor(name, departmentId),
          semesterNumber: index + 1,
          credits,
          assessment,
          ...STUDY_PLAN_CHANGES[specialtyId]?.[name],
        });
      }
    });
  }
  return { subjects, studyPlan };
}

/* ------------------------------------------------------------------ */
/* Groups and students                                                 */
/* ------------------------------------------------------------------ */

// studentCount is only used here, to make that many students.
const GROUPS = [
  { id: "g1", code: "SS-111", specialtyId: "sp1", admissionYear: 2026, studentCount: 14 },
  { id: "g2", code: "SS-211", specialtyId: "sp1", admissionYear: 2025, studentCount: 13 },
  { id: "g3", code: "SS-311", specialtyId: "sp1", admissionYear: 2024, studentCount: 12 },
  { id: "g4", code: "SS-411", specialtyId: "sp1", admissionYear: 2023, studentCount: 12 },
  { id: "g5", code: "ՏԱ-211", specialtyId: "sp2", admissionYear: 2025, studentCount: 11 },
  { id: "g6", code: "ՏԱ-311", specialtyId: "sp2", admissionYear: 2024, studentCount: 12 },
  { id: "g7", code: "ԿԱ-Մ11", specialtyId: "sp3", admissionYear: 2026, studentCount: 9 },
  { id: "g8", code: "ԻՆ-211", specialtyId: "sp4", admissionYear: 2025, studentCount: 10 },
  { id: "g9", code: "ԻՆ-311", specialtyId: "sp4", admissionYear: 2024, studentCount: 9 },
];

const MALE_NAMES = [
  "Արամ",
  "Դավիթ",
  "Տիգրան",
  "Արմեն",
  "Գոռ",
  "Նարեկ",
  "Հայկ",
  "Սամվել",
  "Վահե",
  "Էրիկ",
  "Մհեր",
  "Արթուր",
  "Լևոն",
  "Ռուբեն",
  "Կարեն",
  "Սևակ",
  "Արսեն",
  "Գևորգ",
  "Միքայել",
  "Հովհաննես",
];
const FEMALE_NAMES = [
  "Անի",
  "Մարիամ",
  "Լիլիթ",
  "Նարե",
  "Էլեն",
  "Սոնա",
  "Աննա",
  "Մանե",
  "Լուսինե",
  "Արփի",
  "Մերի",
  "Տաթև",
  "Գայանե",
  "Հասմիկ",
  "Միլենա",
  "Ռուզաննա",
  "Նունե",
  "Աստղիկ",
  "Սյուզաննա",
  "Ինեսա",
];
const SURNAMES = [
  "Աբրահամյան",
  "Ալեքսանյան",
  "Աղաջանյան",
  "Բաբայան",
  "Գալստյան",
  "Գասպարյան",
  "Դալլաքյան",
  "Եսայան",
  "Զաքարյան",
  "Թադևոսյան",
  "Իսահակյան",
  "Լալայան",
  "Խաչիկյան",
  "Կարապետյան",
  "Համբարձումյան",
  "Հակոբյան",
  "Ղուկասյան",
  "Մանուկյան",
  "Մելքոնյան",
  "Միրզոյան",
  "Նազարյան",
  "Ներսիսյան",
  "Շահինյան",
  "Չոբանյան",
  "Պետրոսյան",
  "Ջհանգիրյան",
  "Ռոստոմյան",
  "Սիմոնյան",
  "Ստեփանյան",
  "Տոնոյան",
  "Փաշինյան",
  "Քոչարյան",
  "Օհանյան",
  "Ֆարմանյան",
];
const ADDRESSES = [
  "ք. Երևան, Կոմիտասի պող.",
  "ք. Երևան, Բաղրամյան պող.",
  "ք. Երևան, Արշակունյաց պող.",
  "ք. Երևան, Մաշտոցի պող.",
  "ք. Երևան, Դավթաշեն, 2-րդ թաղ.",
  "Կոտայքի մարզ, ք. Աբովյան, Նոր թաղ.",
  "Արարատի մարզ, ք. Արտաշատ, Օգոստոսի 23 փ.",
  "Արմավիրի մարզ, ք. Էջմիածին, Մաշտոցի փ.",
  "Շիրակի մարզ, ք. Գյումրի, Ռիժկովի փ.",
];

const twoDigits = (number) => String(number).padStart(2, "0");

function buildStudents(groups) {
  const students = [];
  for (const group of groups) {
    for (let count = 0; count < group.studentCount; count++) {
      const gender = random() < 0.55 ? "male" : "female";
      const firstName = pickOne(gender === "male" ? MALE_NAMES : FEMALE_NAMES);
      const birthYear = group.admissionYear - (group.level === "master" ? 22 : 18) + randomBetween(-1, 0);
      // The passport number also gives the demo student's email.
      const passport = `${pickOne(["AL", "AS", "AV", "AN"])}0${randomDigits(6)}`;

      students.push({
        id: `st${students.length + 1}`,
        groupId: group.id,
        lastName: pickOne(SURNAMES),
        firstName,
        middleName: `${pickOne(MALE_NAMES)}ի`,
        gender,
        birthDate: `${birthYear}-${twoDigits(randomBetween(1, 12))}-${twoDigits(randomBetween(1, 28))}`,
        admissionDate: `${group.admissionYear}-09-${randomBetween(10, 15)}`,
        admissionOrder: `01-05/${randomBetween(1900, 3400)}`,
        funding: random() < 0.45 ? "state" : "paid",
        email: `${passport.toLowerCase()}@polytech.am`,
        passport,
        phone: `+374 9${randomBetween(1, 9)} ${randomDigits(6)}`,
        address: `${pickOne(ADDRESSES)} ${randomBetween(1, 120)}`,
        admissionScore: Number((55 + random() * 40).toFixed(2)),
      });
    }
  }
  return students.sort((first, second) => first.lastName.localeCompare(second.lastName, "hy"));
}

/** One ready-to-use student account (first student of SS-311). */
function buildDemoStudentAccount(students) {
  const student = students.find((candidate) => candidate.groupId === "g3");
  student.email = "student@polytech.am";
  // Fixed demo name; keep the list in alphabetical order after renaming.
  Object.assign(student, { lastName: "Մանասյան", firstName: "Անրի", gender: "male" });
  students.sort((first, second) => first.lastName.localeCompare(second.lastName, "hy"));
  return {
    id: "us1",
    type: "student",
    studentId: student.id,
    lastName: student.lastName,
    firstName: student.firstName,
    middleName: student.middleName,
    departmentId: null,
    position: "Ուսանող",
    email: student.email,
    password: "password123",
    isActive: true,
    activationCode: null,
    permissions: [],
  };
}

/* ------------------------------------------------------------------ */
/* Teaching (teacher ↔ subject ↔ group) and grade sheets              */
/* ------------------------------------------------------------------ */

// Subjects where the whole ամբիոն (Հանձնաժողով) is responsible.
const COMMISSION_SUBJECTS = ["Ցանցային անվտանգություն", "Արտադրական պրակտիկա", "Նախադիպլոմային պրակտիկա"];

function allSemesterKeys() {
  const keys = [];
  for (const year of ACADEMIC_YEARS) {
    for (const term of [1, 2]) {
      keys.push(semesterKey(year, term));
      if (year === CURRENT_YEAR && term === CURRENT_TERM) return keys;
    }
  }
  return keys;
}

/** Made-up grades of one student; a stronger student (higher ability) gets higher marks. */
function makeGrades(assessment, ability, withFinalExam) {
  if (assessment === "passFail") {
    return withFinalExam ? { hasPassed: ability + random() * 0.3 > 0.55 } : {};
  }
  const score = (max) => keepBetween(Math.round(max * (ability + (random() - 0.5) * 0.3)), 0, max);
  return { midterm1: score(20), midterm2: score(20), finalExam: withFinalExam ? score(60) : null };
}

function buildTeachingAndGradeSheets({ groups, students, subjects, studyPlan, users }) {
  const teachingAssignments = [];
  const gradeSheets = [];
  const currentSemester = semesterKey(CURRENT_YEAR, CURRENT_TERM);
  const teachersOf = (departmentId) => users.filter((user) => user.departmentId === departmentId && user.isActive);
  const nextTeacher = {}; // teachers of each ամբիոն take turns, so everyone gets some work

  // Each student gets a fixed "ability" so their grades look consistent.
  const ability = Object.fromEntries(students.map((student) => [student.id, 0.38 + random() * 0.62]));

  for (const group of groups) {
    const groupStudents = students.filter((student) => student.groupId === group.id);

    for (const semester of allSemesterKeys()) {
      const semesterNumber = groupSemesterNumber(group, semester);
      if (semesterNumber < 1) continue;
      const isCurrent = semester === currentSemester;
      const planRows = studyPlan.filter(
        (row) => row.specialtyId === group.specialtyId && row.semesterNumber === semesterNumber,
      );

      for (const planRow of planRows) {
        const subject = subjects.find((candidate) => candidate.id === planRow.subjectId);
        const teachers = teachersOf(subject.departmentId);
        const turn = (nextTeacher[subject.departmentId] ?? 0) % teachers.length;
        nextTeacher[subject.departmentId] = turn + 1;
        const lecturer = teachers[turn];
        const labTeacher =
          subject.departmentId === "d1" && planRow.assessment === "exam"
            ? teachers[(turn + 1) % teachers.length]
            : null;

        const teachingAssignment = {
          id: `a${teachingAssignments.length + 1}`,
          semester,
          groupId: group.id,
          subjectId: subject.id,
          lecturerId: lecturer.id,
          labTeacherId: labTeacher?.id ?? null,
          responsibleTeacherIds: [lecturer.id],
          byCommission: COMMISSION_SUBJECTS.includes(subject.name),
        };
        teachingAssignments.push(teachingAssignment);

        // Past semesters are approved and signed. In the current one some sheets
        // are already moving through the review steps, the rest are drafts.
        let status = "approved";
        if (isCurrent) {
          if (group.code === "SS-411") status = "deansOfficeReview";
          else if (group.code === "SS-311" && subject.departmentId === "d1") status = "headReview";
          else status = "draft";
        }

        gradeSheets.push({
          id: `sh${gradeSheets.length + 1}`,
          teachingAssignmentId: teachingAssignment.id,
          status,
          signature:
            status === "approved"
              ? { ...SIGNERS[instituteOfSpecialty(group.specialtyId)], signedAt: signingTime(semester) }
              : null,
          gradesByStudent: Object.fromEntries(
            groupStudents.map((student) => [
              student.id,
              makeGrades(planRow.assessment, ability[student.id], status !== "draft"),
            ]),
          ),
        });
      }
    }
  }
  return { teachingAssignments, gradeSheets };
}

// Who signed the past sheets: the դեկան of the group's ինստիտուտ.
const SIGNERS = {
  i1: { userId: "u1", name: "Ավետիսյան Վահե" },
  i2: { userId: "u3", name: "Ադամյան Հրանտ" },
};

const instituteOfSpecialty = (specialtyId) => {
  const specialty = SPECIALTIES.find((candidate) => candidate.id === specialtyId);
  return DEPARTMENTS.find((department) => department.id === specialty.departmentId).instituteId;
};

/** A believable signing time: the end of the semester's exam session. */
function signingTime(semester) {
  const [year, term] = semester.split("/");
  const date = term === "1" ? `${year.slice(5)}-02-05` : `${year.slice(5)}-07-10`;
  return `${date}T14:30:00`;
}

/* ------------------------------------------------------------------ */
/* Rooms                                                               */
/* ------------------------------------------------------------------ */

// Rooms are added by the Ուսումնական մաս for one ինստիտուտ, or for the whole university (instituteId null).
// The դեկանատ may then give an ինստիտուտ room to one of its ամբիոններ (departmentId; null = shared in the ինստիտուտ).
// [name, seats, instituteId, departmentId, hasProjector, hasComputer]
const ROOMS = [
  ["5404", 40, "i1", "d1", true, false],
  ["5801", 60, "i1", "d1", true, true],
  ["2445", 30, "i1", "d1", false, true],
  ["5602", 50, "i1", "d1", true, true],
  ["2234", 25, "i1", "d2", false, false],
  ["2259", 30, "i1", "d2", true, false],
  ["2142", 24, "i1", "d3", true, false],
  ["2441", 35, "i1", "d5", true, true],
  ["5110", 45, "i1", null, true, false],
  ["8204", 30, "i2", "d7", true, true],
  ["8310", 40, "i2", null, true, false],
  ["1104", 80, null, null, true, false],
  ["Ընթերցասրահ", 120, null, null, false, false],
].map(([name, seats, instituteId, departmentId, hasProjector, hasComputer], index) => ({
  id: `r${index + 1}`,
  name,
  seats,
  instituteId,
  departmentId,
  hasProjector,
  hasComputer,
}));

/* ------------------------------------------------------------------ */

export function createDemoData() {
  random = createRandom(2026);

  const groups = GROUPS.map((group) => ({
    ...group,
    level: SPECIALTIES.find((specialty) => specialty.id === group.specialtyId).level,
  }));
  const staff = buildStaff();
  const { subjects, studyPlan } = buildSubjectsAndStudyPlan();
  const students = buildStudents(groups);
  const users = [...staff, buildDemoStudentAccount(students)];
  const { teachingAssignments, gradeSheets } = buildTeachingAndGradeSheets({
    groups,
    students,
    subjects,
    studyPlan,
    users,
  });

  return {
    institutes: INSTITUTES,
    departments: DEPARTMENTS,
    specialties: SPECIALTIES,
    users,
    subjects,
    studyPlan,
    // studentCount and level were only needed above (a group's level comes from its specialty, see levelOfGroup)
    groups: groups.map(({ studentCount, level, ...group }) => group),
    students,
    rooms: ROOMS,
    teachingAssignments,
    gradeSheets,
    examSchedule: {
      settings: {
        firstDay: "2027-01-11",
        lastDay: "2027-02-05",
        minDaysBetweenExams: 3,
        dayStartsAt: "09:30",
        dayEndsAt: "15:00",
      },
      exams: [],
      notPlaced: [],
      isPublished: false,
    },
  };
}
