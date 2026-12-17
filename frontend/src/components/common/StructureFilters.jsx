// The filter chain most lists start with: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն (→ Խումբ), then the page's
// own filters. It follows the university's structure, hence the name.
// Ինստիտուտ is shown only to the Ուսումնական մաս (a դեկանատ already sees just its own ինստիտուտ).
// Each dropdown only offers what fits the choices before it, and changing a choice clears the ones after it.
// A chosen group that no longer fits the choices above it counts as "all groups".
//
//   const structureFilter = useStructureFilter(data);
//   const students = data.students.filter((student) => structureFilter.groupMatches(student.groupId));
//   <StructureFilters filter={structureFilter} showGroup />
//
// Options of useStructureFilter: initialGroupId (start on one group), extraGroupTest(group) (e.g. the կուրս).

import { useState } from "react";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { findById } from "../../data/lookups.js";
import { DropdownFilter } from "./Filters.jsx";

export function useStructureFilter(data, { initialGroupId = "", extraGroupTest = () => true } = {}) {
  const { isAcademicOffice } = useCurrentUser();
  const [instituteId, setInstituteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [specialtyId, setSpecialtyId] = useState("");
  const [groupId, setGroupId] = useState(initialGroupId);

  const departmentChoices = data.departments.filter(
    (department) => !instituteId || department.instituteId === instituteId,
  );
  const specialtyChoices = data.specialties.filter((specialty) =>
    departmentId
      ? specialty.departmentId === departmentId
      : departmentChoices.some((department) => department.id === specialty.departmentId),
  );

  const instituteMatches = (id) => !instituteId || id === instituteId;
  const departmentMatches = (id) =>
    (!departmentId || id === departmentId) && instituteMatches(findById(data.departments, id)?.instituteId);
  const specialtyMatches = (id) =>
    (!specialtyId || id === specialtyId) && departmentMatches(findById(data.specialties, id)?.departmentId);

  const groupChoices = data.groups.filter((group) => specialtyMatches(group.specialtyId) && extraGroupTest(group));
  const selectedGroupId = groupChoices.some((group) => group.id === groupId) ? groupId : "";
  const groupMatches = (id) =>
    groupChoices.some((group) => group.id === id) && (!selectedGroupId || id === selectedGroupId);

  return {
    showInstitute: isAcademicOffice,
    instituteChoices: data.institutes,
    departmentChoices,
    specialtyChoices,
    groupChoices,
    instituteId,
    departmentId,
    specialtyId,
    groupId: selectedGroupId,
    chooseInstitute: (id) => {
      setInstituteId(id);
      setDepartmentId("");
      setSpecialtyId("");
    },
    chooseDepartment: (id) => {
      setDepartmentId(id);
      setSpecialtyId("");
    },
    chooseSpecialty: setSpecialtyId,
    chooseGroup: setGroupId,
    instituteMatches,
    departmentMatches,
    specialtyMatches,
    groupMatches,
    clear: () => {
      setInstituteId("");
      setDepartmentId("");
      setSpecialtyId("");
      setGroupId("");
    },
  };
}

/**
 * The dropdowns of a useStructureFilter().
 * showSpecialty: false for lists that have no specialty (users, ամբիոններ).
 * allSpecialtiesLabel: null when one specialty must always be chosen (Առարկաներ).
 * showGroup: adds the Խումբ dropdown at the end.
 */
export default function StructureFilters({
  filter,
  showDepartment = true,
  showSpecialty = true,
  allSpecialtiesLabel = "Բոլոր մասնագիտությունները",
  showGroup = false,
}) {
  return (
    <>
      {filter.showInstitute && (
        <DropdownFilter
          label="Ինստիտուտ"
          value={filter.instituteId}
          onChange={filter.chooseInstitute}
          allOptionLabel="Բոլոր ինստիտուտները"
          options={filter.instituteChoices.map((institute) => ({ value: institute.id, label: institute.name }))}
        />
      )}
      {showDepartment && (
        <DropdownFilter
          label="Ամբիոն"
          value={filter.departmentId}
          onChange={filter.chooseDepartment}
          allOptionLabel="Բոլոր ամբիոնները"
          options={filter.departmentChoices.map((department) => ({ value: department.id, label: department.name }))}
        />
      )}
      {showSpecialty && (
        <DropdownFilter
          label="Մասնագիտություն"
          value={filter.specialtyId}
          onChange={filter.chooseSpecialty}
          allOptionLabel={allSpecialtiesLabel}
          options={filter.specialtyChoices.map((specialty) => ({ value: specialty.id, label: specialty.name }))}
        />
      )}
      {showGroup && (
        <DropdownFilter
          label="Խումբ"
          value={filter.groupId}
          onChange={filter.chooseGroup}
          allOptionLabel="Բոլոր խմբերը"
          options={filter.groupChoices.map((group) => ({ value: group.id, label: group.code }))}
        />
      )}
    </>
  );
}
