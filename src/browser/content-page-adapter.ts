/**
 * محول صفحة المحتوى — ContentPageAdapter (browser — L4).
 * المرجع: عقد CSC §1.3 (p03-module-contracts) + تلقينة P06 §T008/§T009
 * + الأصل: searchButtonAndStylesObserve (L2453-2460: مراقب childList/subtree
 *   مخنوق 50ms + navigation/pushState/replaceState) + getSecurityPolicy
 *   (L1629-1636: قواعد URL حرفية) + checkIndexPage/getQueryString.
 *
 * يبني PageDomPort الحقيقي من document/MutationObserver/location — CSC
 * تبقى نقية عبر المنفذ (قابلية اختبار dom-shim محفوظة).
 * كل ما يُقرأ من DOM غير موثوق (عقد الأمان): لا يعاد بث أي شيء إلا
 * روابط مفحوصة عبر قواعد RCS.
 */

import type { EngineDef } from "../domain/engine.ts";
import type { ResultNode } from "../application/processing/result-processing-service.ts";
import type { PageDomPort } from "../application/content/content-script-controller.ts";
import type { SwitchButtonHost } from "../application/content/switch-buttons.ts";

/** معاملات نوع بحث Google للسياسة الأمنية — حرفي L1633. */
const GOOGLE_SECURE_TBMS = new Set(["26", "28", "50"]);

