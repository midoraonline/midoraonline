/** 0.0432 → "4.3%". */
export function formatRate(ctr: number) {
  return `${(ctr * 100).toFixed(ctr > 0 && ctr < 0.01 ? 2 : 1)}%`;
}

/** Average place in Google results; 1 is the top. */
export function formatPlace(position: number | null) {
  return position === null ? "—" : position.toFixed(1);
}

/** Shows a Google page URL as its path, e.g. /products/red-shoes--123. */
export function pagePath(url: string) {
  try {
    const { pathname, search } = new URL(url);
    return decodeURIComponent(pathname + search) || "/";
  } catch {
    return url;
  }
}
