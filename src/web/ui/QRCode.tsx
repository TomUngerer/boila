import { useMemo } from "react";
import qrcode from "qrcode-generator";

/** An SVG QR code; also returns the markup so it can be downloaded. */
export function qrSvg(value: string, color = "#222222", bg = "#ffffff") {
  const q = qrcode(0, "M");
  q.addData(value);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="${bg}"/><path d="${d}" fill="${color}"/></svg>`;
}

export default function QRCode({ value, size = 220, label = "QR code" }: { value: string; size?: number; label?: string }) {
  const markup = useMemo(() => qrSvg(value), [value]);
  return <span className="qr" role="img" aria-label={label} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
