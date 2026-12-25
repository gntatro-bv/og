import { useMemo } from 'react';
import { qrModules, qrPath } from '../lib/qr';

/** A QR code for `text`, drawn on this device. */
export default function QrCode({ text, label, size = 260 }: { text: string; label: string; size?: number }) {
  const { n, d } = useMemo(() => {
    const m = qrModules(text);
    return { n: m.length, d: qrPath(m) };
  }, [text]);
  const quiet = 4; // the plain margin scanners need
  return (
    <svg
      className="qr-code"
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${n + quiet * 2} ${n + quiet * 2}`}
      shapeRendering="crispEdges"
    >
      <rect x={-quiet} y={-quiet} width={n + quiet * 2} height={n + quiet * 2} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}
