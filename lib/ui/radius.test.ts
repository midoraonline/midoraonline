import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Dashboards (admin, merchant, customer) and their shared parts follow one radius scale (AGENTS.UI.md §6a):
// surfaces and controls rounded-xl/lg, things inside them rounded-md, pills rounded-full.
const ROOTS = ["app/(admin)", "app/(merchant)", "app/(customer)", "components/dashboard", "components/admin", "components/settings"];
const OFF_SCALE = /(?<![\w-])rounded(?:-(?:t|b|l|r|tl|tr|bl|br|s|e))?(?:-(?:2xl|3xl|sm|\[[^\]]+\]))?(?![\w\[-])/g;
const ALLOWED = /^rounded(?:-(?:t|b|l|r|tl|tr|bl|br|s|e))?-(?:md|lg|xl|full|none)$/;
const BUTTON_MD = /className=(?:"|\{`)[^"`]*\binline-flex\b[^"`]*\b(?:h-(?:9|10|11)|min-h-(?:9|10|11))\b[^"`]*\brounded-md\b|className=(?:"|\{`)[^"`]*\b(?:h-(?:9|10|11)|min-h-(?:9|10|11))\b[^"`]*\brounded-md\b[^"`]*\binline-flex\b/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith(".tsx") ? [path] : [];
  });
}

const sources = ROOTS.flatMap(files).map((path) => ({ path, text: readFileSync(path, "utf8") }));

describe("dashboard radius scale", () => {
  it("uses only rounded-md, -lg, -xl and -full (no 2xl, sm, bare rounded or one-off values)", () => {
    const bad = sources.flatMap(({ path, text }) =>
      [...text.matchAll(OFF_SCALE)].filter((m) => !ALLOWED.test(m[0])).map((m) => `${path}:${text.slice(0, m.index).split("\n").length} ${m[0]}`),
    );
    expect(bad).toEqual([]);
  });

  it("gives buttons the control radius, not the inner one", () => {
    expect(sources.filter(({ text }) => BUTTON_MD.test(text)).map((s) => s.path)).toEqual([]);
  });
});
