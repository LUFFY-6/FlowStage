export function printWithOrientation(mode: "a4-portrait" | "ppt-landscape") {
  if (typeof window === "undefined") return;
  const styleId = "flowstage-dynamic-page-style";
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent =
    mode === "ppt-landscape"
      ? "@page { size: 297mm 167mm landscape; margin: 0; }"
      : "@page { size: A4 portrait; margin: 0; }";

  window.print();
}
