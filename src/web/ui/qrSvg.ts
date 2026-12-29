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

/** The same as a picture, for a phone's photos or to print. */
export async function qrPng(value: string, size = 1024) {
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(qrSvg(value).replace("<svg ", `<svg width="${size}" height="${size}" `))}`;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(img, 0, 0, size, size);
  return c.toDataURL("image/png");
}
