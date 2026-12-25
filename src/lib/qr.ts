// QR codes made on the device, so a join link (which holds the screen key)
// never goes to an outside service.

import qrcode from 'qrcode-generator';

/** The dark squares of a QR code for `text`, row by row. */
export function qrModules(text: string): boolean[][] {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => qr.isDark(r, c)));
}

/** One SVG path drawing every dark square, for a crisp code at any size. */
export function qrPath(modules: boolean[][]): string {
  let d = '';
  modules.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (dark) d += `M${c} ${r}h1v1h-1z`;
    }),
  );
  return d;
}
