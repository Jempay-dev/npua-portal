// The filter chain most lists start with: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն, then the page's own filters.
// It follows the university's structure, hence the name.
// Ինստիտուտ is shown only to the Ուսումնական մաս (a դեկանատ already sees just its own ինստիտուտ).
// Each dropdown only offers what fits the choice before it, and changing a choice clears the ones after it.
//
//   const structureFilter = useStructureFilter(data);
//   const groups = data.groups.filter((group) => structureFilter.specialtyMatches(group.specialtyId));
//   <StructureFilters filter={structureFilter} />

import { useState } from "react";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { findById } from "../../data/lookups.js";
import { DropdownFilter } from "./Filters.jsx";

export function useStructureFilter(data) {
  const { isAcademicOffice } = useCurrentUser();
  const [instituteId, setInstituteId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [specialtyId, setSpecialtyId] = useState("");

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

  return {
    showInstitute: isAcademicOffice,
    instituteChoices: data.institutes,
    departmentChoices,
    specialtyChoices,
    instituteId,
    departmentId,
    specialtyId,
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
    instituteMatches,
    departmentMatches,
    specialtyMatches,
    clear: () => {
      setInstituteId("");
      setDepartmentId("");
      setSpecialtyId("");
    },
  };
}

/**
 * The dropdowns of a useStructureFilter().
 * showSpecialty: false for lists that have no specialty (users, ամբիոններ).
 * allSpecialtiesLabel: null when one specialty must always be chosen (Առարկաներ).
 */
export default function StructureFilters({
  filter,
  showDepartment = true,
  showSpecialty = true,
  allSpecialtiesLabel = "Բոլոր մասնագիտությունները",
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
    </>
  );
}
