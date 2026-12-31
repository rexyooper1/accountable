import { useParams } from 'react-router'

/** The id in the page's address. An address that isn't a number gives 0, which no record has. */
export function useRecordId(): number {
  const { id } = useParams()
  return /^\d+$/.test(id ?? '') ? Number(id) : 0
}
