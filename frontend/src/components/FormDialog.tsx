import type { UseQueryResult } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { useFormContext, FormProvider, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form'
import { ApiError, messageOf } from '../api/client'
import { Button, IconButton } from './Button'
import styles from './FormDialog.module.css'
import { Loading, Problem } from './States'

interface FormDialogProps<Input extends FieldValues, Output> {
  title: string
  submitLabel: string
  form: UseFormReturn<Input, unknown, Output>
  /** Saves the form. If it throws, the form stays open and shows why. */
  onSubmit: (values: Output) => Promise<unknown>
  onClose: () => void
  children: ReactNode
}

export function FormDialog<Input extends FieldValues, Output>(props: FormDialogProps<Input, Output>) {
  const { title, submitLabel, form, onSubmit, onClose, children } = props
  const { errors, isSubmitting } = form.formState

  const save = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      const fields = error instanceof ApiError ? Object.entries(error.fields) : []
      const shown = fields.filter(([name]) => name in form.getValues())
      for (const [name, message] of shown) form.setError(name as Path<Input>, { message })
      if (shown.length === 0) form.setError('root', { message: messageOf(error) })
      return
    }
    onClose()
  })

  return (
    <DialogFrame title={title} onClose={onClose}>
      <FormProvider {...form}>
        <form onSubmit={save} noValidate>
          <div className={styles.fields}>{children}</div>
          {errors.root && (
            <p className={styles.problem} role="alert">
              {errors.root.message}
            </p>
          )}
          <footer className={styles.footer}>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {submitLabel}
            </Button>
          </footer>
        </form>
      </FormProvider>
    </DialogFrame>
  )
}

interface FormDialogLoadingProps {
  title: string
  /** The choices the form needs. */
  queries: UseQueryResult<unknown>[]
  onClose: () => void
}

/** Shown until the choices a form needs have been read, or to say that they couldn't be. */
export function FormDialogLoading({ title, queries, onClose }: FormDialogLoadingProps) {
  const failed = queries.filter((query) => query.isLoadingError)
  return (
    <DialogFrame title={title} onClose={onClose}>
      {failed[0] ? (
        <Problem error={failed[0].error} onRetry={() => failed.forEach((query) => void query.refetch())} />
      ) : (
        <Loading />
      )}
    </DialogFrame>
  )
}

function DialogFrame({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.dialog}
          aria-describedby={undefined}
          // A stray click outside shouldn't throw away what's been typed.
          onInteractOutside={(event) => event.preventDefault()}
        >
          <header className={styles.header}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close asChild>
              <IconButton icon={X} label="Close" />
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

interface FieldProps {
  name: string
  label: string
  /** Takes half the dialog's width, so that two fit side by side. */
  half?: boolean
}

/** Links a field's label, control and message, for `Input`, `Textarea` and `Select` below. */
function useField(name: string) {
  const id = useId()
  const { register, getFieldState, formState } = useFormContext()
  const message = getFieldState(name, formState).error?.message
  const messageId = `${id}-message`
  return {
    register,
    wrapper: { id, message, messageId },
    control: {
      id,
      className: styles.control,
      'aria-invalid': message ? true : undefined,
      'aria-describedby': message ? messageId : undefined,
    },
  }
}

interface WrapperProps extends Omit<FieldProps, 'name'> {
  id: string
  message: string | undefined
  messageId: string
  children: ReactNode
}

function Wrapper({ id, label, half, message, messageId, children }: WrapperProps) {
  return (
    <div className={half ? styles.half : styles.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {message && (
        <p id={messageId} className={styles.message}>
          {message}
        </p>
      )}
    </div>
  )
}

export function Input({ name, label, half, ...rest }: FieldProps & Omit<ComponentProps<'input'>, 'name'>) {
  const { register, wrapper, control } = useField(name)
  return (
    <Wrapper label={label} half={half} {...wrapper}>
      <input autoComplete="off" {...rest} {...control} {...register(name)} />
    </Wrapper>
  )
}

export function Textarea({ name, label, half, ...rest }: FieldProps & Omit<ComponentProps<'textarea'>, 'name'>) {
  const { register, wrapper, control } = useField(name)
  return (
    <Wrapper label={label} half={half} {...wrapper}>
      <textarea rows={3} {...rest} {...control} {...register(name)} />
    </Wrapper>
  )
}

interface SelectProps extends FieldProps {
  onChange?: (value: string) => void
  children: ReactNode
}

export function Select({ name, label, half, onChange, children }: SelectProps) {
  const { register, wrapper, control } = useField(name)
  return (
    <Wrapper label={label} half={half} {...wrapper}>
      <select {...control} {...register(name, { onChange: (event) => onChange?.(event.target.value) })}>
        {children}
      </select>
    </Wrapper>
  )
}
