import { expect, test, type Page } from '@playwright/test'

const publicRoutes = [
  '/',
  '/opportunities',
  '/services',
  '/jawan-markaz',
  '/mentors',
  '/events',
  '/gallery',
  '/news',
  '/emerging-youth',
  '/talented-youth',
  '/active-youth',
  '/youth-profiles',
  '/officials',
  '/projects',
  '/about',
  '/contributions',
  '/archive',
  '/contact',
  '/register',
  '/volunteer',
  '/application-status',
] as const

async function expectNoHorizontalOverflow(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  })
  const dimensions = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
  }))
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth + 1)
}

test('all primary public routes render their main content without overflow', async ({ page }) => {
  for (const route of publicRoutes) {
    const response = await page.goto(route, { waitUntil: 'domcontentloaded' })
    expect(response?.status(), `${route} should return a successful document`).toBeLessThan(400)
    await expect(page.locator('main#main-content')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
    await expect(page.getByRole('alert').filter({ hasText: 'This page could not be displayed' })).toHaveCount(0)
    await expectNoHorizontalOverflow(page)
  }
})

test('unknown routes render the recoverable not-found page', async ({ page }) => {
  const response = await page.goto('/release-check-route-that-does-not-exist')
  expect(response?.status()).toBeLessThan(400)
  await expect(page.getByRole('heading', { level: 1, name: 'This page is not available.' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Back to home/i })).toBeVisible()
})

test('legacy admin links redirect to the protected workspace with an admin tab title', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))

  for (const legacyPath of ['/admin', '/admin/login', '/admin/dashboard']) {
    await page.goto(legacyPath)
    await expect(page, `${legacyPath} should leave the legacy alias`).toHaveURL(/\/dyo-admin(?:\/sign-in)?\/?$/)
    await expect(page, `${legacyPath} should not keep the public not-found title`).not.toHaveTitle(/Page not found/)
    await expect(page, `${legacyPath} should use the admin title suffix`).toHaveTitle(/\| Admin \| District Youth Office Swat$/)
    await expect(page.getByRole('heading', { level: 1 }), `${legacyPath} should render visible admin content`).toBeVisible()
  }

  expect(pageErrors, 'admin routing should not throw runtime errors').toEqual([])
})

test('youth registration opens in place, validates step one and restores focus on close', async ({ page }, testInfo) => {
  await page.goto('/')
  const trigger = testInfo.project.name === 'chromium-mobile'
    ? page.getByRole('link', { name: 'Register talent' })
    : page.getByRole('link', { name: 'Youth Register' })
  await trigger.focus()
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: 'Youth Talent Registry' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: /Continue/i }).click()
  await expect(dialog.getByLabel('Full name')).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('talent registry validates meaningful profile text before consent', async ({ page }, testInfo) => {
  await page.goto('/')
  const trigger = testInfo.project.name === 'chromium-mobile'
    ? page.getByRole('link', { name: 'Register talent' })
    : page.getByRole('link', { name: 'Youth Register' })
  await trigger.click()
  const dialog = page.getByRole('dialog', { name: 'Youth Talent Registry' })

  await dialog.getByLabel('Full name').fill('Local Form Test')
  await dialog.getByLabel('Phone number').fill('03001234567')
  await dialog.getByLabel('Email address').fill('local-form-test@example.com')
  await dialog.getByRole('button', { name: 'Choose date' }).click()
  const calendar = dialog.getByRole('dialog', { name: 'Date of birth calendar' })
  await calendar.getByLabel('Select year').selectOption('2005')
  await calendar.getByLabel('Select month').selectOption('0')
  await calendar.getByRole('button', { name: '15', exact: true }).click()

  await dialog.getByLabel('Gender').click()
  await dialog.getByRole('option', { name: 'Male', exact: true }).click()
  await dialog.getByRole('combobox', { name: 'Tehsil', exact: true }).click()
  await dialog.getByRole('option').first().click()
  await dialog.getByRole('combobox', { name: 'Village / city', exact: true }).click()
  await dialog.getByRole('option').first().click()
  await dialog.getByRole('button', { name: /Continue/i }).click()

  await dialog.locator('summary').filter({ hasText: 'Talent categories' }).click()
  await dialog.getByRole('group', { name: 'Talent categories' }).getByRole('checkbox').first().check()
  await dialog.getByLabel('Short profile').fill('short')
  await dialog.locator('textarea[name="achievements"]').fill('also short')
  await dialog.getByLabel('Portfolio or social link (Optional)').fill('www.example.com')
  await dialog.getByRole('button', { name: /Continue/i }).click()
  await expect(dialog.getByRole('alert')).toContainText('Short profile')

  await dialog.getByLabel('Short profile').fill('A meaningful short profile about youth skills.')
  await dialog.locator('textarea[name="achievements"]').fill('A verified community achievement description.')
  await dialog.getByRole('button', { name: /Continue/i }).click()
  await expect(dialog.getByRole('heading', { name: 'Privacy and submission' })).toBeVisible()
})

