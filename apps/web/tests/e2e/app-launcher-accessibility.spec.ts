import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function seedUser(page: Page, role: string) {
  await page.addInitScript(({ user }: { user: object }) => {
    localStorage.setItem('sonalit-auth', JSON.stringify({ state: { user }, version: 0 }));
  }, {
    user: {
      id: 'launcher-e2e-user',
      name: 'Launcher E2E User',
      email: 'launcher-e2e@example.invalid',
      role,
      org_id: 'org-launcher-e2e',
    },
  });
}

async function stubApi(page: Page) {
  await page.route('**/api/**', route => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: 'Launcher E2E endpoint not stubbed' }),
  }));
}

test.describe('Orbit application launcher accessibility', () => {
  test('supports keyboard navigation, folder back/close and focus restoration for non-admin users', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedUser(page, 'dispatcher');
    await stubApi(page);
    await page.goto('/command');

    const opener = page.getByRole('button', { name: 'Open apps' });
    await expect(opener).toBeVisible();
    await opener.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toHaveAccessibleName('Choose a workspace');
    await expect(dialog.getByText('Intelligence Centre', { exact: true })).toHaveCount(0);

    const groupButtons = dialog.locator('.sonalit-app-launcher__group');
    await expect(groupButtons.first()).toBeVisible();
    await groupButtons.first().focus();
    const before = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).not.toBe(before);

    const selectedGroup = await page.evaluate(() =>
      document.activeElement?.getAttribute('aria-label')?.split(',')[0] ?? '',
    );
    expect(selectedGroup).not.toBe('');
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveAccessibleName(selectedGroup);
    await expect(dialog.getByRole('heading', { name: selectedGroup, exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('heading', { name: 'Choose a workspace' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    const targetSize = await opener.evaluate(element => {
      const rect = element.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    });
    expect(targetSize.width).toBeGreaterThanOrEqual(44);
    expect(targetSize.height).toBeGreaterThanOrEqual(44);
  });

  test('shows the Intelligence Centre workspace only to administrators', async ({ page }) => {
    await seedUser(page, 'admin');
    await stubApi(page);
    await page.goto('/command');

    const opener = page.getByRole('button', { name: 'Open apps' });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: 'Choose a workspace' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /Intelligence Centre, 1 applications/ })).toBeVisible();

    const accessibility = await new AxeBuilder({ page })
      .include('#sonalit-app-launcher')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .disableRules(['color-contrast'])
      .analyze();
    expect(accessibility.violations).toEqual([]);
  });
});
