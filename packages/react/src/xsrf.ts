export function xsrfHeaders(cookieName = "XSRF-TOKEN"): Record<string, string> {
  if (typeof document === "undefined") {
    return {};
  }
  const prefix = `${cookieName}=`;
  const cookie = document.cookie.split("; ").find((entry) => entry.startsWith(prefix));
  return cookie === undefined
    ? {}
    : { "X-XSRF-TOKEN": decodeURIComponent(cookie.slice(prefix.length)) };
}