test('homepage logo and activity actions use deployed assets and event anchors', async ({ page }) => {
  const documentResponse = await page.request.get('/')
  const documentHtml = await documentResponse.text()
  expect(documentHtml).toContain('/assets/images/dyo-swat-logo.png')
  expect(documentHtml).not.toContain('District Youth Affairs Swat Logo.png')

  await page.goto('/')
  const logo = page.locator('.site-header .brand__logo')
  await expect(logo).toHaveAttribute('src', '/assets/images/dyo-swat-logo.png')
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  const featuredImage = page.locator('.featured-opportunity__media img')
  const registrationImage = page.locator('.reg-row__media img').first()
  await expect.poll(() => featuredImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect.poll(() => registrationImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  const activity = page.locator('.home-event-card').first()
  await expect(activity.getByRole('link', { name: 'Show more' })).toHaveAttribute('href', /\/events#(?:upcoming-events|recent-activity)$/)

  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect.poll(() => page.locator('.site-header .brand__logo').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect.poll(() => page.locator('.featured-opportunity__media img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
})

test('managed homepage and officer records do not flash fallback content while loading', async ({ page }) => {
  let releaseHomepage: (() => void) | undefined
  const homepageGate = new Promise<void>((resolve) => { releaseHomepage = resolve })
  await page.route('**/api/public/homepage', async (route) => {
    await homepageGate
    await route.continue()
  })

  await page.goto('/')
  await expect(page.locator('.home-content-loading')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Move your idea forward/i })).toHaveCount(0)
  releaseHomepage?.()
  await expect(page.locator('.home-content-loading')).toBeHidden()
  await expect(page.getByRole('heading', { name: /Move your idea forward/i })).toBeVisible()

  let releaseOfficers: (() => void) | undefined
  const officersGate = new Promise<void>((resolve) => { releaseOfficers = resolve })
  await page.route('**/api/public/officers?**', async (route) => {
    await officersGate
    await route.continue()
  })

  await page.goto('/officials')
  await expect(page.getByText('Checking the latest published records…')).toBeVisible()
  await expect(page.locator('.officer-feature')).toHaveCount(0)
  releaseOfficers?.()
  await expect(page.locator('.officer-feature')).toBeVisible()
})

test('event details show loading feedback instead of a false not-found message', async ({ page }) => {
  let releaseEvent: (() => void) | undefined
  const eventGate = new Promise<void>((resolve) => { releaseEvent = resolve })
  await page.route('**/api/public/events/release-delayed-event', async (route) => {
    await eventGate
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          id: 'release-delayed-event',
          slug: 'release-delayed-event',
          title: 'Release delayed event',
          summary: 'A release test event.',
          description: 'A release test event description.',
          startsAt: '2027-01-10T09:00:00.000Z',
          endsAt: null,
          venue: 'DYO Swat',
          mapUrl: null,
          capacity: 50,
          registrationEnabled: false,
          registrationDeadline: null,
          attendanceCount: null,
          audienceCount: null,
          cover: null,
          publishedAt: '2026-12-13T00:00:00.000Z',
        },
      }),
    })
  })

  await page.goto('/events/release-delayed-event')
  await expect(page.getByText('Loading page content…')).toBeAttached()
  await expect(page.getByRole('heading', { name: 'Event not found' })).toHaveCount(0)
  releaseEvent?.()
  await expect(page.getByRole('heading', { level: 1, name: 'Release delayed event' })).toBeVisible()
})

