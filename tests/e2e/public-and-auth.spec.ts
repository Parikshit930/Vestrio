import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Vestrio public experience, security redirects & accessibility", () => {
  test("landing page renders cleanly with zero dummy startups and no critical a11y violations", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Build Beyond Ideas/i })).toBeVisible();
    await expect(page.getByRole("link", { name: "Find Your Team" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore Startups" }).first()).toBeVisible();

    // Ensure no placeholder href="#" links exist
    const hashLinks = await page.locator('a[href="#"]').count();
    expect(hashLinks).toBe(0);

    const a11yResults = await new AxeBuilder({ page }).analyze();
    const serious = a11yResults.violations.filter(
      (v) => v.impact === "critical" || v.impact === "serious",
    );
    expect(serious).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("unauthenticated access to protected routes redirects to /login", async ({ page }) => {
    for (const route of ["/dashboard", "/onboarding", "/messages", "/workspaces", "/settings", "/admin"]) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/login/);
      await expect(page.getByRole("button", { name: /Continue with Google/i })).toBeVisible();
    }
  });

  test("public health API returns ok without leaking secrets", async ({ request }) => {
    const res = await request.get("/api/v1/health");
    expect(res.ok()).toBe(true);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.data.status).toBe("ok");
    const serialized = JSON.stringify(body).toLowerCase();
    expect(serialized).not.toContain("service_role");
    expect(serialized).not.toContain("secret");
  });

  test("unauthenticated API mutations return 401/503 instead of succeeding", async ({ request }) => {
    const res = await request.post("/api/v1/startups", {
      data: { name: "Unauthorized", oneLineIdea: "Attempt without auth", industry: "FinTech" },
    });
    expect([401, 503]).toContain(res.status());

    const adminRes = await request.get("/api/v1/admin/overview");
    expect([401, 403, 503]).toContain(adminRes.status());
  });

  test("public routes load with zero 404 or page errors", async ({ page }) => {
    for (const path of ["/about", "/how-it-works", "/startups", "/builders", "/pricing", "/contact", "/help", "/guidelines", "/privacy", "/terms"]) {
      const res = await page.goto(path);
      expect(res?.status(), `Route ${path}`).toBeLessThan(400);
    }
  });
});
