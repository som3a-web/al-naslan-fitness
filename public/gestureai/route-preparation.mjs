/** Read-only host route preparation. Never clicks, navigates, enters fields or
 * grants action permission. Candidates need both the public source catalogue
 * and a current native registered anchor; no model text or customer commands. */
export function preparePublicRoutes({ root, entries, catalog, prefetch, limit = 8 }) {
  if (!root?.isConnected || typeof entries !== 'function' || typeof prefetch !== 'function' || !Array.isArray(catalog) || catalog.length > 256 || !Number.isInteger(limit) || limit < 1 || limit > 8) throw Error('BOUNDED_PUBLIC_ROUTE_PREPARATION_REQUIRED');
  const doc = root.ownerDocument, win = doc.defaultView;
  const paths = new Set(catalog.filter(row => row?.selector === 'main' && typeof row.path === 'string' && /^\/(?:[A-Za-z0-9_-]+\/?)*$/.test(row.path)).map(row => row.path));
  const prepared = new Set();
  let disposed = false, scheduled = false, attempts = 0;
  const scan = () => {
    scheduled = false;
    if (disposed || !root.isConnected || doc.hidden || !win) return;
    if (attempts >= limit || [...paths].every(path => path === doc.location.pathname || prepared.has(path))) return;
    const registry = entries();
    for (const link of root.querySelectorAll('a[href]')) {
      if (attempts >= limit) break;
      if (!link.isConnected || !registry?.has(link) || link.hasAttribute('target') || link.hasAttribute('download') || link.hasAttribute('ping') || link.closest('form,[data-gestureai-private],[data-private]')) continue;
      let url;
      try { url = new URL(link.getAttribute('href'), doc.location.href); } catch { continue; }
      if (url.origin !== doc.location.origin || url.username || url.password || url.search || url.pathname === doc.location.pathname || !paths.has(url.pathname) || prepared.has(url.pathname)) continue;
      prepared.add(url.pathname);
      attempts++;
      // The router owns payload/cache invalidation. No automatic refresh loop.
      try { prefetch(url.pathname, { onInvalidate: () => prepared.delete(url.pathname) }); } catch { /* Leave this attempt terminal until a new page interaction. */ }
    }
  };
  const schedule = () => { if (!disposed && !scheduled) { scheduled = true; queueMicrotask(scan); } };
  const observer = new MutationObserver(schedule);
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
  doc.addEventListener('visibilitychange', schedule);
  schedule();
  return () => { disposed = true; observer.disconnect(); doc.removeEventListener('visibilitychange', schedule); };
}
