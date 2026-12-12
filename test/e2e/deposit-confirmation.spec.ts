import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

test.use({ actionTimeout: 10_000 })

function messages(locale: string) {
  return JSON.parse(
    readFileSync(resolve('public/messages', `${locale}.json`), 'utf8')
  ) as typeof import('../../public/messages/en.json')
}

const order = '#1138'
const customer = 'Mona Salem'

for (const { locale, direction } of [
  { locale: 'en', direction: 'ltr' },
  { locale: 'ar', direction: 'rtl' },
]) {
  for (const width of [390, 1440]) {
    const mobile = width === 390

    test.describe(`${locale} at ${width}px`, () => {
      test.use({ viewport: { width, height: 940 }, hasTouch: mobile })

      test('opens the receipt and refreshes the list with the details closed', async ({
        page,
      }, testInfo) => {
        const { dashboard, deposits } = messages(locale)
        const { confirmations, table } = dashboard
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        await page.goto(
          `/${locale}/embedded-dashboard?tab=confirmations&scenario=deposit`
        )
        await expect(page.locator('html')).toHaveAttribute('dir', direction)

        const review = page.getByRole('button', {
          name: `${confirmations.depositAction.review}: ${order}`,
          exact: true,
        })
        const name = page.getByRole('button', {
          name: `${customer}: ${table.actions.viewDetails.replace('{order}', order)}`,
          exact: true,
        })
        if (mobile) {
          await expect(review).toHaveCount(0)
          await page.getByText(customer, { exact: true }).tap()
        } else {
          await expect(review).toBeVisible()
          await expect(name).toBeVisible()
          await expect(name).toHaveCSS('text-decoration-line', 'underline')
          await page.screenshot({
            path: testInfo.outputPath('desktop-list.png'),
            style: 'nextjs-portal { visibility: hidden }',
          })
          if (direction === 'ltr') {
            await name.focus()
            await name.press('Enter')
          } else {
            await review.click()
          }
        }

        const dialog = page.getByRole('dialog')
        const receipt = dialog.getByAltText(deposits.details.receiptAlt)
        await expect(receipt).toBeVisible()
        await expect(receipt).toHaveJSProperty('naturalWidth', 440)
        await expect(
          dialog.getByText(deposits.details.depositRequested, { exact: true })
        ).toBeVisible()
        await expect(
          dialog.getByRole('button', {
            name: deposits.details.actions.reject,
            exact: true,
          })
        ).toBeVisible()
        await page.screenshot({
          path: testInfo.outputPath('receipt.png'),
          style: 'nextjs-portal { visibility: hidden }',
        })

        await dialog
          .getByRole('button', {
            name: deposits.details.actions.received,
            exact: true,
          })
          .click()
        const started = performance.now()
        await dialog
          .getByRole('button', {
            name: deposits.dialogs.confirm.received,
            exact: true,
          })
          .click()
        await expect(
          dialog.getByText(deposits.details.shopifyUpdating, { exact: true })
        ).toBeVisible({ timeout: 2_000 })
        const feedbackMs = Math.round(performance.now() - started)
        const close = dialog.getByLabel('Close', { exact: true })
        if (mobile) await close.tap()
        else await close.click()
        await expect(dialog).toHaveCount(0)
        await expect(
          page.getByText(confirmations.status.deposit.syncing, { exact: true })
        ).toBeVisible()
        await expect(
          page.getByText(confirmations.status.deposit.received, { exact: true })
        ).toBeVisible()
        const settledMs = Math.round(performance.now() - started)
        await expect(
          page.getByText(confirmations.status.deposit.syncing, { exact: true })
        ).toHaveCount(0)

        if (mobile) await page.getByText(customer, { exact: true }).tap()
        else await name.click()
        const cod = new Intl.NumberFormat(locale, {
          style: 'currency',
          currency: 'EGP',
        }).format(4947)
        await expect(
          dialog.getByText(deposits.details.cod, { exact: true })
        ).toBeVisible()
        await expect(dialog.getByText(cod, { exact: true })).toBeVisible()
        expect(errors).toEqual([])
        await testInfo.attach('synthetic timings', {
          body: JSON.stringify({ locale, width, feedbackMs, settledMs }),
          contentType: 'application/json',
        })
      })
    })
  }
}

test('a viewer can inspect the receipt and has no deposit decisions', async ({
  page,
}) => {
  const { dashboard, deposits } = messages('en')
  await page.goto(
    '/en/embedded-dashboard?tab=confirmations&scenario=deposit-viewer'
  )
  await page
    .getByRole('button', {
      name: `${customer}: View details for ${order}`,
      exact: true,
    })
    .click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByAltText(deposits.details.receiptAlt)).toBeVisible()
  await expect(
    page.getByRole('button', {
      name: `${dashboard.confirmations.depositAction.review}: ${order}`,
      exact: true,
    })
  ).toHaveCount(0)
  for (const action of [
    deposits.details.actions.received,
    deposits.details.actions.reject,
  ]) {
    await expect(
      dialog.getByRole('button', { name: action, exact: true })
    ).toHaveCount(0)
  }
})

test('a merchant can ask for a new receipt from the desktop action', async ({
  page,
}) => {
  const { dashboard, deposits } = messages('en')
  await page.goto('/en/embedded-dashboard?tab=confirmations&scenario=deposit')
  const review = page.getByRole('button', {
    name: `${dashboard.confirmations.depositAction.review}: ${order}`,
    exact: true,
  })
  await review.click()
  const dialog = page.getByRole('dialog')
  await dialog
    .getByRole('button', { name: deposits.details.actions.reject, exact: true })
    .click()
  await dialog
    .getByRole('button', { name: deposits.dialogs.confirm.reject, exact: true })
    .click()
  await expect(
    dialog.getByRole('button', {
      name: deposits.details.actions.received,
      exact: true,
    })
  ).toHaveCount(0)
  await dialog.getByLabel('Close', { exact: true }).click()
  await expect(review).toHaveCount(0)
})
