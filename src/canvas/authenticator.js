function setupKey(value) {
  if (typeof value !== 'string') return '';
  const key = value.trim().replace(/[\s-]/g, '').replace(/=+$/, '').toUpperCase();
  return /^[A-Z2-7]{16,128}$/.test(key) ? key : '';
}

function qrImage(value) {
  if (typeof value !== 'string') return '';
  let svg = value.trim();
  if (/^data:image\/svg\+xml[;,]/i.test(svg)) {
    const separator = svg.indexOf(',');
    if (separator < 0) return '';
    const metadata = svg.slice(0, separator);
    if (/;base64$/i.test(metadata)) return svg;
    svg = svg.slice(separator + 1);
    if (!svg.trimStart().startsWith('<')) {
      try { svg = decodeURIComponent(svg); } catch { return ''; }
    }
  }
  // Supabase's SVG generator includes an XML declaration followed by a comment.
  // Neither is part of the QR drawing; accept and remove them before checking the SVG root.
  svg = svg.trim().replace(/^(?:(?:<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->)\s*)+/i, '');
  if (!/^<svg(?:\s|>)/i.test(svg)) return '';
  // Supabase's browser SDK already adds a data URL prefix. Encode only the SVG.
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function normalizeAuthenticatorEnrollment(data) {
  const directKey = setupKey(data?.totp?.secret);
  let uriKey = '';
  try {
    const uri = new URL(data?.totp?.uri);
    if (uri.protocol === 'otpauth:' && uri.hostname === 'totp') {
      uriKey = setupKey(uri.searchParams.get('secret'));
    }
  } catch {}
  if (!data?.id || !(directKey || uriKey) || (directKey && uriKey && directKey !== uriKey)) {
    throw new Error('Canvas could not prepare a valid authenticator key. Start a new setup.');
  }
  return {id: data.id, secret: directKey || uriKey, qrSource: qrImage(data?.totp?.qr_code)};
}

export function normalizeVerificationCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 6);
}
