import { expect, test } from '@playwright/test'

test('approved youth cards open the selected profile details and close', async ({ page }) => {
  await page.route('**/api/public/youth-profiles?**', (route) => route.fulfill({
    json: { data: {
      page: 1, pageSize: 12, total: 1,
      items: [{
        id: '00000000-0000-4000-8000-000000000001',
        publicName: 'Sample Profile', biography: 'Community educator',
        achievements: 'Led a local workshop', ageGroup: 'Youth', portrait: null,
        publishedAt: '2026-12-01T00:00:00Z', talents: [{ category: 'Education', details: 'Tutoring' }],
      }],
    } },
  }))
  await page.goto('/talented-youth')
  await page.getByRole('button', { name: /Sample Profile/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Sample Profile' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Led a local workshop')).toBeVisible()
  await dialog.getByRole('button', { name: /close/i }).click()
  await expect(dialog).not.toBeVisible()
})
