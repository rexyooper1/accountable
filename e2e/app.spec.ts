import { expect, test } from './fixtures.ts'

test('the app opens on the dashboard, and every section opens', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  for (const section of ['Pipeline', 'Deals', 'Contacts', 'Organizations', 'Dashboard']) {
    await page.getByRole('navigation').getByRole('link', { name: section }).click()
    await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible()
  }
})