test('application status opens as a modal instead of navigating away', async ({ page }) => {
  await page.goto('/')
  const statusLink = page.getByRole('link', { name: 'Check status' })
  await statusLink.click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('dialog', { name: 'Application status' })).toBeVisible()
})

test('Youth Talent Registry shows its homepage fallback image on Opportunities when no cover is set', async ({ page }) => {
  await page.route('**/api/public/opportunities?pageSize=100', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          items: [{
            id: 'youth-talent-registry',
            slug: 'youth-talent-registry',
            title: 'Youth Talent Registry',
            summary: 'Register creative and athletic talent from across District Swat.',
            description: 'Youth Talent Registry',
            category: 'Talent program',
            organizer: 'DYO Swat',
            eligibility: 'Swat residents',
            genderRequirement: 'any',
            minimumAge: 15,
            maximumAge: 29,
            location: 'District Swat',
            totalSeats: null,
            applicationOpensAt: null,
            applicationDeadline: null,
            status: 'open',
            applicationFields: [],
            officialSourceUrl: null,
            cover: null,
            publishedAt: '2026-12-17T00:00:00.000Z',
          }],
          page: 1,
          pageSize: 100,
          total: 1,
        },
      }),
    })
  })
  await page.route('**/api/public/programs?pageSize=100', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: { items: [], page: 1, pageSize: 100, total: 0 } }),
    })
  })
  await page.route('**/api/programs/config?**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ form_status: 'closed', content: {}, latest_batch: 1 }),
    })
  })

  await page.goto('/opportunities')
  const image = page
    .locator('.opp-row')
    .filter({ has: page.getByRole('heading', { name: 'Youth Talent Registry', exact: true }) })
    .locator('.opp-row__media img')
  await expect(image).toHaveAttribute('src', '/assets/images/programs/youth-talent-registry.jpg')
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0)
})

test('YNDSEDP dedicated application card appears in opportunities and training programs', async ({ page }) => {
  await page.route('**/api/programs/config?**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ form_status: 'open', content: {}, latest_batch: 5 }),
    })
  })
  await page.goto('/')
  await expect(page.locator('.reg-row--ynd')).toBeVisible()

  await page.goto('/opportunities?program=yndsedp-2026')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: /Close/i }).click()
  await expect(page.locator('.ynd-row')).toBeVisible()
  await expect(page.locator('#programs').getByRole('heading', { name: /Youth NexGen Digital Skills/i })).toBeVisible()
})

test('YNDSEDP confirmation header keeps the submitted batch after a new batch opens', async ({ page }) => {
  await page.route('**/api/programs/config?**', (route) => route.fulfill({
    json: { form_status: 'open', content: {}, latest_batch: 6 },
  }))
  await page.addInitScript(() => {
    localStorage.setItem('yndsedp_pending_confirmation', JSON.stringify({
      programSlug: 'yndsedp-2026',
      registration_id: 'YNDS-TEST-0001',
      full_name: 'Test Applicant',
      father_name: 'Test Parent',
      course_applied: 'Information Communication Technology',
      batch_number: 5,
      interview_date: null,
      whatsappJoined: true,
      savedAt: Date.now(),
    }))
  })

  const configResponse = page.waitForResponse('**/api/programs/config?**')
  await page.goto('/')
  await configResponse
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('.action-modal__eyebrow')).toHaveText('District Youth Affairs Swat • Batch 5')
  await expect(dialog.getByText('Batch 5 confirmed')).toBeVisible()
})

