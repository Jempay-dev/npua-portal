import { useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { byId, instituteLabel } from "../../data/queries.js";
import { SelectFilter } from "./Filters.jsx";

// The filter chain every list starts with: (Ինստիտուտ →) Ամբիոն → Մասնագիտություն, then the page's own filters.
// Ինստիտուտ is shown only to the Ռեկտորատ (a դեկանատ already sees just its own ինստիտուտ).
// Each list only offers what fits the choice before it, and changing a choice clears the ones after it.
//
//   const place = usePlaceFilter(data);
//   rows.filter((g) => place.matchSpecialty(g.specialtyId))
//   <PlaceFilters place={place} />

export function usePlaceFilter(data, initial = {}) {
  const { isRector } = useAuth();
  const [instituteId, setInstituteId] = useState(initial.instituteId ?? "");
  const [departmentId, setDepartmentId] = useState(initial.departmentId ?? "");
  const [specialtyId, setSpecialtyId] = useState(initial.specialtyId ?? "");

  const departments = data.departments.filter((d) => !instituteId || d.instituteId === instituteId);
  const specialties = data.specialties.filter((s) =>
    departmentId ? s.departmentId === departmentId : departments.some((d) => d.id === s.departmentId)
  );

  const matchInstitute = (id) => !instituteId || id === instituteId;
  const matchDepartment = (id) =>
    (!departmentId || id === departmentId) && matchInstitute(byId(data.departments, id)?.instituteId);
  const matchSpecialty = (id) => (!specialtyId || id === specialtyId) && matchDepartment(byId(data.specialties, id)?.departmentId);

  return {
    showInstitute: isRector,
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
    matchInstitute,
    matchDepartment,
    matchSpecialty,
    clear: () => {
      setInstituteId("");
      setDepartmentId("");
      setSpecialtyId("");
    },
  };
}

/**
 * The selects for a usePlaceFilter() state.
 * withSpecialty: false for lists that have no specialty (users, ամբիոններ).
 * specialtyAllLabel: null when one specialty must always be chosen (Առարկաներ).
 */
export default function PlaceFilters({ place, withDepartment = true, withSpecialty = true, specialtyAllLabel = "Բոլոր մասնագիտությունները" }) {
  return (
    <>
      {place.showInstitute && (
        <SelectFilter
          label="Ինստիտուտ"
          value={place.instituteId}
          onChange={place.chooseInstitute}
          allLabel="Բոլոր ինստիտուտները"
          options={place.institutes.map((i) => ({ value: i.id, label: instituteLabel(i) }))}
        />
      )}
      {withDepartment && (
        <SelectFilter
          label="Ամբիոն"
          value={place.departmentId}
          onChange={place.chooseDepartment}
          allLabel="Բոլոր ամբիոնները"
          options={place.departments.map((d) => ({ value: d.id, label: d.name }))}
        />
      )}
      {withSpecialty && (
        <SelectFilter
          label="Մասնագիտություն"
          value={place.specialtyId}
          onChange={place.chooseSpecialty}
          allLabel={specialtyAllLabel}
          options={place.specialties.map((s) => ({ value: s.id, label: `${s.code} ${s.name}` }))}
        />
      )}
    </>
  );
}
