import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { loadEnv } from 'vite'

const environment = loadEnv('development', process.cwd(), '')
const enabled = process.env.RUN_LIVE_HUMAN_TEST === '1'
const adminBasePath = environment.VITE_ADMIN_BASE_PATH?.trim()
const adminEmail = environment.INITIAL_ADMIN_EMAIL?.trim()
const adminPassword = environment.INITIAL_ADMIN_PASSWORD
const screenshotDirectory = path.resolve('artifacts/predeployment-review')

test.describe('live pre-deployment walkthrough', () => {
  test.skip(!enabled, 'Run explicitly with RUN_LIVE_HUMAN_TEST=1 against the configured local environment.')
  test.setTimeout(180_000)

  test('submits and verifies a real YNDSEDP application, then confirms it in admin', async ({ page }) => {
    await mkdir(screenshotDirectory, { recursive: true })
    const unique = Date.now().toString()
    const cnicBody = unique.slice(-7)
    const cnic = `15602-${cnicBody}-${unique.slice(-1)}`
    const whatsapp = `03${unique.slice(-9)}`
    const applicantName = `Release Test ${unique.slice(-5)}`
    const email = `rtwnoyan+dyotest${unique.slice(-8)}@gmail.com`

    await page.goto('/opportunities?program=yndsedp-2026', { waitUntil: 'networkidle' })
    await expect(page.locator('.public-visit-intro')).toHaveCount(0, { timeout: 5_000 })
    const dialog = page.getByRole('dialog').first()
    await expect(dialog).toBeVisible()
    await page.waitForTimeout(700)
    await dialog.screenshot({ path: path.join(screenshotDirectory, '01-program-details.png') })

    await dialog.getByRole('button', { name: /Apply for a course/i }).click({ timeout: 15_000 })
    await expect(dialog.getByRole('heading', { name: 'Choose your course' })).toBeVisible()
    await page.waitForTimeout(700)
    await dialog.screenshot({ path: path.join(screenshotDirectory, '02-choose-course.png') })

    await dialog.getByRole('button', { name: /Continue/i }).click()
    await dialog.getByLabel('Full name').fill(applicantName)
    await dialog.getByLabel('Father name').fill('Release Verification Parent')
    await dialog.getByLabel('CNIC / B-Form number').fill(cnic)
    await dialog.getByLabel('Active WhatsApp number').fill(whatsapp)
    await dialog.getByLabel('Email address').fill(email)
    await page.waitForTimeout(700)
    await dialog.screenshot({ path: path.join(screenshotDirectory, '03-applicant-details.png') })

    await dialog.getByRole('button', { name: /Continue/i }).click()
    await dialog.getByRole('checkbox').check()
    await page.waitForTimeout(700)
    await dialog.screenshot({ path: path.join(screenshotDirectory, '04-review-and-confirm.png') })

    await dialog.getByRole('button', { name: /Submit application/i }).click()
    const registrationHeading = dialog.getByRole('heading', { name: /Registration number:/i })
    await expect(registrationHeading).toBeVisible({ timeout: 30_000 })
    const registrationText = await registrationHeading.textContent()
    const registrationId = registrationText?.replace(/^Registration number:\s*/i, '').trim()
    expect(registrationId).toBeTruthy()
    await page.waitForTimeout(700)
    await dialog.screenshot({ path: path.join(screenshotDirectory, '05-submission-success.png') })

    await page.goto('/opportunities?program=yndsedp-2026', { waitUntil: 'networkidle' })
    await expect(page.locator('.public-visit-intro')).toHaveCount(0, { timeout: 5_000 })
    const statusDialog = page.getByRole('dialog').first()
    await statusDialog.getByRole('button', { name: /Already applied.*Check status/i }).click()
    await statusDialog.getByLabel('Registration ID').fill(registrationId as string)
    await statusDialog.getByLabel('CNIC or WhatsApp number').fill(cnic)
    await statusDialog.getByRole('button', { name: 'Lookup' }).click()
    await expect(statusDialog.getByText(applicantName)).toBeVisible({ timeout: 20_000 })
    await page.waitForTimeout(700)
    await statusDialog.screenshot({ path: path.join(screenshotDirectory, '06-status-verified.png') })

    test.skip(
      !adminBasePath || !adminEmail || !adminPassword,
      'Local administrator path and credentials are required for the admin portion.',
    )

    await page.goto(adminBasePath as string, { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { name: 'Welcome to the Service Desk' })).toBeVisible()
    const signInCard = page.locator('.admin-auth__card')
    await signInCard.getByLabel('Email address', { exact: true }).fill(adminEmail as string)
    await signInCard.getByLabel('Password', { exact: true }).fill(adminPassword as string)
    await signInCard.screenshot({ path: path.join(screenshotDirectory, '07-admin-sign-in.png') })
    await signInCard.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).not.toHaveURL(/sign-in/, { timeout: 30_000 })
    await expect(page.getByText(/Good (morning|afternoon|evening)/i)).toBeVisible({ timeout: 30_000 })
    await page.waitForTimeout(800)
    await page.locator('.ops-main').screenshot({ path: path.join(screenshotDirectory, '08-admin-overview.png') })

    await page.goto(`${adminBasePath}/applications`, { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: /YNDSEDP Program/i }).click()
    const search = page.getByPlaceholder('Search ID, name, CNIC, WhatsApp...')
    await expect(search).toBeVisible({ timeout: 20_000 })
    await search.fill(registrationId as string)
    await expect(page.getByText(applicantName)).toBeVisible({ timeout: 20_000 })
    await page.waitForTimeout(800)
    await page.locator('.ops-main').screenshot({ path: path.join(screenshotDirectory, '09-admin-application-record.png') })
  })
})
