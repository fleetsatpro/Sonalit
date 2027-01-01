import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  { path: '/', heading: /one platform for fleets, convoys, containers and security/i },
  { path: '/fleet-management', heading: /where your vehicles are/i },
  { path: '/convoy-management', heading: /plan each convoy/i },
  { path: '/container-delivery', heading: /containers from booking to delivery/i },
  { path: '/security-operations', heading: /alerts into a coordinated response/i },
  { path: '/technology', heading: /handles operational data/i },
  { path: '/about', heading: /move cargo and keep it safe/i },
  { path: '/contact', heading: /tell us about your operation/i },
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
    const main = page.locator('main');
    await expect(main.locator('a[href="mailto:ops@sonalit.com"]')).toBeVisible();
    await expect(main.locator('a[href="mailto:support@sonalit.com"]')).toBeVisible();
    await expect(main.locator('a[href="/login"]')).toBeVisible();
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
