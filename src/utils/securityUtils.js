// Security & Privacy Utility Functions for TN NEXORA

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
 * Mask API keys, tokens, or credentials when Privacy Mode is enabled.
 * e.g., "gsc-oauth-service-account" -> "gsc-••••••••••••"
 */
export function maskApiKey(key, isPrivacyOn) {
  if (!isPrivacyOn || !key) return key;
  if (key.length <= 6) return '••••••••';
  return key.substring(0, 4) + '••••••••••••' + key.substring(key.length - 3);
}



