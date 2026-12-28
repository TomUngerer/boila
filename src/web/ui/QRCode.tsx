import { useMemo } from "react";
import { qrSvg } from "./qrSvg";

export default function QRCode({ value, label = "QR code" }: { value: string; label?: string }) {
  const markup = useMemo(() => qrSvg(value), [value]);
  return <span className="qr" role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: markup }} />;
}
