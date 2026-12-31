import { spawnSync } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'
import { App } from './app.ts'
import { dialog, expect, row, test } from './fixtures.ts'

test('changes survive a restart, and the reset command restores the sample data', async ({ page }, info) => {
  test.setTimeout(60_000)
  // A copy of its own, as this test stops and starts it.
  const app = new App(20 + info.parallelIndex)
  app.deleteDatabase()
  await app.start()
  try {
    // A new database is filled on first start.
    const organizations = async () => (await page.request.get(`${app.url}/api/organizations`)).json()
    expect(await organizations()).toHaveLength(15)
    const added = await page.request.post(`${app.url}/api/organizations`, { data: { name: 'Aardwell Paper' } })
    expect(added.status()).toBe(201)

    await app.stop()
    await app.start()
    expect(await organizations()).toHaveLength(16)

    app.resetData()
    expect(await organizations()).toHaveLength(15)
  } finally {
    await app.stop()
  }
})

// "localhost" can mean either address, so a program on either one is in the way.
for (const [index, address] of ['127.0.0.1', '::1'].entries()) {
  test(`starting when a port is taken on ${address} stops with a clear message`, async ({ app }, info) => {
    const taken = 5480 + 10 * index + info.parallelIndex
    const other = net.createServer().listen(taken, address)
    const listening = await new Promise((resolve) => {
      other.once('listening', () => resolve(true))
      other.once('error', () => resolve(false))
    })
    test.skip(!listening, `This computer has no ${address}`)
    const result = spawnSync(process.execPath, ['scripts/dev.mjs'], {
      cwd: path.join(import.meta.dirname, '..'),
      env: { ...app.env, ACCOUNTABLE_WEB_PORT: String(taken), ACCOUNTABLE_API_PORT: String(taken + 3000) },
      encoding: 'utf8',
      timeout: 10_000,
    })
    other.close()
    expect(result.status).toBe(1)
    expect(result.stderr).toContain(`port ${taken} is already being used by another program`)
  })
}

test('a program on the other address of the backend’s port is not in the way', async ({}, info) => {
  // Only the frontend talks to the backend, and always at 127.0.0.1.
  const app = new App(30 + info.parallelIndex)
  app.deleteDatabase()
  const other = net.createServer().listen(8470 + info.parallelIndex, '::1')
  const listening = await new Promise((resolve) => {
    other.once('listening', () => resolve(true))
    other.once('error', () => resolve(false))
  })
  test.skip(!listening, 'This computer has no ::1')
  try {
    await app.start()
  } finally {
    await app.stop()
    other.close()
  }
})

test('deleting a deal from its page goes back to the list', async ({ page }) => {
  await page.goto('/deals')
  await row(page, 'ERP integration').getByRole('link').click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await dialog(page).getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/deals')
  await expect(page.getByText('29 deals')).toBeVisible()
})

test.describe('going back to a deleted record', () => {
  // The browser logs the refusal itself.
  test.use({ expectedErrors: [/404/] })

  for (const [list, first] of [
    ['deals', 'ERP integration'],
    ['contacts', 'Joel Haddad'],
    ['organizations', 'Kestrel Manufacturing'],
  ] as const) {
    test(`in ${list} says it's gone`, async ({ page }) => {
      await page.goto(`/${list}`)
      await row(page, first).getByRole('link', { name: first }).click()
      await page.getByRole('button', { name: 'Delete', exact: true }).click()
      await dialog(page).getByRole('button', { name: 'Delete' }).click()
      await expect(page.getByRole('searchbox')).toBeVisible()
      await page.goBack()
      await expect(page.getByRole('alert')).toContainText('no longer exists')
      await expect(page.getByRole('heading', { name: first })).toHaveCount(0)
    })
  }
})
