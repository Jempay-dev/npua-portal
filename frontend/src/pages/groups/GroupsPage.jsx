// Խմբեր: one colored card per group; the whole card opens the group's students.
// The դեկանատ adds / edits its ինստիտուտ's groups; the Ուսումնական մաս sees all of them, view only.
// A group's Աստիճան comes from its specialty, and its Կուրս from its admission year.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../components/common/PageTitle.jsx";
import FormDialog from "../../components/common/FormDialog.jsx";
import LinkCard, { CardButtons } from "../../components/common/LinkCard.jsx";
import { EditButton } from "../../components/common/IconButtons.jsx";
import { FilterBar, SearchBox, DegreeLevelFilter, StudyYearFilter } from "../../components/common/Filters.jsx";
import StructureFilters, { useStructureFilter } from "../../components/common/StructureFilters.jsx";
import { CalendarIcon, GroupIcon, PlusIcon } from "../../components/common/Icons.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";
import { addItem, newId, readDatabase, updateItem } from "../../data/database.js";
import {
  departmentOfGroup,
  instituteShortNameOf,
  levelOfGroup,
  specialtyOfGroup,
  studentsOfGroup,
} from "../../data/lookups.js";
import { CURRENT_YEAR, DEGREE_LEVELS } from "../../data/constants.js";
import { CURRENT_SEMESTER, groupStudyYear, studyYearLabel } from "../../helpers/semesters.js";
import { textMatches } from "../../helpers/format.js";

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
      (!level || levelOfGroup(data, group) === level) &&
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
    const group = { ...values, code };
    if (editing.id) updateItem("groups", editing.id, group);
    else addItem("groups", { id: newId("g"), ...group });
    setEditing(null);
  };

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
              className="button button--main"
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
          <DegreeLevelFilter value={level} onChange={setLevel} />
          <StudyYearFilter value={studyYear} onChange={setStudyYear} />
          <button type="button" className="link-button" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <div className="link-card-grid">
        {groups.map((group) => {
          const specialty = specialtyOfGroup(data, group);
          const department = departmentOfGroup(data, group);
          const color = SPECIALTY_COLORS[data.specialties.indexOf(specialty) % SPECIALTY_COLORS.length] ?? "blue";
          const subjectCount = data.teachingAssignments.filter(
            (assignment) => assignment.groupId === group.id && assignment.semester === CURRENT_SEMESTER,
          ).length;
          return (
            <LinkCard
              key={group.id}
              color={color}
              title={group.code}
              subtitle={specialty?.name}
              onOpen={() => navigate(`/students?group=${group.id}`)}
              footer={
                <>
                  <span>
                    <GroupIcon size={16} /> {studentsOfGroup(data, group.id).length} ուսանող
                  </span>
                  <span>
                    <CalendarIcon size={16} /> {subjectCount} առարկա
                  </span>
                  {canEdit && (
                    <CardButtons>
                      <EditButton iconSize={16} onClick={() => setEditing(group)} />
                    </CardButtons>
                  )}
                </>
              }
            >
              <p className="link-card__text">
                {isAcademicOffice && `${instituteShortNameOf(data, department)} · `}
                {department?.name}
              </p>
              <div className="chips">
                <span className="chip">{studyYearLabel(groupStudyYear(group, CURRENT_YEAR))}</span>
                <span className="chip">{DEGREE_LEVELS[levelOfGroup(data, group)].label}</span>
                <span className="chip">Ընդ. {group.admissionYear}</span>
              </div>
            </LinkCard>
          );
        })}
      </div>

      {groups.length === 0 && <p className="empty-message">Խմբեր չեն գտնվել</p>}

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
