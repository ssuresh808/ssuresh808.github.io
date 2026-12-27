import { test, expect, type Page } from '@playwright/test';

/**
 * Passes once every animated element on the page has finished fading in. An element left at
 * opacity 0 is in the DOM, so counting it or asking whether it is "visible" says nothing: only
 * the computed opacity shows what a visitor can see.
 */
async function expectNothingLeftInvisible(page: Page) {
  const animated = page.locator('[data-reveal]');
  await expect(animated.first()).toBeAttached();
  await expect
    .poll(() => animated.evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity !== '1').length), {
      message: 'animated elements still at less than full opacity',
      timeout: 6000,
    })
    .toBe(0);
}

async function openPrimaryNav(page: Page, isMobile: boolean) {
  if (!isMobile) return;
  const menu = page.getByRole('group').locator('summary', { hasText: 'Menu' });
  await menu.focus();
  await menu.press('Enter');
}

test('sections and cards fade in as they enter the viewport', async ({ page }) => {
  await page.goto('/');
  const firstCard = page.getByTestId('project-card').first();
  await firstCard.scrollIntoViewIfNeeded();
  await expect(firstCard).toHaveClass(/is-visible/);
  await expect(firstCard).toHaveCSS('opacity', '1');
  await page.locator('#skills').scrollIntoViewIfNeeded();
  await expect(page.locator('#skills [data-reveal]').first()).toHaveClass(/is-visible/);
});

test('content is fully visible without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/`);
  const card = page.getByTestId('project-card').first();
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('opacity', '1');
  await context.close();
});

test('reduced motion shows everything immediately with no transition', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${baseURL}/`);
  const far = page.locator('#education [data-reveal]').first();
  const styles = await far.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { opacity: cs.opacity, transition: cs.transitionDuration };
  });
  expect(styles.opacity).toBe('1');
  expect(styles.transition.split(',').every((d) => parseFloat(d) < 0.02)).toBe(true);
  await context.close();
});

test('cards that a filter removed are visible when another filter brings them back', async ({ page }) => {
  await page.goto('/projects/');
  const cards = page.getByTestId('project-card');
  await expect(cards).toHaveCount(4);
  await expectNothingLeftInvisible(page);

  await page.getByRole('button', { name: /^AI \/ ML/ }).click();
  await expect(cards).toHaveCount(2);
  await page.getByRole('button', { name: /^Full stack/ }).click();
  await expect(cards).toHaveCount(1);
  await expect(cards).toContainText('LifeLens');
  await expectNothingLeftInvisible(page);

  await page.getByRole('button', { name: /^Tooling/ }).click();
  await expect(cards).toContainText('sortwise');
  await expectNothingLeftInvisible(page);

  await page.getByRole('button', { name: /^All/ }).click();
  await expect(cards).toHaveCount(4);
  await expectNothingLeftInvisible(page);
});

test('project cards are visible after opening a project and going back', async ({ page }) => {
  await page.goto('/projects/');
  await expectNothingLeftInvisible(page);
  await page.getByTestId('project-card').filter({ hasText: 'LifeLens' }).getByRole('link').click();
  await expect(page).toHaveURL(/\/projects\/lifelens\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/projects\/$/);
  await expect(page.getByTestId('project-card')).toHaveCount(4);
  await expectNothingLeftInvisible(page);
});

test('project cards are visible when the header link leads back from a project page', async ({ page, isMobile }) => {
  await page.goto('/projects/sortwise/');
  await openPrimaryNav(page, isMobile);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await expect(page.getByTestId('project-card')).toHaveCount(4);
  await expectNothingLeftInvisible(page);
});

test('the notes list is visible after opening a note and going back', async ({ page }) => {
  await page.goto('/notes/');
  await expectNothingLeftInvisible(page);
  await page.getByRole('link', { name: /reranking/i }).first().click();
  await expect(page).toHaveURL(/\/notes\/reranking-metric-mismatch\/$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/notes\/$/);
  await expectNothingLeftInvisible(page);
});
