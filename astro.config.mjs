// @ts-check
import { defineConfig } from "astro/config";

// Fully static, one page (src/pages/index.astro), served by Cloudflare Pages.
// The simulator runs in the browser alone: nothing here needs Node at runtime.
export default defineConfig({
  base: "/",
  build: { assets: "assets" },
});
