import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  { path: '/', heading: /one operational picture/i },
  { path: '/fleet-management', heading: /manage fleet movement/i },
  { path: '/convoy-management', heading: /coordinate the convoy/i },
  { path: '/container-delivery', heading: /follow container movement/i },
  { path: '/security-operations', heading: /turn operational alerts/i },
  { path: '/technology', heading: /shared model for movement/i },
  { path: '/about', heading: /technology for operations/i },
  { path: '/contact', heading: /start with the operation/i },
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
    await expect(page.locator('a[href="mailto:ops@sonalit.com"]')).toBeVisible();
    await expect(page.locator('a[href="mailto:support@sonalit.com"]')).toBeVisible();
    await expect(page.locator('a[href="/login"]')).toBeVisible();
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
