// The link preview picture, written to dist/og.png by the build. The
// drawing is in app/ogImage.ts; PageHead.astro names this address in its
// Open Graph tags.

import type { APIRoute } from "astro";

import { ogPng } from "../app/ogImage.ts";

export const GET: APIRoute = () => {
  const png = ogPng();
  // A copy with a plain ArrayBuffer behind it, which is what a body takes.
  return new Response(new Uint8Array(png).buffer, {
    headers: { "Content-Type": "image/png" },
  });
};
