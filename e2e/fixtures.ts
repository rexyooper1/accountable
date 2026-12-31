import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { App } from './app.ts'

interface TestFixtures {
  freshData: void
  watched: void
  /** Errors a test causes on purpose. */
  expectedErrors: RegExp[]
}

/**
 * Every test starts with the sample data, and fails if the page logs an error or asks another
 * site for anything.
 */
export const test = base.extend<TestFixtures, { app: App }>({
  app: [
    async ({}, use, { parallelIndex }) => {
      const app = new App(parallelIndex)
      app.deleteDatabase()
      await app.start()
      await use(app)
      await app.stop()
    },
    { scope: 'worker', auto: true },
  ],
  baseURL: async ({ app }, use) => use(app.url),
  freshData: [
    async ({ app }, use) => {
      app.resetData()
      await use()
    },
    { auto: true },
  ],
  expectedErrors: [[], { option: true }],
  watched: [
    async ({ page, app, expectedErrors }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) problems.push(message.text())
      })
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.origin !== app.url && !['data:', 'blob:'].includes(url.protocol)) {
          problems.push(`Outside request: ${url}`)
        }
      })
      await use()
      expect(problems.filter((text) => !expectedErrors.some((known) => known.test(text)))).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** The table row for a record, found by its name. */
export const row = (page: Page, name: string) =>
  page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) })

/** What the first column says, from the top. */
export const firstColumn = (page: Page) => page.locator('tbody tr td:first-child').allTextContents()

export const dialog = (page: Page): Locator => page.getByRole('dialog').or(page.getByRole('alertdialog'))