export interface ContentPageAdapterDeps {
  /** الوثيقة الحقيقية — تُحقن (اختبار: shim). */
  readonly document: Document;
  /** location الصفحة — فحص URL للسياسة الأمنية وصفحة الفهرس. */
  readonly location: { readonly hostname: string; readonly search: string };
  /** navigation API إن توفرت (الأصل L2458) — وإلا pushState/replaceState. */
  readonly navigation?: { addEventListener(type: string, cb: () => void): void } | null;
  /** مراقب الطفرات — المنشئ الحقيقي. */
  readonly MutationObserver: new (cb: (records: readonly MutationRecord[]) => void) => { observe(t: Node, o: MutationObserverInit): void; disconnect(): void };
  /** جدولة المؤقتات — throttle القنوات (mainTask/hover الأصل). */
  readonly scheduler: { throttle(key: string, fn: () => void, delayMs: number): void };
  /** window — لتسجيل pushState/replaceState (بديل navigation الأصلي L2459-2460). */
  readonly addEventListener?: (type: string, cb: () => void) => void;
  /** مضيف أزرار التبديل (T008) — تركيب عبر buttonContainer. */
  readonly buttons?: SwitchButtonHost;
  /** تسجيل A-03. */
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** سجل أنماط الطفرة — addedNodes مسطحة (عقد القبول: عقد جديدة فقط). */
interface FlatRecord { readonly addedNodes: readonly ResultNode[]; }

/**
 * بناء المنفذ — كل المنافذ الحقيقية هنا.
 * قواعد السياسة الأمنية حرفية من الأصل (L1629-1636):
 * Bing tbm=maps | Google tbm∈{26,28,50} | sogou fanyi/hanyu/as.* | DDG iaxm=maps.
 */
export function createPageDomPort(deps: ContentPageAdapterDeps): PageDomPort {
  const doc = deps.document;

  const urlParam = (name: string): string | null => {
    try {
      return new URLSearchParams(deps.location.search).get(name);
    } catch {
      return null;
    }
  };

  /** محدد قائمة نتائج المحرك — كل الـ18 لديها listSelector (T007). */
  const resultListSelector = (engineDef: EngineDef): string | null =>
    engineDef.results?.listSelector ?? null;

  return {
    collectResultNodes(engineDef, records) {
      const listSel = resultListSelector(engineDef);
      if (listSel === null) return [];
      if (records !== null) {
        // طفرة: العقد المضافة داخل نطاق النتائج — addedNodes مسطحة
        const flat = records as readonly FlatRecord[];
        const out: ResultNode[] = [];
        for (const rec of flat) {
          for (const node of rec.addedNodes) {
            // عناصر قائمة نتائج (تحت النطاق) — أو الحاوية نفسها عند استبدالها
            const el = node as unknown as Element;
            if (typeof (el as { matches?: unknown }).matches === "function") {
              if (matchesSafe(el, listSel)) { out.push(node); continue; }
              for (const child of queryAllSafe(el, listSel)) out.push(child as unknown as ResultNode);
            }
          }
        }
        return out;
      }
      // no records: العناصر الحالية في نطاق النتائج (أول دورة)
      return queryAllSafe(doc, listSel) as unknown as ResultNode[];
    },

    buttonContainer(engineDef) {
      // حاوية تركيب الأزرار: أصل قائمة النتائج أو body — DOM الحقيقي
      const listSel = resultListSelector(engineDef);
      if (listSel === null) return null;
      const list = doc.querySelector(listSel);
      const target = (list ?? doc.body ?? doc.documentElement) as
        | (Element & { firstChild: ChildNode | null })
        | null;
      return target;
    },

    onLinkHover(cb) {
      // تفويض mouseover المفوض (L922-929 الأصل) — debounce داخل CSC
      const listener = (event: Event): void => {
        const target = event.target as Element | null;
        if (target === null) return;
        const link = target.closest?.("a[href]") as HTMLAnchorElement | null;
        if (link === null || link.href === "") return;
        cb(link as unknown as ResultNode & { readonly href: string });
      };
      doc.addEventListener("mouseover", listener as EventListener);
      return () => { doc.removeEventListener("mouseover", listener as EventListener); };
    },

    observeMutations(cb) {
      // حرفي الأصل L2454-2456: childList/subtree على document كاملًا
      const observer = new deps.MutationObserver((records) => { cb(records as readonly unknown[]); });
      observer.observe(doc as unknown as Node, { childList: true, subtree: true });
      return () => { observer.disconnect(); };
    },

    onSpaNavigation(cb) {
      // حرفي الأصل L2457-2460: navigation API أولًا وإلا pushState/replaceState
      const detachers: (() => void)[] = [];
      if (deps.navigation !== null && deps.navigation !== undefined) {
        deps.navigation.addEventListener("navigate", cb);
      } else if (deps.addEventListener !== undefined) {
        deps.addEventListener("pushState", cb);
        deps.addEventListener("replaceState", cb);
        detachers.push(() => {
          // لا فصل متاح عبر الواجهة المصغرة — bfcache/تفريغ الصفحة يفصلان
        });
      }
      return () => { for (const d of detachers) d(); };
    },

    isSecurePage() {
      // حرفي getSecurityPolicy L1629-1636 — قواعد URL بمطابقة hostname
      const host = deps.location.hostname;
      const param = (name: string) => urlParam(name) ?? "";
      if (host.endsWith("bing.com") && param("tbm") === "maps") return true;
      if ((host === "www.google.com" || host.endsWith(".google.com")) && GOOGLE_SECURE_TBMS.has(param("tbm"))) return true;
      if (host.endsWith("sogou.com") && /^(?:fanyi|hanyu|as)\./.test(host)) return true;
      if (host.endsWith("duckduckgo.com") && param("iaxm") === "maps") return true;
      return false;
    },

    isIndexPage() {
      // checkIndexPage الأصلي: لا استعلام بحث → صفحة فهرس
      return deps.location.search.length <= 1;
    },

    removeStyle(key) {
      // K1 (T010): إزالة قاعدة محقونة — تعطيل التمييز يزيل أثره فورًا
      const el = doc.getElementById(`esa-style-${key}`);
      if (el === null) return false;
      el.remove();
      return true;
    },
  };
}

/** querySelectorAll آمن — محدد فاسد → [] + تسجيل A-03 (لا رمي). */
function queryAllSafe(scope: Element | Document, selector: string): Element[] {
  try {
    return Array.from(scope.querySelectorAll(selector));
  } catch (err) {
    return [];
  }
}

/** matches آمن — فاسد → false. */
function matchesSafe(el: Element, selector: string): boolean {
  try {
    return el.matches(selector);
  } catch {
    return false;
  }
}
