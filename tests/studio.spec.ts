import { expect, test } from '@playwright/test';

test('studio interactions, persistence, share state, MIDI, and keyboard', async ({ page }) => {
  const errors: string[] = [];
  const missing: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => { if (response.status() === 404) missing.push(response.url()); });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Phase field' })).toBeVisible();
  await expect(page.locator('.track-row')).toHaveCount(4);
  await expect(page.locator('.step.active')).toHaveCount(17);

  await page.getByRole('button', { name: 'Increase tempo' }).click();
  await expect(page.getByLabel('Tempo in BPM')).toHaveValue('113');
  await page.getByRole('button', { name: 'Increase Steps', exact: true }).click();
  await expect(page.locator('.pattern-meta span').first()).toHaveText('E(4,17)');

  await page.getByRole('button', { name: 'Mute Low end', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unmute Low end', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Solo Clave', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unsolo Clave', exact: true })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Add rhythm track' }).click();
  await expect(page.locator('.track-row')).toHaveCount(5);
  await page.getByRole('button', { name: 'Delete Ghost', exact: true }).click();
  await expect(page.locator('.track-row')).toHaveCount(4);

  const seed = page.getByLabel('Pattern seed');
  await seed.fill('TEST-4242');
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await expect(seed).toHaveValue('TEST-4242');
  const generated = await page.locator('.track-identity small').allTextContents();
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  expect(await page.locator('.track-identity small').allTextContents()).toEqual(generated);

  await page.getByRole('button', { name: 'Play rhythm', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause rhythm', exact: true })).toBeVisible();
  await page.waitForTimeout(350);
  await expect(page.locator('.radial-center > span')).toHaveText('NOW PLAYING');
  await page.getByRole('button', { name: 'Pause rhythm', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Play rhythm', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Play rhythm', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause rhythm', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Stop and reset playhead' }).click();
  await expect(page.locator('.radial-center > span')).toHaveText('READY');

  await page.getByRole('button', { name: 'Share', exact: true }).click();
  expect(page.url()).toContain('#p=');
  await expect(page.locator('.toast')).toContainText('Share');

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export MIDI', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^polyphase-\d+bpm\.mid$/);
  expect(await download.failure()).toBeNull();

  await page.getByRole('button', { name: 'Guide', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Polyphase Euclidean rhythm studio');
  await page.locator('body').click({ position: { x: 8, y: 8 } });
  await page.keyboard.press('1');
  await expect(page.locator('.track-row').first()).toHaveClass(/selected/);

  await page.waitForTimeout(250);
  await page.reload();
  await expect(seed).toHaveValue('TEST-4242');
  expect(errors).toEqual([]);
  expect(missing).toEqual([]);
});

test('responsive layouts have no horizontal overflow', async ({ page }) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
    expect(dimensions.scroll, `overflow at ${width}px`).toBeLessThanOrEqual(dimensions.client);
    await expect(page.getByRole('button', { name: 'Play rhythm', exact: true })).toBeVisible();
    if (width === 375 || width === 1440) await page.screenshot({ path: `test-results/polyphase-${width}.png`, fullPage: true });
  }
});
