// Դասասենյակներ of the ամբիոնի վարիչ: the rooms (լսարաններ) that belong to their ամբիոն.
// View only — rooms are added by the Ուսումնական մաս and given to an ամբիոն by the դեկանատ.
// Shared rooms are not listed here.

import { useState } from "react";
import PageTitle from "../../components/common/PageTitle.jsx";
import DataTable from "../../components/common/DataTable.jsx";
import { roomTableColumns, roomMatchesFilters } from "./roomTable.jsx";
import { FilterBar, NumberFilter, SearchBox } from "../../components/common/Filters.jsx";
import { useCurrentUser, useVisibleData } from "../../CurrentUser.jsx";

export default function DepartmentRoomsPage() {
  const data = useVisibleData();
  const { ledDepartment } = useCurrentUser();
  const [search, setSearch] = useState("");
  const [minSeats, setMinSeats] = useState("");
  const [maxSeats, setMaxSeats] = useState("");

  const departmentRooms = data.rooms.filter((room) => room.departmentId === ledDepartment.id);
  const rooms = departmentRooms.filter((room) => roomMatchesFilters(room, search, minSeats, maxSeats));

  const clearFilters = () => {
    setSearch("");
    setMinSeats("");
    setMaxSeats("");
  };

  return (
    <>
      <PageTitle title="Դասասենյակներ" subtitle={`${ledDepartment.name} · ${departmentRooms.length} լսարան`} />

      <FilterBar>
        <SearchBox value={search} onChange={setSearch} placeholder="Որոնել ըստ լսարանի համարի" />
        <div className="filter-row">
          <NumberFilter label="Նվազագույն տեղեր" value={minSeats} onChange={setMinSeats} placeholder="օր.՝ 40" />
          <NumberFilter label="Առավելագույն տեղեր" value={maxSeats} onChange={setMaxSeats} placeholder="օր.՝ 100" />
        </div>
        <div className="filter-row--end">
          <button type="button" className="link-button" onClick={clearFilters}>
            Մաքրել զտիչները
          </button>
        </div>
      </FilterBar>

      <section className="card card--no-padding">
        <DataTable
          columns={roomTableColumns(data, { showDepartment: false })}
          rows={rooms}
          emptyText="Լսարաններ չեն գտնվել"
        />
      </section>
    </>
  );
}
