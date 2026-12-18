import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import jsQR from 'jsqr';

export async function qrDataUrl(text: string, size = 512, dark = '#0b1f66', light = '#ffffff'): Promise<string> {
  return QRCode.toDataURL(text || ' ', { width: size, margin: 2, errorCorrectionLevel: 'M', color: { dark, light } });
}

export function wifiQr(ssid: string, password: string, encryption = 'WPA', hidden = false): string {
  return 'WIFI:T:' + encryption + ';S:' + ssid + ';P:' + password + ';' + (hidden ? 'H:true;' : '') + ';';
}

export function vcardQr(name: string, phone: string, email: string, org = ''): string {
  return ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + name, phone ? 'TEL:' + phone : '', email ? 'EMAIL:' + email : '', org ? 'ORG:' + org : '', 'END:VCARD'].filter(Boolean).join('\n');
}

export function barcodeDataUrl(text: string, format: 'CODE128' | 'EAN13' | 'UPC' | 'CODE39' = 'CODE128', width = 2, height = 100): string {
  const canvas = document.createElement('canvas');
  JsBarcode(canvas, text, { format, width, height, displayValue: true, margin: 10, background: '#ffffff', lineColor: '#111111' });
  return canvas.toDataURL('image/png');
}

export async function scanQr(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const found = jsQR(data.data, data.width, data.height);
  return found ? found.data : 'No QR code found';
}
