// A simple table, built from a list of columns.
//
//   columns: [{ key, label, render(row), className }]
//     key: a unique name; without `render` the cell shows row[key]
//     render(row): what the cell shows (text or JSX)
//   rows: the items, each with an `id`
//   emptyText: shown when there are no rows
//   onRowClick(row): makes every row clickable

import ScrollableTable from "./ScrollableTable.jsx";

export default function DataTable({ columns, rows, emptyText = "Տվյալներ չկան", onRowClick }) {
  return (
    <ScrollableTable>
      <table className="table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.className}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={columns.length} className="table__empty">
                {emptyText}
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <tr
              key={row.id}
              className={onRowClick ? "table__row--clickable" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} className={column.className}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollableTable>
  );
}