test('mobile navigation exposes dropdown destinations and closes after navigation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Mobile navigation is covered by the mobile project.')
  await page.goto('/')

  const menuButton = page.locator('.menu-button')
  await expect(menuButton).toHaveAccessibleName('Menu')
  await menuButton.tap()
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true')
  await expect(menuButton).toHaveAccessibleName('Close')
  const mobileNavigation = page.getByRole('navigation', { name: 'Primary navigation' })
  const homeLink = mobileNavigation.getByRole('link', { name: 'Home', exact: true })
  await expect.poll(() => homeLink.evaluate((element) => getComputedStyle(element).color)).toBe('rgb(246, 244, 241)')
  await expect.poll(async () => {
    const navigationBox = await mobileNavigation.boundingBox()
    const homeBox = await homeLink.boundingBox()
    return navigationBox && homeBox ? Math.round(homeBox.y - navigationBox.y) : 999
  }).toBeLessThan(40)
  for (const label of ['Leaders', 'Projects', 'Events', 'About']) {
    const link = mobileNavigation.getByRole('link', { name: label, exact: true })
    await expect(link).toBeVisible()
    await expect.poll(() => link.evaluate((element) => ({ color: getComputedStyle(element).color, opacity: getComputedStyle(element).opacity }))).toEqual({ color: 'rgb(53, 33, 63)', opacity: '1' })
  }

  const youthSummary = page.getByRole('button', { name: /^Youth of Swat/ })
  await youthSummary.tap()
  const emergingYouthLink = page.getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Emerging Youth', exact: true })
  await expect(emergingYouthLink).toBeVisible()

  const exploreSummary = page.getByRole('button', { name: /^Explore/ })
  await exploreSummary.tap()
  await expect(emergingYouthLink).toBeHidden()
  const opportunitiesLink = page.getByRole('link', { name: 'Opportunities & Training' })
  await expect(opportunitiesLink).toBeVisible()
  await opportunitiesLink.click()

  await expect(page).toHaveURL(/\/opportunities$/)
  await expect(page.locator('.site-header')).toHaveAttribute('data-menu-open', 'false')

  await page.evaluate(() => window.scrollTo(0, 900))
  await menuButton.tap()
  await expect.poll(() => page.locator('.primary-nav').evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
  await exploreSummary.tap()
  await opportunitiesLink.click()
  await expect(page.locator('.site-header')).toHaveAttribute('data-menu-open', 'false')
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBeLessThan(10)
})

test('mobile public header remains sticky with the glass treatment', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-mobile', 'Mobile header behavior is covered by the mobile project.')
  await page.goto('/')
  await page.evaluate(() => window.scrollTo(0, 1400))

  const header = page.locator('.site-header')
  await expect.poll(() => header.evaluate((element) => Math.round(element.getBoundingClientRect().top))).toBe(0)
  await expect.poll(() => header.evaluate((element) => getComputedStyle(element).position)).toBe('sticky')
  await expect.poll(() => header.evaluate((element) => getComputedStyle(element).backdropFilter)).toContain('blur')

  await page.locator('.menu-button').click()
  const navigation = page.getByRole('navigation', { name: 'Primary navigation' })
  await expect(navigation).toBeVisible()
  await expect.poll(async () => {
    const [navigationTop, headerBottom] = await Promise.all([
      navigation.evaluate((element) => Math.round(element.getBoundingClientRect().top)),
      header.evaluate((element) => Math.round(element.getBoundingClientRect().bottom)),
    ])
    return Math.abs(navigationTop - headerBottom)
  }).toBeLessThanOrEqual(4)
})

test('desktop dropdown supports Escape and restores focus', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-desktop', 'Desktop keyboard behavior is covered by the desktop project.')
  await page.goto('/')

  const youthSummary = page.getByRole('button', { name: /^Youth of Swat/ })
  await youthSummary.focus()
  await page.keyboard.press('Enter')
  const emergingYouthLink = page.getByRole('navigation', { name: 'Primary navigation' })
    .getByRole('link', { name: 'Emerging Youth', exact: true })
  await expect(emergingYouthLink).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(emergingYouthLink).toBeHidden()
  await expect(youthSummary).toBeFocused()
})

test('configured administrator route requires sign-in before workspace access', async ({ page }) => {
  const adminBasePath = process.env.E2E_ADMIN_BASE_PATH
  test.skip(!adminBasePath, 'No local administrator path is configured for this release check.')

  await page.goto(adminBasePath as string)
  await expect(page).toHaveURL(new RegExp(`${adminBasePath}/sign-in$`))
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome to the Service Desk' })).toBeVisible()
  await expect.poll(() => page.locator('.admin-auth__mark img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByText('Welcome Administrator')).toHaveCount(0)
})
