/**
 * وحدة أزرار التبديل — SwitchButtonHost (application، L1-مكوّن واجهة).
 * المرجع: تلقينة P06 §T008 (إدخال زر التبديل عبر رسائل engine.switch +
 * أزرار المحركات المفضلة + أيقونات مبرمجة D-04 + زر Google NCR — K2=نقل).
 *
 * التصميم: CSC تمرر المضيف (host) عبر المنفذ — الوحدة تبني الأزرار كعناصر
 * DOM خالصة عبر منفذ createElement يوفره المضيف (dom-shim/الصفحة كلاهما يفي)
 * وتوجه النقر إلى رسالة engine.switch (التنفيذ في الخلفية عبر SSS —
 * CSC لا تنفذ التنقل بنفسها، عقد §1.3).
 *
 * D-04: أيقونات SVG مضمّنة نصيًا — لا ملفات ولا جلب شبكي ولا ترقية صامتة.
 * زر الصور يُعرض فقط عند وجود imageUrlTemplate للمحرك الهدف (مواصفة §1.5).
 */

import type { EngineDef } from "../../domain/engine.ts";

/** رسالة تبديل — حمولة engine.switch (تُرسل عبر المُرسل المحقون). */
export interface SwitchRequest {
  readonly targetEngineId: string;
  readonly query: string;
  readonly searchType: "web" | "image";
  readonly newTab: boolean;
}

/** مضيف الأزرار — ما توفره الصفحة/الاختبار لبنائها وتركيبها. */
export interface SwitchButtonHost {
  /** بناء عنصر (namespace HTML عادي — الأزرار داخل صفحة المحرك). */
  createElement(tag: string): Element;
  /** إرسال رسالة التبديل — يوفرها CSC من MessagingSender. */
  sendSwitch(req: SwitchRequest): void;
  /** الاستعلام الحالي — من حقل إدخال المحرك أو URL (getQueryString الأصلي). */
  getQuery(): string;
  /** تسجيل معاودة الاستدعاء عند تغير الإعدادات (selectedSite). */
  onSettingsChanged(cb: () => void): void;
}

/** أيقونة SVG مضمّنة — D-04: نص خالص لا موارد خارجية. */
function iconSvg(label: string): string {
  return `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="8" y="11.5" text-anchor="middle" font-size="9" fill="currentColor">${label}</text></svg>`;
}

/** بناء شريحة أزرار التبديل — يعاد بناؤها عند تغير selectedSite. */
export function buildSwitchButtons(
  current: EngineDef,
  favorites: readonly EngineDef[],
  host: SwitchButtonHost,
  options: { readonly ncr?: { readonly url: string; readonly label: string } | null },
): Element {
  const bar = host.createElement("esa-switch-bar");
  bar.setAttribute("data-esa-switcher", "true");
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", "ESA switch engines");

  // أزرار المحركات المفضلة — أول محركين غير الحالي (آلية الأصل P01 §8)
  for (const engine of favorites) {
    if (engine.id === current.id) continue;
    const btn = host.createElement("esa-switch-button");
    btn.setAttribute("data-esa-engine", engine.id);
    btn.setAttribute("title", engine.name);
    btn.textContent = engine.name;
    btn.addEventListener("click", () => {
      const query = host.getQuery();
      if (query === "") return; // لا استعلام → لا تبديل (getQueryString الأصلي)
      host.sendSwitch({ targetEngineId: engine.id, query, searchType: "web", newTab: false });
    });
    bar.appendChild(btn);

    // زر الصور — فقط عند وجود قالب صور للمحرك الهدف (لا ترقية صامتة)
    if (engine.search.imageUrlTemplate !== null) {
      const img = host.createElement("esa-switch-image");
      img.setAttribute("data-esa-engine-image", engine.id);
      img.setAttribute("title", `${engine.name} — بحث الصور`);
      img.setAttribute("aria-label", `${engine.name} صور`);
      img.innerHTML = iconSvg("图");
      img.addEventListener("click", () => {
        const query = host.getQuery();
        if (query === "") return;
        host.sendSwitch({ targetEngineId: engine.id, query, searchType: "image", newTab: false });
      });
      bar.appendChild(img);
    }
  }

  // زر Google NCR — K2=نقل (Preserve): صفحات Google فقط
  const ncrOption = options === null ? null : options.ncr;
  if (ncrOption !== null && ncrOption !== undefined) {
    const ncr = host.createElement("esa-switch-ncr");
    ncr.setAttribute("data-esa-ncr", "true");
    ncr.setAttribute("title", ncrOption.label);
    ncr.textContent = "Google NCR";
    ncr.addEventListener("click", () => {
      host.sendSwitch({ targetEngineId: "google", query: host.getQuery(), searchType: "web", newTab: false });
    });
    bar.appendChild(ncr);
  }

  return bar;
}

/** تركيب idempotent — يعيد true إذا رُكّبت الآن (موجودة سابقًا = false). */
export function mountSwitchButtons(
  current: EngineDef,
  favorites: readonly EngineDef[],
  host: SwitchButtonHost,
  container: { querySelector(sel: string): Element | null; insertBefore(n: Element, ref: Node | null): Node; readonly firstChild: ChildNode | null },
  options: { readonly ncr?: { readonly url: string; readonly label: string } | null },
): boolean {
  if (container.querySelector("[data-esa-switcher]") !== null) return false;
  const bar = buildSwitchButtons(current, favorites, host, options);
  container.insertBefore(bar, container.firstChild);
  return true;
}

/** إعادة بناء الأزرار عند تغير الإعدادات (K1 — من T010). */
export function rebuildOnSettings(
  host: SwitchButtonHost,
  rebuild: () => void,
): void {
  host.onSettingsChanged(rebuild);
}
