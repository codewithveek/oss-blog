/**
 * Turns what someone typed into a link into a safe href, or null.
 * "example.com/page" gets https://; site paths (/about), anchors (#intro),
 * mailto: and tel: are kept; any other scheme (javascript:, data:) is refused.
 */
export function normalizeLinkHref(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (/^(\/(?!\/)|#|\?)/.test(value)) return value;
  if (/^(mailto|tel):/i.test(value)) return value;
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
    try {
      const url = new URL(value);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return `mailto:${value}`;
  const withProtocol = `https://${value.replace(/^\/\//, "")}`;
  try {
    const url = new URL(withProtocol);
    return url.hostname.includes(".") || url.hostname === "localhost" ? url.href : null;
  } catch {
    return null;
  }
}
