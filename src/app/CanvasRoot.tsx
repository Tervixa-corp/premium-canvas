"use client";

import dynamic from "next/dynamic";

// The Canvas app is a client-side, hash-routed application (auth redirects and
// deep links such as /#/workspace keep working exactly as before).
const CanvasApp = dynamic(() => import("@/canvas/entry"), {
  ssr: false,
  loading: () => (
    <div className="cv-boot" role="status" aria-live="polite">
      <span className="cv-boot-mark" />
      <p>canvas<i>.</i></p>
    </div>
  ),
});

export default function CanvasRoot() {
  return <CanvasApp />;
}
