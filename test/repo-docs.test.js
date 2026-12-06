// Rules of the repository that prose alone did not keep:
// - the version is stamped by release.yml only: the three places it stamps stay 0.0.0-dev in the repository;
// - README.md is where the card options are documented: its options table and the schema
//   (src/schema/config.ts) list the same options. Removed options are in the schema only (they warn).
import { describe, it, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { cardConfigSchema } from "../src/schema/config.ts";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("version", () => {
  const DEV = "0.0.0-dev";
  it("package.json keeps 0.0.0-dev", () => {
    expect(JSON.parse(read("package.json")).version).toBe(DEV);
  });
  it("the integration manifest keeps 0.0.0-dev", () => {
    const manifest = JSON.parse(
      read("custom_components/floorplan3d/manifest.json"),
    );
    expect(manifest.version).toBe(DEV);
  });
  it("the card entry keeps 0.0.0-dev", () => {
    expect(read("src/floorplan3d-card.ts")).toContain(
      `const VERSION = "${DEV}";`,
    );
  });
});

describe("README options table", () => {
  // the table under "## Add the card": rows start with | `option` |
  const section = read("README.md")
    .split(/^## /m)
    .find((s) => s.startsWith("Add the card"));
  const documented = [...section.matchAll(/^\| `([a-z_]+)`/gm)].map(
    (m) => m[1],
  );
  // removed(): the schema that expects "nothing"
  const shape = cardConfigSchema.shape;
  const isRemoved = (k) => shape[k].expected === "nothing";
  const options = Object.keys(shape).filter(
    (k) => k !== "type" && !isRemoved(k),
  );

  it("finds the table", () => {
    expect(documented.length).toBeGreaterThan(10);
  });
  it("documents every option of the schema", () => {
    expect(options.filter((k) => !documented.includes(k))).toEqual([]);
  });
  it("lists no option the schema does not have (or has removed)", () => {
    expect(documented.filter((k) => !options.includes(k))).toEqual([]);
  });
});
