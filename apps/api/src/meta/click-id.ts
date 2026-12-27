const CLICK_ID = /^fb\.\d\.\d+\..+$/;
const BROWSER_ID = /^fb\.\d\.\d+\.\d+/;

/**
 * Meta's `fbc` value. The `_fbc` cookie wins unless the page URL carries a newer click ID.
 * Without a cookie, Meta asks for subdomain index 1 and the time the click ID was first seen.
 */
export function buildFbc(
  pageUrl: string,
  cookie: string | undefined,
  now: Date,
): string | undefined {
  const fbclid = new URL(pageUrl).searchParams.get("fbclid");
  const saved = cookie && CLICK_ID.test(cookie) ? cookie : undefined;
  if (!fbclid || saved?.split(".")[3] === fbclid) return saved;
  return `fb.1.${now.getTime()}.${fbclid}`;
}

export function validFbp(cookie: string | undefined): string | undefined {
  return cookie && BROWSER_ID.test(cookie) ? cookie : undefined;
}
