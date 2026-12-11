import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The (app) layout does not redirect logged-out users and there is no middleware,
// so every contractor page must guard itself.
const APP_DIR = path.resolve(__dirname, "../../app/(app)");

function findPages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findPages(full);
    return entry.name === "page.tsx" ? [full] : [];
  });
}

describe("(app) page auth guards", () => {
  const pages = findPages(APP_DIR);

  it("finds the contractor pages", () => {
    expect(pages.length).toBeGreaterThan(0);
  });

  it.each(pages.map((p) => [path.relative(APP_DIR, p), p]))(
    "%s redirects to /login when there is no user",
    (_name, file) => {
      const source = readFileSync(file, "utf8");
      expect(source).toMatch(/auth\.getUser\(\)/);
      expect(source).toMatch(/if \(!user\)\s*\{?\s*redirect\("\/login"\)/);
    },
  );
});
