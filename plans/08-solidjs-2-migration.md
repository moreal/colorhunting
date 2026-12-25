Plan 08: SolidJS 2 Migration
============================

Status
------

 -  State: Done
 -  Depends on: Plans 01 to 07
 -  Commit message: `Migrate the app from React to SolidJS 2`


Goal
----

Replace React with SolidJS 2 without changing how the app looks or behaves. This
supersedes the framework choice made in plan 01.


Decisions
---------

 -  Visual baselines were captured from the React version before the migration.
    `mise run test-visual` compares the SolidJS version with the same images.
 -  Motion for React is replaced by CSS transitions for values that follow state,
    and by the Web Animations API in `src/motion` for enter, exit, and reorder
    motion. Motion's React components do not support SolidJS, and the app only
    needs a single easing with fixed durations.
 -  Storybook uses `storybook-solidjs-vite`, which requires Storybook 11.
 -  `@solidjs/testing-library` stays on `1.0.0-rc.2` until a stable release
    supports SolidJS 2.


Verification
------------

 -  [x] `mise run test`
 -  [x] `mise run test-visual`
 -  [x] `mise run lint`
 -  [x] `mise run format-check`
 -  [x] `mise run build`
