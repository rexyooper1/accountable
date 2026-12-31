import { z } from 'zod'

// Rules shared by the forms. The backend checks the same things, in backend/app/schemas.py.

export const requiredText = (message: string) => z.string().trim().min(1, message)

/** Blank becomes null. */
export const optionalText = z
  .string()
  .trim()
  .transform((text) => text || null)

export const optionalEmail = z
  .string()
  .trim()
  .regex(/^$|^[^\s@]+@[^\s@]+\.[^\s@.]+$/, 'Enter an email address like name@example.com')
  .transform((text) => text || null)

// A date field makes the year 27 of a year typed with two digits.
const fullYear = [/^$|^(19|[2-9]\d)\d\d-/, 'Enter the year in full, such as 2027'] as const

export const optionalDate = z
  .string()
  .regex(...fullYear)
  .transform((date) => date || null)

export const requiredDateTime = z
  .string()
  .min(1, 'Enter a date and time')
  .regex(...fullYear)

/** A choice of record: a select holds its id as text, or nothing. */
export const optionalId = z.string().transform((id) => (id ? Number(id) : null))
export const requiredId = (message: string) => z.string().min(1, message).transform(Number)

/** Dollars, with or without the "$", commas and cents. */
export const dollars = z
  .string()
  .transform((text) => text.replace(/[$,\s]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^(\d{1,12}(\.\d*)?|\.\d+)$/, 'Enter a value of zero or more')
      .transform((text) => Math.round(Number(text) * 100) / 100),
  )

/** A whole number from 0 to 100, or null when left blank. */
export const optionalPercentage = z
  .string()
  .trim()
  .regex(/^(\d{1,2}|100)?$/, 'Enter a whole number from 0 to 100')
  .transform((text) => (text ? Number(text) : null))
