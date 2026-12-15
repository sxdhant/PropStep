// Turbopack/webpack bundle maplibre-gl's own module in a way that `import.meta.url` (which maplibre-gl
// uses to locate its worker script at runtime) doesn't resolve to a fetchable URL. Serving the matching
// worker file as a static asset and pointing maplibregl.setWorkerUrl() at it sidesteps that entirely.
import { copyFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const src = require.resolve("maplibre-gl/dist/maplibre-gl-worker.mjs");
copyFileSync(src, new URL("../public/maplibre-gl-worker.mjs", import.meta.url));
