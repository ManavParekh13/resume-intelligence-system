import { test, expect } from '@playwright/test';
// pdf-parse's index.js runs a debug script when required without a parent module; use the library file
// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdfParse: (data: Buffer) => Promise<{ numpages: number; text: string }> = require('pdf-parse/lib/pdf-parse.js');

const SAMPLE_PROJECTS = ['High Frequency Order Matcher', 'DocuVerify OCR Pipeline', 'Static Blog Generator'];

test('import a resume, tailor it to the sample JD and download a one-page PDF', async ({ page, request }) => {
  const resumePdf = process.env.SAMPLE_RESUME_PDF;
  expect(resumePdf, 'run via `npm run test:e2e`').toBeTruthy();

  await page.goto('/');

  // 1. Master Profile -> Import from Resume (offline Heuristic parser is the default)
  await page.getByRole('button', { name: 'Master Profile', exact: true }).click();
  await page.getByRole('button', { name: /Import from Resume/ }).click();
  await page.locator('#resume-file-input').setInputFiles(resumePdf!);
  await page.getByRole('button', { name: /Extract & Review Data/ }).click();

  // 2. Review: confirm all high-confidence fields, save to the Master Profile
  await expect(page.getByText('Resume Import Review')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: /Confirm All Safe Fields/ }).click();
  await page.getByRole('button', { name: /Save Confirmed to Master Profile/ }).click();
  await expect(page.getByText('Resume Import Complete')).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: /View Master Profile/ }).click();

  // Every job and project in the uploaded resume is now in the Master Profile
  await expect(page.getByRole('button', { name: /^Experience\s*2$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Projects\s*3$/ }).click();
  for (const project of SAMPLE_PROJECTS) {
    await expect(page.getByText(project).first()).toBeVisible();
  }

  // 3. Resume Builder -> Load Sample JD -> offline provider -> Generate
  await page.getByRole('button', { name: 'Resume Builder', exact: true }).click();
  await page.getByRole('button', { name: 'Load Sample JD' }).click();
  await page.getByRole('button', { name: /Offline \/ Heuristic/ }).click();
  const generate = page.getByRole('button', { name: /Generate Resume/ });
  await expect(generate).toBeEnabled();
  await generate.click();

  // 4. Result: download the PDF and check it is a real, single-page resume of this candidate
  const downloadLink = page.getByRole('link', { name: /Download PDF/ });
  await expect(downloadLink).toBeVisible({ timeout: 120_000 });
  const href = await downloadLink.getAttribute('href');
  expect(href).toBeTruthy();

  const res = await request.get(href!);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe('application/pdf');
  const pdf = await pdfParse(await res.body());
  expect(pdf.numpages).toBe(1);
  expect(pdf.text).toContain('Test Candidate');
});
