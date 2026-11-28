/**
 * Input validation and PowerShell escaping utilities.
 */

export function validateHostname(value: string): string | null {
  if (!value) return 'Required';
  if (value.length > 15) return 'Max 15 characters';
  if (!/^[a-zA-Z0-9-]+$/.test(value)) return 'Only letters, digits, hyphens';
  if (/^-|-$/.test(value)) return 'No leading/trailing hyphen';
  if (/^\d+$/.test(value)) return 'Cannot be all digits';
  return null;
}

export function validateClusterName(value: string): string | null {
  return validateHostname(value);
}

export function validateNodesDiffer(n1: string, n2: string): string | null {
  if (n1 && n2 && n1.toLowerCase() === n2.toLowerCase()) return 'Nodes must have different hostnames';
  return null;
}

export function validateAlias(value: string): string | null {
  if (!value) return 'Required';
  if (/[\x00-\x1f\x7f]/.test(value)) return 'Control characters not allowed';
  if (/[`]/.test(value)) return 'Backticks not allowed';
  if (/\$\(/.test(value)) return 'Sub-expression syntax not allowed';
  return null;
}

export function validatePath(value: string): string | null {
  if (!value) return 'Required';
  if (/[\x00-\x1f\x7f]/.test(value)) return 'Control characters not allowed';
  if (/[`]/.test(value)) return 'Backticks not allowed';
  if (/\$\(/.test(value)) return 'Sub-expression syntax not allowed';
  return null;
}

export function validateDate(value: string): string | null {
  if (!value) return 'Required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Must be YYYY-MM-DD';
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12) return 'Invalid month';
  if (d < 1 || d > 31) return 'Invalid day';
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return 'Invalid date';
  return null;
}

/**
 * Wrap a value in a PowerShell single-quoted string with proper escaping.
 * In PS single-quoted strings the only escape is '' for a literal single quote.
 * Unicode curly quotes are normalised to ASCII equivalents first.
 */
export function psQuote(value: string): string {
  const normalised = value
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"');
  return "'" + normalised.replace(/'/g, "''") + "'";
}

/**
 * Copy text to clipboard with execCommand fallback for non-HTTPS contexts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  try {
    if (typeof document === 'undefined') return false;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch { return false; }
}
