import { test, expect } from '@playwright/test';

test('about page carries the full experience, education, training, and skills', async ({ page }) => {
  await page.goto('/about/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('About');
  await expect(page.locator('#experience')).toContainText('FitBUX');
  await expect(page.locator('#experience')).toContainText('CloudWatch');
  await expect(page.locator('#education')).toContainText('Expected December 2027');
  await expect(page.locator('#education')).toContainText('Relevant coursework');
  await expect(page.locator('#training')).toContainText('ByteByteGo');
  await expect(page.locator('#training')).toContainText('SupportVectors');
  await expect(page.locator('#skills').getByRole('link', { name: 'FAISS' })).toHaveAttribute(
    'href',
    '/projects/person-of-interest/',
  );
  await expect(page.locator('#skills').getByRole('link', { name: 'SQL' })).toHaveAttribute(
    'href',
    '/about/#experience-fitbux',
  );
});

test('the B.A. card gives the completion date that the résumé gives, on both pages', async ({ page }) => {
  // public/resume.pdf says "B.A. in Business Management Economics, University of California, Santa Cruz, August 2025".
  for (const path of ['/', '/about/']) {
    await page.goto(path);
    const card = page.locator('#education li', { hasText: 'B.A. in Business Management Economics' });
    await expect(card).toContainText('University of California, Santa Cruz');
    await expect(card).toContainText('Completed August 2025');
  }
});

test('the experience anchor from the home page lands on the timeline', async ({ page }) => {
  await page.goto('/about/#experience-fitbux');
  await expect(page.locator('#experience-fitbux')).toBeInViewport();
});

test('no phone number is rendered on the about page', async ({ page }) => {
  await page.goto('/about/');
  expect(await page.locator('body').innerText()).not.toMatch(/\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4}/);
});

test('anchor targets are not hidden under the sticky header', async ({ page }) => {
  await page.goto('/about/');
  await page.evaluate(() => document.getElementById('experience-fitbux')?.scrollIntoView());
  await page.waitForFunction(() => window.scrollY > 0);
  const header = await page.locator('header').boundingBox();
  const target = await page.locator('#experience-fitbux').boundingBox();
  expect(header && target && target.y >= header.y + header.height).toBe(true);
});

test('skill evidence labels are short project names, not full titles', async ({ page }) => {
  await page.goto('/about/');
  const labels = page.locator('#skills li span.text-xs');
  const count = await labels.count();
  expect(count).toBeGreaterThan(10);
  for (let i = 0; i < count; i++) {
    const text = (await labels.nth(i).textContent())?.trim() ?? '';
    expect(text.length, `label "${text}" is too long`).toBeLessThanOrEqual(20);
  }
  await expect(page.locator('#skills li', { hasText: 'Qdrant' }).locator('span.text-xs')).toHaveText('Agentic RAG');
});

test('the FitBUX entry on the about page tells the fuller story; the home page keeps the short version', async ({ page }) => {
  await page.goto('/about/');
  const entry = page.locator('#experience-fitbux');
  await expect(entry).toContainText('Elastic Beanstalk');
  await expect(entry).toContainText('Tkinter');
  await expect(entry).toContainText('Vertex AI');
  await expect(entry).toContainText(/belongs to FitBUX/);
  await expect(entry.getByRole('heading', { level: 4 }).first()).toBeVisible();
  await page.goto('/');
  await expect(page.locator('#experience-fitbux')).not.toContainText('service account');
});

test('the FitBUX highlights are the three lines in the résumé the site serves, and the account names FastAPI, on both pages', async ({ page }) => {
  // Word for word what public/resume.pdf says under FitBUX, so the page and the download tell one story.
  const resumeLines = [
    'Built the Python and SQL data pipelines that assembled 1,000+ advisor-validated financial Q&A records, the dataset behind a production customer-guidance feature.',
    'Fine-tuned BERT (PyTorch, Hugging Face Transformers) on a financial-text corpus and used its embeddings to match customer questions to a 1,000-pair advisor-validated answer bank in production.',
    'Owned production deployment end to end: moved the model service from GCP Vertex AI to AWS (EC2, S3) and set up CloudWatch monitoring of the live service.',
  ];
  for (const path of ['/', '/about/']) {
    await page.goto(path);
    const entry = page.locator('#experience-fitbux');
    for (const line of resumeLines) {
      await expect(entry).toContainText(line);
    }
    await expect(entry).not.toContainText(/internal beta|not customers/i);
    await expect(entry).toContainText('FastAPI');
    await expect(entry).not.toContainText('Flask');
  }
});
