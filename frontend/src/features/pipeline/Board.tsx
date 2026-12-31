import {
  defaultDropAnimationSideEffects,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Plus } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import type { Deal, Stage } from '../../api/types'
import { applyMove, column, totals, type Move, type Totals } from '../../lib/board'
import { useGrowingList } from '../../components/GrowingList'
import { today } from '../../lib/dates'
import { money } from '../../lib/money'
import { isOpen, stageLabel, STAGES } from '../../lib/stages'
import styles from './Board.module.css'
import { DealCard } from './DealCard'
import { collisionsFor, isColumn, keyboardStepsFor } from './dragging'

interface BoardProps {
  deals: Deal[]
  onMove: (move: Move) => void
  onAdd: (stage: Stage) => void
}

export function Board({ deals, onMove, onAdd }: BoardProps) {
  // Where the card being dragged is now. It shows there while it's held, but nothing is saved, and
  // no total changes, until it's dropped.
  const [held, setHeld] = useState<Move>()
  const shown = useMemo(() => (held ? applyMove(deals, held, today()) : deals), [deals, held])
  const collisions = useMemo(() => collisionsFor(shown), [shown])
  const latest = useRef(shown)
  useLayoutEffect(() => {
    latest.current = shown
  }, [shown])
  const keyboardSteps = useMemo(() => keyboardStepsFor(() => latest.current), [])
  const sensors = useSensors(
    // A few pixels of movement make it a drag, so that a plain click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardSteps,
      keyboardCodes: { start: ['Space'], end: ['Space'], cancel: ['Escape'] },
    }),
  )

  const placeOf = (id: UniqueIdentifier): Move => {
    const { stage, position } = shown.find((deal) => deal.id === id)!
    return { id: Number(id), stage, index: position }
  }

  /** Crossing into another column makes room for the card there. */
  function onDragOver({ active, over, collisions: found }: DragOverEvent) {
    if (!over) return
    const { stage, index } = isColumn(over.id) ? { stage: over.id, index: 0 } : placeOf(over.id)
    if (stage !== placeOf(active.id).stage) {
      setHeld({ id: Number(active.id), stage, index: found?.[0]?.data?.index ?? index })
    }
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    setHeld(undefined)
    if (!over) return
    const { stage, index } = placeOf(isColumn(over.id) ? active.id : over.id)
    const from = deals.find((deal) => deal.id === active.id)!
    if (stage !== from.stage || index !== from.position) onMove({ id: from.id, stage, index })
  }

  const heldDeal = held && deals.find((deal) => deal.id === held.id)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      accessibility={{
        announcements: announcementsFor(shown),
        screenReaderInstructions: {
          draggable:
            'Press Enter to open the deal. To move it, press Space, use the arrow keys, and press Space again to drop it or Escape to put it back.',
        },
      }}
      onDragStart={({ active }) => setHeld(placeOf(active.id))}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={() => setHeld(undefined)}
    >
      <div className={styles.board}>
        {STAGES.map(({ key }) => (
          <Column
            key={key}
            stage={key}
            deals={column(shown, key)}
            totals={totals(deals.filter((deal) => deal.stage === key))}
            onAdd={onAdd}
          />
        ))}
      </div>
      <DragOverlay
        dropAnimation={{
          duration: 160,
          sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0' } } }),
        }}
      >
        {heldDeal && (
          <div className={styles.held}>
            <DealCard deal={heldDeal} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}

/** What a screen reader says while a card is being moved. */
function announcementsFor(deals: Deal[]): Announcements {
  const name = (id: UniqueIdentifier) => deals.find((deal) => deal.id === id)?.name
  const place = (id: UniqueIdentifier) => {
    if (isColumn(id)) return stageLabel(id)
    const over = deals.find((deal) => deal.id === id)
    return over && `${stageLabel(over.stage)}, place ${over.position + 1}`
  }
  return {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) => over ? `${name(active.id)} is over ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) => over ? `${name(active.id)} was dropped in ${place(over.id)}.` : undefined,
    onDragCancel: ({ active }) => `${name(active.id)} was put back.`,
  }
}

interface ColumnProps {
  stage: Stage
  deals: Deal[]
  totals: Totals
  onAdd: (stage: Stage) => void
}

function Column({ stage, deals, totals: { count, value, expected }, onAdd }: ColumnProps) {
  const { setNodeRef } = useDroppable({ id: stage })
  const { limit, end } = useGrowingList(deals.length)
  const shown = deals.slice(0, limit)
  const label = stageLabel(stage)
  const open = isOpen(stage)
  return (
    <section ref={setNodeRef} className={open ? styles.open : styles.closed} data-stage={stage} aria-label={label}>
      <header>
        <h2>
          <i />
          {label}
        </h2>
        <span className="mono">{count}</span>
      </header>
      <div className={`mono ${styles.totals}`}>
        <b>{open ? money(value) : `${label} ${money(value)}`}</b>
        <span>{money(expected)} exp.</span>
      </div>
      <SortableContext items={shown.map((deal) => deal.id)} strategy={verticalListSortingStrategy}>
        <div className={styles.cards}>
          {shown.map((deal) => (
            <SortableCard key={deal.id} deal={deal} />
          ))}
          {end}
        </div>
      </SortableContext>
      <button type="button" className={styles.add} onClick={() => onAdd(stage)}>
        <Plus size={14} aria-hidden />
        Add deal
      </button>
    </section>
  )
}

function SortableCard({ deal }: { deal: Deal }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: deal.id })
  const navigate = useNavigate()
  const open = () => navigate(`/deals/${deal.id}`)
  return (
    <div
      ref={setNodeRef}
      data-deal={deal.name}
      className={`${styles.sortable} ${isDragging ? styles.placeholder : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={open}
      onKeyDown={(event: KeyboardEvent) => {
        if (event.key === 'Enter' && !isDragging) void open()
        else listeners?.onKeyDown?.(event)
      }}
    >
      <DealCard deal={deal} />
    </div>
  )
}
