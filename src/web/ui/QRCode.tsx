import { useMemo } from "react";
import { qrSvg } from "./qrSvg";

export default function QRCode({ value, size = 220, label = "QR code" }: { value: string; size?: number; label?: string }) {
  const markup = useMemo(() => qrSvg(value), [value]);
  return <span className="qr" role="img" aria-label={label} style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: markup }} />;
}
