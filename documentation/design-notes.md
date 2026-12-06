# Design notes and limitations

## Geometry and units

Plot dimensions and setbacks are accepted in metres or feet. Geometry is normalized to metres for room placement, the SVG blueprint, the edit API, and the 3D viewer. The buildable rectangle starts at the left/front setback and is constrained by all four setbacks.

The planner places rooms in a deterministic rectangular grid. It considers several grid orientations, uses stable room-size requirements, and rejects configurations where each requested room cannot meet those minimum dimensions. The API validates all edited room bounds and pairwise overlaps on the same floor.

## Current conceptual scope

- Only rectangular plots are supported. The road-facing side is saved as project metadata but does not rotate/reorient room placement.
- Room layout is a deterministic grid, not a code-aware architectural optimizer. It does not create verified corridor/egress paths, structural grids, plumbing routes, or locally compliant stair geometry.
- Additional floors repeat the residential room set as a starting concept; parking is kept on the ground floor.
- Door swings and windows are symbolic in 2D. The 3D viewer is a procedural architectural cutaway with glazed facades, balconies/terraces, a flat roof, site planting, and simple furniture meshes; it is not an AI photorealistic render and does not model construction-ready openings or details.
- Starter furniture can be numerically moved and quarter-turned. The API validates room containment and prevents footprint overlaps; drag/drop placement, furniture resizing, and custom furniture catalogs are not included.
- Wall height is fixed at 3 m, wall thickness at 0.12 m, and there is no first-person walkthrough or structural/facade editing.
- Cost quantities use explicitly approximate generic assumptions and user-editable rates. No region-specific pricing or construction compliance is implied.
- PDF export is a conceptual report and plan, not a scaled construction document. A 3D snapshot is not embedded.
- Recommendations are local rule-based text. No LLM integration or API credentials are used.

## Persistence

Projects, plot details, floors, rooms, furniture, design settings, and cost estimates are stored in SQLite tables. Set `PLOT2HOME_DATABASE_URL` before starting the API to configure an alternate SQLAlchemy URL.
