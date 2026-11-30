import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';

test('standalone project page renders at desktop and mobile sizes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`file://${resolve('docs/index.html')}`);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Time,');
  await expect(page.locator('.feature')).toHaveCount(6);
  await page.screenshot({ path: 'test-results/polyphase-docs.png', fullPage: true });
  await page.setViewportSize({ width: 375, height: 800 });
  const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
  expect(errors).toEqual([]);
});
