// @ts-check
import { defineConfig } from "astro/config";

// Fully static: the simulator (src/pages/index.astro) and the changelog,
// served by Cloudflare Pages.
// The simulator runs in the browser alone: nothing here needs Node at runtime.
export default defineConfig({
  base: "/",
  build: { assets: "assets" },
  vite: {
    build: {
      // Astro builds for "esnext", so the CSS minifier writes the newest
      // syntax it knows: nested rules, and media queries as ranges
      // (width>=56.25rem). A browser from before 2023 drops those whole,
      // and the layout with them. With this floor it writes both out the
      // long way; the page needs about these browsers anyway (:has(),
      // container units, dvh). iOS is named on its own: without it the
      // minifier drops -webkit-text-size-adjust, which only iOS reads.
      cssTarget: ["chrome111", "edge111", "firefox113", "safari16", "ios16"],
    },
  },
});
