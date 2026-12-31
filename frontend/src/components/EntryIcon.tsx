import { ArrowRight, FileText, Mail, Phone } from 'lucide-react'
import type { Entry } from '../api/types'
import styles from './EntryIcon.module.css'

const KINDS = {
  call: { icon: Phone, label: 'Call' },
  email: { icon: Mail, label: 'Email' },
  note: { icon: FileText, label: 'Note' },
  stage_change: { icon: ArrowRight, label: 'Stage change' },
}

export function EntryIcon({ type }: { type: Entry['type'] }) {
  const { icon: Icon, label } = KINDS[type]
  return (
    <span className={styles.icon} data-type={type} role="img" aria-label={label} title={label}>
      <Icon size={15} aria-hidden />
    </span>
  )
}
