// Խմբեր: one colored card per group; the whole card opens the group's students.
// The դեկանատ adds / edits its ինստիտուտ's groups; the Ուսումնական մաս sees all of them, view only.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import { FilterBar, SearchBox, ToggleButtons } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { CalendarIcon, EditIcon, GroupIcon, PlusIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, newId, readDatabase, updateItem } from "../../data/database.js";
import {
  findById,
  departmentOfGroup,
  instituteShortNameOf,
  specialtyOfGroup,
  studentsOfGroup,
} from "../../data/lookups.js";
import { CURRENT_TERM, CURRENT_YEAR, DEGREE_LEVELS } from "../../data/constants.js";
import { studyYearLabel, groupStudyYear, semesterKey } from "../../helpers/semesters.js";
import { textMatches } from "../../helpers/format.js";

const CURRENT_SEMESTER = semesterKey(CURRENT_YEAR, CURRENT_TERM);

// Card header colors: one per specialty, taken in turn.
const SPECIALTY_COLORS = ["blue", "green", "purple", "teal"];

export default function GroupsPage() {
  const navigate = useNavigate();
  const data = useVisibleData();
  const { hasPermission, isAcademicOffice } = useCurrentUser();
  const canEdit = hasPermission("editStudyData");

  const [search, setSearch] = useState("");
  const structureFilter = useStructureFilter(data);
  const [level, setLevel] = useState("");
  const [studyYear, setStudyYear] = useState("");
  const [editing, setEditing] = useState(null); // null = form closed, a group (or a new one) = edit it

  const groups = data.groups.filter(
    (group) =>
      textMatches(group.code, search) &&
      structureFilter.specialtyMatches(group.specialtyId) &&
      (!level || group.level === level) &&
      (!studyYear || groupStudyYear(group, CURRENT_YEAR) === Number(studyYear)),
  );

  const fields = [
    { name: "code", label: "Խմբի կոդ", required: true },
    {
      name: "specialtyId",
      label: "Մասնագիտություն",
      type: "select",
      required: true,
      fullWidth: true,
      options: data.specialties.map((specialty) => ({ value: specialty.id, label: specialty.name })),
    },
    { name: "admissionYear", label: "Ընդունման տարի", type: "number", required: true },
  ];

  const save = (values) => {
    const code = values.code.trim();
    if (readDatabase().groups.some((other) => other.code === code && other.id !== editing.id)) {
      return alert("Այս կոդով խումբ արդեն կա։");
    }
    const group = { ...values, code, level: findById(data.specialties, values.specialtyId).level };
    if (editing.id) updateItem("groups", editing.id, group);
    else addItem("groups", { id: newId("g"), ...group });
    setEditing(null);
  };

  const openStudentsOf = (group) => navigate(`/students?group=${group.id}`);

  const clearFilters = () => {
    setSearch("");
    structureFilter.clear();
    setLevel("");
    setStudyYear("");
  };

  return (
    <>
      <PageTitle
        title="Խմբեր"
        subtitle={`${groups.length} խումբ`}
        buttons={
          canEdit && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setEditing({ admissionYear: Number(CURRENT_YEAR.slice(0, 4)) })}
            >
              <PlusIcon /> Ավելացնել խումբ
            </button>
          )
        }
      />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ խմբի կոդի (օր.՝ SS-211)" />
        <div className="filter-row">
          <StructureFilters filter={structureFilter} />
        </div>
        <div className="filter-row filter-row--end">
          <ToggleButtons
            label="Աստիճան"
            value={level}
            onChange={setLevel}
            options={[
              { value: "", label: "Բոլորը" },
              ...Object.entries(DEGREE_LEVELS).map(([value, degree]) => ({ value, label: degree.label })),
            ]}
          />
          <ToggleButtons
            label="Կուրս"
            value={studyYear}
            onChange={setStudyYear}
            options={[
              { value: "", label: "Բոլորը" },
              ...[1, 2, 3, 4].map((year) => ({
                value: String(year),
                label: studyYearLabel(year).replace(" կուրս", ""),
              })),
            ]}
          />
          <button type="button" className="link-btn" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <div className="group-grid">
        {groups.map((group) => {
          const specialty = specialtyOfGroup(data, group);
          const color = SPECIALTY_COLORS[data.specialties.indexOf(specialty) % SPECIALTY_COLORS.length] ?? "blue";
          const subjectCount = data.teachingAssignments.filter(
            (assignment) => assignment.groupId === group.id && assignment.semester === CURRENT_SEMESTER,
          ).length;
          return (
            // The whole card opens the group's students.
            <article
              key={group.id}
              className="group-card"
              role="link"
              tabIndex={0}
              onClick={() => openStudentsOf(group)}
              onKeyDown={(event) => event.key === "Enter" && openStudentsOf(group)}
            >
              <header className={`group-card__head group-card__head--${color}`}>
                <h2 className="group-card__code">{group.code}</h2>
                <p className="group-card__specialty">{specialty?.name}</p>
              </header>
              <div className="group-card__body">
                <p className="group-card__department">
                  {isAcademicOffice && `${instituteShortNameOf(data, departmentOfGroup(data, group))} · `}
                  {departmentOfGroup(data, group)?.name}
                </p>
                <div className="chips">
                  <span className="chip">{studyYearLabel(groupStudyYear(group, CURRENT_YEAR))}</span>
                  <span className="chip">{DEGREE_LEVELS[group.level].label}</span>
                  <span className="chip">Ընդ. {group.admissionYear}</span>
                </div>
              </div>
              <footer className="group-card__foot">
                <span>
                  <GroupIcon size={16} /> {studentsOfGroup(data, group.id).length} ուսանող
                </span>
                <span>
                  <CalendarIcon size={16} /> {subjectCount} առարկա
                </span>
                {canEdit && (
                  <button
                    type="button"
                    className="icon-btn"
                    title="Խմբագրել"
                    onClick={(event) => {
                      event.stopPropagation(); // don't also open the students list
                      setEditing(group);
                    }}
                    onKeyDown={(event) => event.stopPropagation()}
                  >
                    <EditIcon size={16} />
                  </button>
                )}
              </footer>
            </article>
          );
        })}
      </div>

      {groups.length === 0 && <p className="empty">Խմբեր չեն գտնվել</p>}

      {editing && (
        <FormDialog
          title={editing.id ? "Խմբագրել խումբը" : "Նոր խումբ"}
          fields={fields}
          initialValues={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
