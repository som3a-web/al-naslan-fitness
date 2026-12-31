"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import navigationResourceKey from "../app/nfc-navigation-key.json";

type PreviewApi = {
  registerVoiceSite(site: unknown): void;
  open(): Promise<unknown>;
  pause(): void;
};

/** Aria-only preview adapter. Mounting grants no microphone, camera, model,
 * contact-editing or submission authority. Existing NFC handlers are untouched. */
export function NfcAriaPreview() {
  const router = useRouter();
  const [notice,setNotice]=useState('');
  useEffect(() => {
    let disposed = false;
    let integration: { site: unknown; dispose(): void } | undefined;
    let cleanupClearance = () => {};
    let cleanupNavigation = () => {};
    let cleanupPreparation = () => {};
    const abort = new AbortController();
    const root = document.getElementById("nfc-application-root");
    if (!root) return;

    function preserveContactAccess() {
      const host = document.querySelector<HTMLElement>("gestureai-widget");
      if (!host || !root) return () => {};
      const previous = host.style.getPropertyValue("--gestureai-floating-bottom");
      let frame = 0;
      const measure = () => {
        frame = 0;
        const width = innerWidth <= 480 ? 148 : 196;
        let bottom = 16;
        for (const control of Array.from(root.querySelectorAll("a[href],button"))) {
          const style = getComputedStyle(control), rect = control.getBoundingClientRect();
          if (style.position !== "fixed" || style.display === "none" || style.visibility === "hidden" || rect.width <= 0 || rect.width > 196 || rect.height <= 0 || rect.height > 96 || rect.top < innerHeight / 2 || rect.right <= innerWidth - 16 - width || rect.left >= innerWidth - 16) continue;
          bottom = Math.max(bottom, innerHeight - rect.top + 12);
        }
        host.style.setProperty("--gestureai-floating-bottom", `${Math.ceil(bottom)}px`);
      };
      const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
      const observer = new MutationObserver(schedule);
      observer.observe(root, { subtree: true, childList: true });
      addEventListener("resize", schedule);
      measure();
      return () => {
        observer.disconnect(); removeEventListener("resize", schedule);
        if (frame) cancelAnimationFrame(frame);
        if (previous) host.style.setProperty("--gestureai-floating-bottom", previous);
        else host.style.removeProperty("--gestureai-floating-bottom");
      };
    }

    void (async () => {
      const base = new URL("/gestureai/v1/", location.origin);
      const sdk = await import(/* webpackIgnore: true */ new URL("widget-site.js", base).href);
      const helper = await import(/* webpackIgnore: true */ new URL("/gestureai/install-aria.mjs", location.origin).href);
      const response = await fetch("/gestureai/source-capabilities.json", { signal: abort.signal, redirect: "error", cache: "no-store" });
      if (!response.ok) throw Error("Source metadata unavailable");
      const metadata = await response.json();
      if (disposed || metadata.version !== 1 || metadata.grantsActionAuthority !== false || !Array.isArray(metadata.catalog)) return;
      // Use the same complete, bounded owner index as the commercial installer.
      // Loading protected metadata grants neither voice nor website authority.
      const installed = sdk.createWebsiteIntegration({
        root, textFields: true, reversibleControls: true,
        navigationResourceKey, armNavigationResources: (attach: () => () => void) => attach(),
        personalData: () => false, personalPlanning: () => false,
        discoverPublicContent: true,
        sameOriginNavigation: { origin: location.origin, pathPrefix: "/" },
        browserHistory: { publicHashSections: true, homePath: "/" },
        planningTopics: helper.sourcePlanningTopics(root, metadata.catalog),
        // Native visitor consent is required by the unchanged map endpoint.
        // The widget stays available first; its current permission restores
        // prepare this index before wake, and action discovery awaits it.
        publicIndexSource: (signal: AbortSignal) => sdk.loadPublicWebsiteIndex(
          new URL('/api/gestureai/website-map', location.href),
          { origin: location.origin, pathPrefix: '/' }, signal, () => {},
          { credentials: 'same-origin' },
        ),
      });
      // Same boundary as the shared installer: a source hint cannot grant an
      // action to a link absent from the current native DOM registry.
      for (const target of installed.site.planningTopics?.keys() ?? []) {
        if (target.matches("a") && !installed.site.entries.has(target))
          installed.site.planningTopics.delete(target);
      }
      integration = installed;
      try {
        const preparation = await import(/* webpackIgnore: true */ new URL("/gestureai/route-preparation.mjs", location.origin).href);
        if (disposed) return;
        cleanupPreparation = preparation.preparePublicRoutes({
          root, entries: () => installed.site.entries, catalog: metadata.catalog,
          prefetch: (path: string) => router.prefetch(path),
        });
      } catch { /* Route preparation is optional; existing execution stays available. */ }
      let api = (window as unknown as { GestureAI?: PreviewApi }).GestureAI;
      if (!api) {
        await new Promise<void>((resolve, reject) => {
          let script = document.querySelector<HTMLScriptElement>("script[data-nfc-aria-preview]");
          const created = !script;
          if (!script) {
            script = document.createElement("script");
            script.src = new URL("widget.js", base).href;
            script.dataset.nfcAriaPreview = "1";
            script.dataset.gestureaiAria = "1";
            script.dataset.gestureaiAuth = "session";
            script.dataset.gestureaiPresentation = "customer";
            script.dataset.gestureaiFloatingAvatar = "1";
            script.dataset.gestureaiArabic = "1";
          }
          script.addEventListener("load", () => resolve(), { once: true });
          script.addEventListener("error", () => reject(Error("Aria assets unavailable")), { once: true });
          if (created) document.body.append(script);
        });
        api = (window as unknown as { GestureAI?: PreviewApi }).GestureAI;
      }
      if (disposed || !api || !integration) return;
      api.registerVoiceSite(integration.site);
      await api.open();
      const navigate = (event: MouseEvent) => {
        if(event.isTrusted||event.defaultPrevented)return;
        const link=(event.target as Element|null)?.closest<HTMLAnchorElement>('a[href]');
        if(!link||!root.contains(link)||!installed.site.entries.has(link)||link.hasAttribute('target')||link.hasAttribute('download')||link.hasAttribute('ping'))return;
        const url=new URL(link.href,location.href);
        if(url.origin!==location.origin||url.username||url.password||url.search||url.pathname===location.pathname)return;
        event.preventDefault();
        try{router.push(url.pathname+url.hash);}catch{api?.pause();}
      };
      root.addEventListener('click',navigate);
      cleanupNavigation=()=>root.removeEventListener('click',navigate);
      if (!disposed) cleanupClearance = preserveContactAccess();
      root.dataset.ariaInstallation = "private-voice-prepared";
      const readiness=await fetch('/api/voice/preview-readiness',{signal:abort.signal,cache:'no-store',redirect:'error'});
      const state=readiness.ok?await readiness.json():null;
      if(!disposed)setNotice(state?.prepared===true?(state.fundingApproved===true?'Private voice setup is ready. Continue through Aria’s consent controls.':'Private voice setup is prepared. The physical test needs owner approval.'):'Private voice admission is being prepared. No paid session has started.');
    })().catch(() => { if (!disposed) root.dataset.ariaInstallation = "unavailable"; });

    const cleanup = () => { disposed = true; abort.abort(); cleanupClearance(); cleanupNavigation(); cleanupPreparation(); integration?.dispose(); };
    addEventListener("pagehide", cleanup, { once: true });
    return () => { removeEventListener("pagehide", cleanup); cleanup(); };
  }, [router]);
  return notice?<output role="status" className="sr-only" data-gestureai-ignore="" data-aria-preview-readiness="">{notice}</output>:null;
}
