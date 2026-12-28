import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  { path: '/', heading: /movement.*made intelligible/i },
  { path: '/fleet-management', heading: /know the vehicle.*read the movement/i },
  { path: '/convoy-management', heading: /keep the convoy tied to its plan/i },
  { path: '/container-delivery', heading: /follow the container beyond the gate/i },
  { path: '/security-operations', heading: /treat every signal as a question/i },
  { path: '/technology', heading: /operating model behind every movement/i },
  { path: '/about', heading: /decisions between dispatch and delivery/i },
  { path: '/contact', heading: /operation loses context/i },
];

test.describe('Public Sonalit website', () => {
  for (const route of PUBLIC_ROUTES) {
    test(route.path + ' renders its public page', async ({ page }) => {
      await page.goto(route.path, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { level: 1 })).toContainText(route.heading);
      await expect(page.locator('main')).toBeVisible();
      await expect(page.locator('a[href="#"]')).toHaveCount(0);
    });
  }

  test('keeps operations, support and platform access distinct', async ({ page }) => {
    await page.goto('/contact');
    await expect(page.locator('a[href="mailto:ops@sonalit.io"]').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'support@sonalit.com', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Product support', exact: true })).toHaveAttribute('href', 'mailto:support@sonalit.com');
    await expect(page.getByRole('region', { name: 'Contact channels' }).getByRole('link', { name: 'Access Platform', exact: true })).toBeVisible();
  });

  test('mobile navigation exposes product and company routes', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menu = page.locator('details.nav-menu');
    await expect(menu).toBeVisible();
    await menu.locator('summary').click();
    await expect(menu.getByRole('link', { name: 'Fleet Management' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Technology' })).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Contact' })).toBeVisible();
  });

  test('platform access still links to the existing login route', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Access Platform' }).first()).toHaveAttribute('href', '/login');
  });
});
