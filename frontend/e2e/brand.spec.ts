import { expect, test } from '@playwright/test';

test('presents the Benchform AI product identity', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Benchform AI/);
  await expect(page.getByText('Benchform AI', { exact: true }).first()).toBeVisible();
  await page.screenshot({ path: `../artifacts/playwright/after/landing-${testInfo.project.name}.png`, fullPage: true });
});
