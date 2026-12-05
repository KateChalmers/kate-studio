import { expect, test } from '@playwright/test';

const PAGES = [
  { path: '/', heading: /fewer physical samples/i },
  { path: '/services/', heading: /fixed prices/i },
  { path: '/samples/', heading: /3D samples/i },
  { path: '/samples/linen-midi-skirt/', heading: /linen midi skirt/i },
  { path: '/about/', heading: /kate/i },
  { path: '/contact/', heading: /tell me about your styles/i },
];

for (const { path, heading } of PAGES) {
  test(`${path} renders and is noindex on the preview`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('sample room lists every garment', async ({ page }) => {
  await page.goto('/samples/');
  await expect(page.locator('.garment-card')).toHaveCount(3);
  await expect(page.getByText('Sample asset').first()).toBeVisible();
});

test('garment viewer loads the model and switches colourway', async ({ page }) => {
  await page.goto('/samples/linen-midi-skirt/');
  const root = page.locator('[data-garment-viewer]');
  await expect(root).toHaveAttribute('data-loaded', 'true', { timeout: 30_000 });

  const viewer = page.locator('model-viewer');
  const variants = await viewer.evaluate((el: any) => el.availableVariants);
  expect(variants).toEqual(['oat', 'sage', 'clay']);

  await page.getByRole('radio', { name: 'Colourway: Sage' }).check();
  await expect(page.locator('legend [data-current]')).toHaveText('Sage');
  await expect.poll(() => viewer.evaluate((el: any) => el.variantName)).toBe('sage');

  // The rendered garment really changed colour: sample the canvas at the centre, where the skirt is.
  const centre = () =>
    viewer.evaluate(async (el: any) => {
      const img = new Image();
      img.src = el.toDataURL('image/png');
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      return Array.from(ctx.getImageData(Math.floor(img.width / 2), Math.floor(img.height * 0.6), 1, 1).data.slice(0, 3));
    });
  await page.getByRole('radio', { name: 'Colourway: Oat' }).check();
  await page.waitForTimeout(500);
  const oat = await centre();
  await page.getByRole('radio', { name: 'Colourway: Clay' }).check();
  // Clay is much redder than oat: red stays high while green drops.
  await expect.poll(async () => {
    const clay = await centre();
    return oat[1] - clay[1] > 30 && clay[0] - clay[1] > oat[0] - oat[1];
  }).toBe(true);
});

test('swatches work from the keyboard', async ({ page }) => {
  await page.goto('/samples/tencel-wrap-dress/');
  await page.getByRole('radio', { name: 'Colourway: Ink' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Colourway: Rust' })).toBeChecked();
  await expect(page.locator('legend [data-current]')).toHaveText('Rust');
});

test('contact form shows success when the function accepts it', async ({ page }) => {
  let posted = '';
  await page.route('**/api/contact', async (route) => {
    posted = route.request().postData() ?? '';
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
  await page.goto('/contact/');
  await page.getByLabel('Your name').fill('Ana');
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('About your styles').fill('Three linen dresses for a pre-order drop in May.');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByRole('status')).toHaveText(/on its way/);
  expect(posted).toContain('ana@example.com');
  await expect(page.getByLabel('Your name')).toHaveValue('');
});

test('contact form shows field errors from the function', async ({ page }) => {
  await page.route('**/api/contact', (route) =>
    route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({ ok: false, errors: { email: 'Please add a valid email address.' } }),
    }),
  );
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByText('Please add a valid email address.')).toBeVisible();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('status')).toHaveText(/check the highlighted/);
});
