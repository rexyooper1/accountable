import { expect, test } from './fixtures.ts'

test('very large values stay inside their panels', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const [{ organization_id }] = await (await page.request.get('/api/deals')).json()
  const data = { name: 'Giant', stage: 'won', value: 12345678.9, organization_id }
  expect((await page.request.post('/api/deals', { data })).status()).toBe(201)

  /** Whether any text sticks out of the element, or the page scrolls sideways. */
  const spills = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const edge = element.getBoundingClientRect().right
      const inside = [...element.querySelectorAll('*')].every((child) => {
        const range = document.createRange()
        range.selectNodeContents(child)
        return range.getBoundingClientRect().right <= edge + 1
      })
      return !inside || document.documentElement.scrollWidth > innerWidth
    })

  await page.goto('/')
  await expect(page.getByText('$12,415,878.90')).toBeVisible()
  expect(await spills('[aria-label=Revenue] > div:first-child')).toBe(false)
  await page.goto('/pipeline')
  await expect(page.locator('[data-deal=Giant]')).toBeVisible()
  expect(await spills('[data-deal=Giant]')).toBe(false)
})

test('with no records at all, every section says so', async ({ page }) => {
  for (const kind of ['deals', 'contacts', 'organizations']) {
    const records = await (await page.request.get(`/api/${kind}`)).json()
    await Promise.all(records.map(({ id }: { id: number }) => page.request.delete(`/api/${kind}/${id}`)))
  }
  await page.goto('/')
  await expect(page.getByText('Nothing to follow up in the next 14 days.')).toBeVisible()
  await expect(page.getByText('Nothing logged yet.')).toBeVisible()
  await expect(page.getByText('No deals with a value yet.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Revenue' })).toContainText('Win rate, 12 months–')
  await page.goto('/pipeline')
  await expect(page.getByRole('region', { name: 'Won' }).getByRole('button', { name: 'Add deal' })).toBeVisible()
  for (const kind of ['deals', 'contacts', 'organizations']) {
    await page.goto(`/${kind}`)
    await expect(page.getByText(new RegExp(`No ${kind} yet`))).toBeVisible()
  }
})
