import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronsUpDown, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState, type ReactNode } from 'react'
import styles from './DataTable.module.css'
import { useGrowingList } from './GrowingList'
import { Empty } from './States'

export interface TableColumn<T> {
  id: string
  header: string
  /** What the column sorts by. Text is also what the search looks in. */
  value: (row: T) => string | number | null
  /** What to show, when it isn't simply the value. */
  cell?: (row: T) => ReactNode
  /** What the search looks in, when it isn't the value. */
  searchText?: (row: T) => string
  align?: 'right'
  /** The column's share of the table, in percent. The buttons at the end take what's left over. */
  width: number
}

interface DataTableProps<T> {
  /** Names the table, such as "Deals". */
  label: string
  columns: TableColumn<T>[]
  rows: T[]
  onOpen: (row: T) => void
  /** The buttons at the end of each row. */
  actions: (row: T) => ReactNode
  /** Shown when there are no records at all. */
  empty: ReactNode
  /** More ways to narrow the rows, beside the search box. */
  filters?: ReactNode
}

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const { compare } = new Intl.Collator('en', { sensitivity: 'base', numeric: true })

/** Shown in full on hover, in case the column is too narrow for it. */
function textOf<T>(column: TableColumn<T>, row: T): string | undefined {
  const value = column.value(row)
  return typeof value === 'string' && !column.cell ? value : undefined
}

export function DataTable<T extends { id: number }>(props: DataTableProps<T>) {
  const { label, columns, rows, onOpen, actions, empty, filters } = props
  const [search, setSearch] = useState('')
  // Typing stays quick in a long table: the rows catch up when they can.
  const query = useDeferredValue(search.trim().toLowerCase())

  const definitions = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        header: column.header,
        // Blanks are left undefined, which sorts last in both directions.
        accessorFn: (row: T) => column.value(row) ?? undefined,
        sortUndefined: 'last' as const,
        sortDescFirst: false,
        sortFn: (a, b) => {
          const [first, second] = [column.value(a.original)!, column.value(b.original)!]
          return typeof first === 'string' ? compare(first, String(second)) : first - Number(second)
        },
      })),
    [columns],
  )
  const searchTexts = useMemo(
    () =>
      new Map(
        columns.map((column) => [
          column.id,
          column.searchText ??
            ((row: T) => {
              const value = column.value(row)
              return typeof value === 'string' ? value : ''
            }),
        ]),
      ),
    [columns],
  )

  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    getRowId: (row) => String(row.id),
    state: { globalFilter: query },
    enableSortingRemoval: false,
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, columnId, text: string) =>
      searchTexts.get(columnId)!(row.original).toLowerCase().includes(text),
  })
  const visible = table.getRowModel().rows
  const [sorted] = table.state.sorting
  const { limit, end } = useGrowingList(visible.length, `${query} ${sorted?.id} ${sorted?.desc}`)

  return (
    <section className={styles.panel} aria-label={label}>
      <div className={styles.tools}>
        <label className={styles.search}>
          <Search size={15} aria-hidden />
          <input
            type="search"
            placeholder={`Search ${label.toLowerCase()}`}
            aria-label={`Search ${label.toLowerCase()}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        {filters}
      </div>

      <table className={styles.table}>
        <colgroup>
          {columns.map((column) => (
            <col key={column.id} style={{ width: `${column.width}%` }} />
          ))}
          <col />
        </colgroup>
        <thead>
          <tr>
            {table.getHeaderGroups()[0]!.headers.map((header, index) => {
              const sorted = header.column.getIsSorted()
              const Arrow = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ChevronsUpDown
              return (
                <th
                  key={header.id}
                  className={columns[index]!.align && styles.right}
                  aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  <button
                    type="button"
                    className={sorted ? styles.sorted : undefined}
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {columns[index]!.header}
                    <Arrow size={13} aria-hidden />
                  </button>
                </th>
              )
            })}
            <th className={styles.actionsHead}>
              <span>Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visible.slice(0, limit).map(({ id, original }) => (
            <tr key={id} onClick={() => onOpen(original)}>
              {columns.map((column) => (
                <td key={column.id} className={column.align && styles.right} title={textOf(column, original)}>
                  {column.cell ? column.cell(original) : column.value(original)}
                </td>
              ))}
              <td className={styles.actions} onClick={(event) => event.stopPropagation()}>
                {actions(original)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {end}
      {visible.length === 0 && (
        <Empty>{query ? `Nothing matches "${search.trim()}".` : empty}</Empty>
      )}
    </section>
  )
}
