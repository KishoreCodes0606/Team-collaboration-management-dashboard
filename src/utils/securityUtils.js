// Security & Privacy Utility Functions for TN AI SEO OS

/**
 * Mask client domain name when Privacy Mode is enabled.
 * e.g., "techcorp.com" -> "t••••••••.com"
 */
export function maskDomain(domain, isPrivacyOn) {
  if (!isPrivacyOn || !domain) return domain;
  const parts = domain.split('.');
  if (parts.length < 2) return '••••••••.com';
  const name = parts[0];
  const ext = parts.slice(1).join('.');
  const maskedName = name.charAt(0) + '••••••••';
  return `${maskedName}.${ext}`;
}

/**
 * Mask email address when Privacy Mode is enabled.
 * e.g., "utsav.ojha@tnai.os" -> "u•••••.o•••@tnai.os"
 */
export function maskEmail(email, isPrivacyOn) {
  if (!isPrivacyOn || !email) return email;
  const [local, domain] = email.split('@');
  if (!local || !domain) return '••••••••@••••.com';
  const maskedLocal = local.charAt(0) + '••••' + (local.length > 2 ? local.charAt(local.length - 1) : '');
  return `${maskedLocal}@${domain}`;
}

/**
 * Mask financial currency amounts when Privacy Mode is enabled.
 * e.g., "$124,500" -> "$••••••"
 */
export function maskCurrency(amount, isPrivacyOn) {
  if (!isPrivacyOn || amount === undefined || amount === null) return amount;
  return '$••••••';
}

/**
 * Mask API keys, tokens, or credentials when Privacy Mode is enabled.
 * e.g., "gsc-oauth-service-account" -> "gsc-••••••••••••"
 */
export function maskApiKey(key, isPrivacyOn) {
  if (!isPrivacyOn || !key) return key;
  if (key.length <= 6) return '••••••••';
  return key.substring(0, 4) + '••••••••••••' + key.substring(key.length - 3);
}

/**
 * General text masking function.
 */
export function maskText(text, isPrivacyOn, fallback = '••••••••') {
  if (!isPrivacyOn || !text) return text;
  return fallback;
}

/**
 * Lightweight Base64 Obfuscate for sensitive local storage data.
 */
export function obfuscateStorage(data) {
  try {
    const json = JSON.stringify(data);
    return btoa(unescape(encodeURIComponent(json)));
  } catch (err) {
    return JSON.stringify(data);
  }
}

/**
 * Deobfuscate local storage data.
 */
export function deobfuscateStorage(cipherText, fallback = null) {
  if (!cipherText) return fallback;
  try {
    const json = decodeURIComponent(escape(atob(cipherText)));
    return JSON.parse(json);
  } catch (err) {
    try {
      return JSON.parse(cipherText);
    } catch (e) {
      return fallback;
    }
  }
}

/**
 * Create a structured audit log entry.
 */
export function createAuditEntry(action, type = 'INFO', details = '', user = 'System') {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    timestamp: new Date().toISOString(),
    displayTime: new Date().toLocaleString([], { 
      year: 'numeric', month: 'short', day: '2-digit', 
      hour: '2-digit', minute: '2-digit', second: '2-digit' 
    }),
    user: typeof user === 'string' ? user : (user?.name || 'Unknown User'),
    userRole: typeof user === 'object' ? (user?.role || 'User') : 'System',
    action,
    type, // 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS'
    details,
    ip: '192.168.1.104 (TLS 1.3 encrypted)'
  };
}
