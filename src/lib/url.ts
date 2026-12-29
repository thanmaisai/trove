/**
 * Puts filters into the address. The page is the same one, so this skips the request to the server
 * that router.push would make. Next.js still tells useSearchParams about it.
 */
export function showParams(path: string, params: URLSearchParams) {
  window.history.pushState(null, '', params.size ? `${path}?${params}` : path);
}
