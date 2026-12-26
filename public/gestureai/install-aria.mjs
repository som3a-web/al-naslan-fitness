/* global window, document, HTMLElement, HTMLInputElement, URL, MutationObserver, queueMicrotask, setInterval, clearInterval, location, AbortSignal */
/** Same public engine for Naslan, HandsAside and future sites. This host adapter
 * grants no tenant, model, microphone, spending or submission authority. */
export function sourcePlanningTopics(root, catalog) {
  if (
    !Array.isArray(catalog) ||
    catalog.length > 256 ||
    catalog.some(
      (row) =>
        !row ||
        typeof row.path !== "string" ||
        !/^\/(?:[A-Za-z0-9_-]+\/?)*$/.test(row.path) ||
        typeof row.selector !== "string" ||
        !/^(?:main|#[A-Za-z][A-Za-z0-9_-]{0,63})$/.test(row.selector) ||
        !Array.isArray(row.topics) ||
        row.topics.length > 12 ||
        row.topics.some(
          (t) => typeof t !== "string" || !t.trim() || t.length > 32,
        ),
    )
  )
    throw Error("Source hints exceed the existing public map contract");
  const topics = new Map(),
    doc = root.ownerDocument;
  for (const row of catalog) {
    if (doc.location.pathname !== row.path || !row.topics.length) continue;
    const nodes =
      row.selector === "main" && root.matches("main")
        ? [root]
        : [...root.querySelectorAll(row.selector)];
    if (nodes.length !== 1 || !nodes[0].isConnected) continue;
    const section = nodes[0],
      heading = section.querySelector("h1,h2,h3");
    for (const element of [section, ...(heading ? [heading] : [])])
      topics.set(element, row.topics);
    if (section.id)
      for (const link of root.querySelectorAll("a[href]")) {
        try {
          const url = new URL(link.getAttribute("href"), doc.location.href);
          if (
            url.origin === doc.location.origin &&
            url.pathname === doc.location.pathname &&
            !url.search &&
            !url.username &&
            !url.password &&
            decodeURIComponent(url.hash.slice(1)) === section.id
          )
            topics.set(link, row.topics);
        } catch {
          /* Invalid destinations remain unmodified and unauthorized. */
        }
      }
  }
  return topics;
}
export async function installAria({
  root,
  consent,
  assetBase = "/gestureai/v1/",
  pathPrefix = "/",
  publicIndex,
  sourceCapabilities,
  expectedSource,
  publicIndexUrl,
  contactPolicy,
  navigationResourceKey,
  clientNavigate,
}) {
  if (
    (consent !== undefined && !(consent instanceof HTMLInputElement)) ||
    (clientNavigate !== undefined && typeof clientNavigate !== "function")
  )
    throw Error("Explicit owner integration policy required");
  if (
    !(root instanceof HTMLElement) ||
    !root.isConnected ||
    (!(consent instanceof HTMLInputElement && consent.type === "checkbox") &&
      !(
        contactPolicy &&
        Object.keys(contactPolicy).sort().join() === "ownerApproved,purpose" &&
        contactPolicy.ownerApproved === true &&
        contactPolicy.purpose === "local-contact-edits"
      ))
  )
    throw Error(
      "A connected application root and explicit owner contact-editing policy or website consent are required",
    );
  const base = new URL(assetBase, window.location.href);
  if (
    base.origin !== window.location.origin ||
    base.search ||
    base.hash ||
    !base.pathname.endsWith("/") ||
    !(
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost"
    )
  )
    throw Error("Use pinned same-origin HTTPS Aria assets");
  if (
    !publicIndex?.complete ||
    publicIndex.origin !== window.location.origin ||
    publicIndex.pathPrefix !== pathPrefix
  )
    throw Error(
      "The complete owner-published current-origin website map is required",
    );
  if (
    sourceCapabilities &&
    (!expectedSource ||
      sourceCapabilities.version !== 1 ||
      sourceCapabilities.grantsActionAuthority !== false ||
      sourceCapabilities.origin !== window.location.origin ||
      sourceCapabilities.pathPrefix !== pathPrefix ||
      sourceCapabilities.tenant !== expectedSource.tenant ||
      !/^[a-f0-9]{64}$/.test(expectedSource.sourceHash) ||
      sourceCapabilities.sourceHash !== expectedSource.sourceHash ||
      !Array.isArray(sourceCapabilities.paths) ||
      JSON.stringify([...sourceCapabilities.paths].sort()) !==
        JSON.stringify(publicIndex.pages.map((p) => p.path).sort()))
  )
    throw Error(
      "Source capability tenant, version or website binding does not match the pinned installation",
    );
  const planningTopics = sourceCapabilities
    ? sourcePlanningTopics(root, sourceCapabilities.catalog)
    : null;
  const sdk = await import(new URL("widget-site.js", base).href),
    // Host-owner permission is separate from the customer's Aria contact
    // checkbox and the native server permit. This grants neither of those.
    allowed = () =>
      consent instanceof HTMLInputElement
        ? consent.checked
        : contactPolicy.ownerApproved === true,
    integration = sdk.createWebsiteIntegration({
      root,
      ...(navigationResourceKey ? {navigationResourceKey, armNavigationResources: attach => attach()} : {}),
      navigationAncestors: [
        root.closest("[data-aria-demo-shell]") ?? root,
        root.ownerDocument.scrollingElement,
      ].filter(Boolean),
      textFields: true,
      reversibleControls: true,
      personalData: allowed,
      personalPlanning: allowed,
      discoverPublicContent: true,
      sameOriginNavigation: { origin: window.location.origin, pathPrefix },
      browserHistory: {
        publicHashSections: true,
        homePath: pathPrefix === "/aria-demo/" ? "/aria-demo/index.html" : "/",
      },
      publicIndex,
      ...(planningTopics ? { planningTopics } : {}),
      publicControlState: (element) =>
        element.matches(
          'select,input[type="checkbox"],input[type="radio"],[role="radio"],[role="checkbox"],[role="combobox"],[aria-expanded]',
        ) &&
        !element.closest(
          "[data-private],[data-sensitive],[data-gestureai-ignore]",
        ),
    });
  // Source-described links must already belong to the native SDK registry.
  for (const target of integration.site.planningTopics?.keys() ?? [])
    if (target.matches("a") && !integration.site.entries.has(target))
      integration.site.planningTopics.delete(target);
  try {
    if (!window.GestureAI)
      await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = new URL("widget.js", base).href;
        script.dataset.gestureaiAria = "1";
        script.dataset.gestureaiPresentation = "customer";
        script.onload = resolve;
        script.onerror = () => reject(Error("Pinned Aria assets unavailable"));
        document.body.append(script);
      });
    if (!window.GestureAI?.registerVoiceSite)
      throw Error("The shared Aria engine is unavailable");
    window.GestureAI.registerVoiceSite(integration.site);
    // An owner-installed framework adapter handles only Aria's synthetic
    // same-origin public link activation. Physical website clicks and existing
    // application handlers keep their original behavior. Native action permits
    // and fresh destination verification still occur in the shared executor.
    const relayed = (event) => {
      if (!clientNavigate || event.isTrusted || event.defaultPrevented) return;
      const link = event.target?.closest?.("a[href]");
      if (
        !link ||
        !root.contains(link) ||
        link.hasAttribute("target") ||
        link.hasAttribute("download") ||
        link.hasAttribute("ping")
      )
        return;
      const url = new URL(link.href, location.href);
      if (
        url.origin !== location.origin ||
        url.username ||
        url.password ||
        url.search ||
        url.pathname === location.pathname ||
        !integration.site.publicIndex.pages.some(
          (page) => page.path === url.pathname,
        )
      )
        return;
      event.preventDefault();
      Promise.resolve(clientNavigate(url.pathname + url.hash)).catch(() =>
        window.GestureAI.pause(),
      );
    };
    root.addEventListener("click", relayed);
    let disposed = false,
      updating = false;
    const refresh = () => {
      if (disposed) return;
      if (!root.isConnected) {
        window.GestureAI.pause();
        return;
      }
      if (planningTopics) {
        planningTopics.clear();
        for (const [element, topics] of sourcePlanningTopics(
          root,
          sourceCapabilities.catalog,
        ))
          planningTopics.set(element, topics);
      }
      integration.refresh();
    };
    const observer = new MutationObserver(() => queueMicrotask(refresh));
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: [
        "aria-expanded",
        "aria-checked",
        "aria-selected",
        "hidden",
        "disabled",
      ],
    });
    const renew = async () => {
      if (disposed || updating || !publicIndexUrl) return;
      updating = true;
      try {
        const next = await sdk.loadPublicWebsiteIndex(
          new URL(publicIndexUrl, location.href),
          { origin: location.origin, pathPrefix },
          AbortSignal.timeout(8000),
        );
        integration.replacePublicIndex(next);
        refresh();
      } catch {
        if (Date.now() - integration.site.publicIndex.indexedAt >= 3600000)
          window.GestureAI.pause();
      } finally {
        updating = false;
      }
    };
    const timer = setInterval(() => {
      refresh();
      void renew();
    }, 60000);
    const navigated = () => {
      refresh();
      void renew();
    };
    window.addEventListener("popstate", navigated);
    window.addEventListener("hashchange", navigated);
    const leaving = () => window.GestureAI.pause();
    window.addEventListener("pagehide", leaving);
    const changed = () => {
      if (!allowed()) window.GestureAI.pause();
      refresh();
    };
    consent?.addEventListener("change", changed);
    return {
      site: integration.site,
      refresh,
      dispose() {
        window.GestureAI.pause();
        disposed = true;
        clearInterval(timer);
        observer.disconnect();
        window.removeEventListener("popstate", navigated);
        window.removeEventListener("hashchange", navigated);
        window.removeEventListener("pagehide", leaving);
        root.removeEventListener("click", relayed);
        consent?.removeEventListener("change", changed);
        integration.dispose();
      },
    };
  } catch (error) {
    integration.dispose();
    throw error;
  }
}
