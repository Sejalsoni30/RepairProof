import QRCode from 'qrcode'

export async function generateQrDataUrl(text: string, width = 280): Promise<string> {
  return QRCode.toDataURL(text, {
    width,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111827',
      light: '#FFFFFF',
    },
  })
}

export function buildShopPortalUrl(shareToken: string): string {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
  return `${origin}/shop/${encodeURIComponent(shareToken)}`
}
