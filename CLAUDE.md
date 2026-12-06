# floorplan3d-card — Home Assistant 3D floorplan

Custom Lovelace card (Three.js) that shows a house model (.glb) with every HA device on it: rooms come
from the model's fp tags and map to HA areas, devices of an area are placed by device type, and a robot
mower's live position (gps / xy through a calibration) is drawn on the lawn. The card is display only:
everything is configured by hand (through Claude Code) in the card YAML, nothing is edited or stored by
the card.

## Stack

- Vanilla custom element on Three.js (WebGLRenderer), bundled by Bun.build into `dist/`. bun is the one tool
  for install, lint, format, type check, test and build; the commands are in README.md "Development".
- `src/` is TypeScript with `.ts` import specifiers and only erasable syntax, so bun (or node) runs it
  directly for scripts/ and tools/.
- Code map: `src/floorplan3d-card.ts` is the element shell over `src/card-impl.ts` (lifecycle, hass update
  diff) and its parts in `src/card/`; when a part rebuilds or refreshes is the signal graph in
  `src/card/state.ts` (in-house core `src/signals.ts`); `src/view.ts` is the Three.js scene facade over
  `src/view/`. Each module's header comment says what it owns.
- Markers, room / object labels and the mower chip are GPU sprites (`src/view/billboards.ts`); icons are read
  from a hidden `<ha-state-icon>` / `<ha-icon>`. No DOM overlays in the scene.
- HA data comes from `hass.entities` / `hass.devices` / `hass.areas` / `hass.floors` (live, available to
  non-admin users): no websocket calls.
- Companion integration `custom_components/floorplan3d/`: serves the bundled card and registers it, and
  serves models read only to logged-in users. No storage, no websocket commands, no upload.
- Respect the HA theme CSS vars. Light and dark themes must both look right.

## Coordinates

Plan metres: x = east, y = north, z = height above floor. Three.js world:
`(x, floorElevation + z, -y)` so north is up in top view.

## Card YAML

The options are documented in `README.md`; the contracts are `src/schema/config.ts` and
`src/schema/layout.ts` (parse, defaults, warnings; unknown layout fields are kept as they are). The layout is
part of the card config (`layout:`); a new config replaces it. A removed option stays in the schema as
`removed(...)`, so a card that still sets it gets a console warning.

## Invariants

- Render loop only while connected; render when controls change or state is dirty.
- Rebuild markers only when registry objects change identity; a hass update only refreshes states.
- Billboards leave the sprite layer with their objects (`view._removeCss` / `_clearGroup`).

## Repo / delivery

- GitHub (`origin`) is the main remote; HACS installs it as an Integration from the release's
  `floorplan3d.zip` (the integration with the card bundled).
- `release.yml` runs after every green CI on main; the commit type picks the version (the rules: the header
  of `scripts/next-version.mjs`). Never bump versions by hand: the repository keeps `0.0.0-dev`
  (`test/repo-docs.test.js`).
- `bun run deploy` scp's dist + integration to the HA host (host from .env, not committed).
- `demo/index.html` runs the card on a mock `hass` for testing without HA. Verify with a headless browser
  screenshot.

<!-- claude-md-principles -->

## Single source of truth

Each fact lives in one place; everything else points there. A copy drifts when one side is edited, and then
nobody knows which is right.

- Design reasons and numbers go in the file's header comment and constants (e.g. the limits at the top of
  `tools/check-model.mjs`)
- Tool versions: `mise.toml`. Format: `bunfig.toml` `[fmt]`. Lint: `.oxlintrc.json`. Types: `tsconfig.json`
- The model format is `docs/model-builder-guide.md`, the card options are `README.md` (its options table is
  checked against the schema by `test/repo-docs.test.js`). Change them in the same commit as the behaviour.
- When two places disagree, decide which is the source, fix it, and delete the copy or make it point there.

## Determinism vs judgment

Only rules without exceptions move into scripts; target amounts and taste stay judgment.

- Keep scripts and checks apart from Claude's judgment, with the boundary fixed by a file shape (the contracts in
  `src/types/` and `src/schema/`, the model format checked by `tools/check-model.mjs`). Rules without exceptions
  are checks; taste and how good it looks (card YAML, render recipe) are judgment.
- Amounts judgment should settle on (ratios, counts) are shown as numbers and warnings, not failed. If they
  drift, fix the criterion, not a cap. What judgment adds defaults to the conservative side and records why.
- A reported bug gets a `bun test`, or a section of a headless check (`scripts/screenshot.mjs`,
  `scripts/*-check.mjs`), in the same change that fixes it.
- Progress is read from files (git log, CI runs, releases), not kept in notes.

## Writing skills

No skills yet. A skill under `.claude/skills/` holds only judgment criteria and the reasons the code lacks
(preferences, measurements, user decisions), points to the code's header for behaviour, and puts when to read
it and the symptoms (error text) in `description`.

## Writing CLAUDE.md

Policy: https://code.claude.com/docs/en/best-practices.

- Write only decisions not in the repo (what the user decided) and what reading the code misses. History is in
  git log, reasons in file headers.
- A rule that is not kept becomes a test or a lint rule. If nothing can fail for it, say so.
- Do not stack emphasis.
- Commit messages in English, conventional commits (the type picks the release, see Repo / delivery), the why
  in the body.
