import { test, expect } from '@playwright/test';

test.describe('projects index', () => {
  test('lists all published projects and filters by category without a network call', async ({ page }) => {
    await page.goto('/projects/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Projects');
    await expect(page.getByTestId('project-card')).toHaveCount(4);
    await expect(page.getByRole('status')).toContainText('4 projects');

    await page.getByRole('button', { name: /^AI \/ ML/ }).click();
    await expect(page.getByTestId('project-card')).toHaveCount(2);
    await expect(page.getByRole('status')).toContainText('2 projects');
    await expect(page.getByRole('button', { name: /^AI \/ ML/ })).toHaveAttribute('aria-pressed', 'true');

    await page.getByRole('button', { name: /^Tooling/ }).click();
    await expect(page.getByTestId('project-card')).toHaveCount(1);
    await expect(page.getByTestId('project-card')).toContainText('sortwise');

    await page.getByRole('button', { name: /^All/ }).click();
    await expect(page.getByTestId('project-card')).toHaveCount(4);
  });

  test('renders every card and the result count with JavaScript disabled', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(`${baseURL}/projects/`);
    await expect(page.getByTestId('project-card')).toHaveCount(4);
    await context.close();
  });
});

test.describe('project detail pages', () => {
  for (const slug of ['agentic-rag', 'lifelens', 'person-of-interest', 'sortwise']) {
    test(`${slug} renders with one h1 and a repo link`, async ({ page }) => {
      await page.goto(`/projects/${slug}/`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByRole('link', { name: /Source on GitHub/ })).toHaveAttribute(
        'href',
        /^https:\/\/github\.com\/ssuresh808\//,
      );
    });
  }

  test('evidence rows show value, method, and source without hover', async ({ page }) => {
    await page.goto('/projects/agentic-rag/');
    const table = page.getByRole('table', { name: 'Evidence' });
    await expect(table).toContainText('0.594 to 0.639');
    await expect(table).toContainText('answer-string containment');
    await expect(table.getByRole('link', { name: /experiments\.md/ }).first()).toBeVisible();
    expect(await page.locator('body').innerText()).not.toMatch(/\b0\.48\b|\b0\.65\b/);
  });

  test('the live demo is linked with no paused notice on the page or its card', async ({ page }) => {
    await page.goto('/projects/lifelens/');
    const demo = page.getByRole('link', { name: /^Live app \(opens/ });
    await expect(demo).toHaveAttribute('href', 'https://lifelens-two.vercel.app');
    await expect(page.locator('body')).not.toContainText(/paused/i);
    await page.goto('/projects/');
    const card = page.getByTestId('project-card').filter({ hasText: 'LifeLens' });
    await expect(card).toContainText('Live demo');
    await expect(card).not.toContainText(/paused/i);
  });

  test('the LifeLens page describes the guards and checks the app has today', async ({ page }) => {
    await page.goto('/projects/lifelens/');
    const main = page.getByRole('main');
    await expect(main).toContainText('rate-limits per visitor and per network, enforces a daily budget');
    await expect(main).toContainText('More than 400 automated tests');
    await expect(main).toContainText('sends nine real requests through the app and makes 32 pass or fail assertions');
    await expect(main).toContainText('Answers are held to a JSON schema as they are written');
    await expect(main).toContainText('growing the answer check from nine cases to fifty');
    await expect(main.getByRole('link', { name: /^Architecture and design decisions/ })).toBeVisible();
    await expect(main).not.toContainText(/per IP|per-IP|six design decisions|parsed tolerantly|free-tier/);
  });

  test('synthetic numbers are labeled in the same row', async ({ page }) => {
    await page.goto('/projects/person-of-interest/');
    const rows = page.getByRole('table', { name: 'Evidence' }).getByRole('row');
    const count = await rows.count();
    expect(count).toBeGreaterThan(1);
    for (let i = 1; i < count; i++) {
      await expect(rows.nth(i)).toContainText('synthetic corpus');
      await expect(rows.nth(i)).toContainText('Pipeline validation');
    }
  });

  test('repo facts show the as-of date and hide zero stars', async ({ page }) => {
    await page.goto('/projects/sortwise/');
    await expect(page.getByText(/Repository last updated/)).toBeVisible();
    await expect(page.locator('body')).not.toContainText('0 stars');
  });
});

test.describe('evidence table typography (desktop)', () => {
  test.skip(({ isMobile }) => isMobile, 'stacked layout on phones is covered by the a11y suite');
  test('row headers read as sentence-case text and values stay on one line', async ({ page }) => {
    await page.goto('/projects/agentic-rag/');
    const table = page.getByRole('table', { name: 'Evidence' });
    const rowHeader = table.locator('tbody th').first();
    expect(await rowHeader.evaluate((el) => getComputedStyle(el).textTransform)).toBe('none');
    expect(await rowHeader.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/Inter/);
    const values = table.locator('tbody td[data-label="Value"]');
    const count = await values.count();
    for (let i = 0; i < count; i++) {
      const lines = await values.nth(i).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getClientRects().length;
      });
      expect(lines, `value ${i} wraps`).toBe(1);
    }
  });
});
