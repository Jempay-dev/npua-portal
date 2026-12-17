import { useState } from "react";
import { useCurrentUser } from "../../CurrentUser.jsx";
import { findById } from "../../data/lookups.js";
import { DropdownFilter } from "./Filters.jsx";

// The filter chain every list starts with: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն, then the page's own filters.
// Ինստիտուտ is shown only to the Ուսումնական մաս (a դեկանատ already sees just its own ինստիտուտ).
// Each list only offers what fits the choice before it, and changing a choice clears the ones after it.
//
//   const place = useStructureFilter(data);
//   rows.filter((g) => place.specialtyMatches(g.specialtyId))
//   <StructureFilters place={place} />

export function useStructureFilter(data, initial = {}) {
  const { isAcademicOffice } = useCurrentUser();
  const [instituteId, setInstituteId] = useState(initial.instituteId ?? "");
  const [departmentId, setDepartmentId] = useState(initial.departmentId ?? "");
  const [specialtyId, setSpecialtyId] = useState(initial.specialtyId ?? "");

  const departments = data.departments.filter((d) => !instituteId || d.instituteId === instituteId);
  const specialties = data.specialties.filter((s) =>
    departmentId ? s.departmentId === departmentId : departments.some((d) => d.id === s.departmentId),
  );

  const instituteMatches = (id) => !instituteId || id === instituteId;
  const departmentMatches = (id) =>
    (!departmentId || id === departmentId) && instituteMatches(findById(data.departments, id)?.instituteId);
  const specialtyMatches = (id) =>
    (!specialtyId || id === specialtyId) && departmentMatches(findById(data.specialties, id)?.departmentId);

  return {
    showInstitute: isAcademicOffice,
    institutes: data.institutes,
    departments,
    specialties,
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
 * The selects for a useStructureFilter() state.
 * withSpecialty: false for lists that have no specialty (users, ամբիոններ).
 * specialtyAllLabel: null when one specialty must always be chosen (Առարկաներ).
 */
export default function StructureFilters({
  place,
  withDepartment = true,
  withSpecialty = true,
  specialtyAllLabel = "Բոլոր մասնագիտությունները",
}) {
  return (
    <>
      {place.showInstitute && (
        <DropdownFilter
          label="Ինստիտուտ"
          value={place.instituteId}
          onChange={place.chooseInstitute}
          allLabel="Բոլոր ինստիտուտները"
          options={place.institutes.map((i) => ({ value: i.id, label: i.name }))}
        />
      )}
      {withDepartment && (
        <DropdownFilter
          label="Ամբիոն"
          value={place.departmentId}
          onChange={place.chooseDepartment}
          allLabel="Բոլոր ամբիոնները"
          options={place.departments.map((d) => ({ value: d.id, label: d.name }))}
        />
      )}
      {withSpecialty && (
        <DropdownFilter
          label="Մասնագիտություն"
          value={place.specialtyId}
          onChange={place.chooseSpecialty}
          allLabel={specialtyAllLabel}
          options={place.specialties.map((s) => ({ value: s.id, label: s.name }))}
        />
      )}
    </>
  );
}
