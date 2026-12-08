/**
 * خدمة حجب الإعلانات — AdFilteringService (application، L2).
 * المرجع الحاكم: p03-module-contracts §1.10 (عقد AFS) + تلقينة P06 §T004
 * + سلوك الأصل parseAntiAdvertising/safeRemoveNode/siteAdblockHandlers
 * (L713-717 + L1104-1128) + قرار K3=تنفيذ (deepClean للستة داخل النطاق).
 *
 * المسؤولية: تطبيق حجب إعلانات المحرك — (1) CSS hide عبر صنف الإخفاء القابل
 * للعكس (بديل :root :is(){display:none!important} الأصلي — نفس الدلالة، لكن
 * قابل للعكس بإزالة الصنف عوض إدارة adoptedStyleSheets)، (2) الحذف الفعلي
 * removeNodes:true، (3) المعالجات العميقة deepClean للستة محركات (K3).
 *
 * قواعد ملزمة:
 * - كل التطبيقات داخل إطار rAF واحد مجمع للدفعة (عقد §1.10 — لا rAF لكل عقدة).
 * - selector فاسد → تخطي + تسجيل (مراقبة A-03) — لا إسقاط الدفعة.
 * - الخدمة نقية: لا تعتمد على DOM مباشرة — عبر منفذ DomQueryPort محقون
 *   (dom-shim في الاختبارات، الصفحة الحقيقية عبر adapter في CSC لاحقًا).
 */

import type { AdFilterFeature, DeepCleanRule } from "../../domain/engine.ts";

/** صنف الإخفاء القابل للعكس — بديل دلالة display:none!important الأصلي. */
export const AD_HIDE_CLASS = "esa-ad-hidden";

/** منفذ DOM رقيق — كل ما تحتاجه الخدمة (يُحقن: dom-shim أو الصفحة). */
export interface DomQueryPort {
  /** جلب عقد بمحدد — المحدد الفاسد يجب أن يرمي (يلتقطه AFS ويتخطى). */
  querySelectorAll(selector: string, scope?: Element | Document): Element[];
  /** فحص نمط محسوب :before — للكشف العميق Bing. */
  getComputedStylePseudo?(el: Element, pseudo: string): { display: string; verticalAlign: string } | null;
  /** فحص صلاحية محدد — محدد فاسد يرمي SyntaxError (متصفح) أو يعاد false. */
  isSelectorValid?(selector: string): boolean;
  /** مطابقة عنصر لمحدد — لفحص العقدة نفسها (الإعلان قد يكون النتيجة ذاتها: li.b_ad). */
  matches?(el: Element, selector: string): boolean;
}

/** خيارات الخدمة. */
export interface AdFilteringOptions {
  readonly dom: DomQueryPort;
  /** جدولة الإطار الواحد — الافتراضي requestAnimationFrame إن وجد وإلا microtask. */
  readonly schedule?: (fn: () => void) => void;
  /** بالوعة تسجيل A-03 — محدد فاسد/فشل معالج يُسجل ويُتخطى. */
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** نتيجة التطبيق — للتشخيص واختبارات القبول. */
export interface AdFilterResult {
  /** عقد أُخفيت بصنف CSS القابل للعكس. */
  readonly hidden: number;
  /** عقد حُذفت فعليًا (removeNodes/deepClean). */
  readonly removed: number;
  /** أزرار إغلاق نُقرت (closeClick). */
  readonly clicked: number;
  /** محددات فاسدة تُخطيت (A-03). */
  readonly skippedSelectors: readonly string[];
  /** فشل معالج deepClean — يُسجل ويُتابع. */
  readonly handlerErrors: readonly string[];
}

/**
 * فحص محدد قبل استعماله — عبر المنفذ إن وفر فحصًا (المتصفح: matches يرمي
 * SyntaxError للمحدد الفاسد)، وإلا فحص بنيوي احتياطي (توازن أقواس/اقتباسات)
 * لبيئات الاختبار. فاسد → تخطي + تسجيل A-03 (لا إسقاط دفعة).
 */
function isSelectorValid(selector: string, dom: DomQueryPort): boolean {
  if (selector.trim() === "") return false;
  if (dom.isSelectorValid !== undefined) {
    try {
      return dom.isSelectorValid(selector);
    } catch {
      return false;
    }
  }
  // بديل بنيوي: توازن الأقواس المربعة والاقتباسات غير المغلقة
  let depth = 0, quote: string | null = null;
  for (const ch of selector) {
    if (quote !== null) { if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "[") depth++;
    else if (ch === "]") depth--;
    if (depth < 0) return false;
  }
  return depth === 0 && quote === null;
}

export class AdFilteringService {
  constructor(private readonly opts: AdFilteringOptions) {}

  /**
   * تطبيق حجب الإعلانات على دفعة — الواجهة العامة (عقد §1.10).
   * كل العمليات داخل إطار rAF واحد مجمع (الفرضية: يُستدعى من RPS بترتيب
   * خط المعالجة، والجدولة عبر schedule المجمع للدفعة الواحدة).
   */
  apply(nodes: readonly Element[], adRules: AdFilterFeature | null | undefined): AdFilterResult {
    const result: { hidden: number; removed: number; clicked: number; skipped: string[]; errors: string[] } = {
      hidden: 0, removed: 0, clicked: 0, skipped: [], errors: [],
    };
    if (adRules === null || adRules === undefined) {
      return { hidden: 0, removed: 0, clicked: 0, skippedSelectors: [], handlerErrors: [] };
    }

    // الإطار الواحد المجمع — كل التطبيقات داخله (عقد §1.10)
    this.schedule(() => {
      // 1) CSS hide — صنف قابل للعكس على كل مطابقات cssRules
      //    (بديل :root :is(selectors){display:none!important} L1106 — النطاق
      //    هنا دفعة nodes إن أعطيت، وإلا document كالأصل)
      for (const selector of adRules.cssRules) {
        if (!isSelectorValid(selector, this.opts.dom)) {
          result.skipped.push(selector);
          this.opts.log?.("warn", `محدد إعلانات فاسد تُخطي (A-03): ${selector.slice(0, 80)}`);
          continue;
        }
        try {
          const targets = this.scopeQuery(nodes, selector);
          for (const el of targets) {
            el.classList.add(AD_HIDE_CLASS);
            result.hidden++;
          }
        } catch (err) {
          result.skipped.push(selector);
          this.opts.log?.("warn", `فشل محدد إعلانات (${A03(err)}) — تخطي: ${selector.slice(0, 80)}`);
        }
      }

      // 2) الحذف الفعلي — removeNodes:true (safeRemoveNode L713 حرفيًا:
      //    el.remove() ثم التحقق parentNode===null)
      if (adRules.removeNodes === true) {
        for (const selector of adRules.cssRules) {
          if (result.skipped.includes(selector)) continue;
          try {
            const targets = this.scopeQuery(nodes, selector);
            for (const el of targets) {
              el.remove();
              if (el.parentNode === null) result.removed++;
            }
          } catch (err) {
            this.opts.log?.("warn", `فشل حذف عقدة (${A03(err)}): ${selector.slice(0, 80)}`);
          }
        }
      }

      // 3) المعالج العميق deepClean (K3=تنفيذ) — الستة محركات
      const deep = adRules.deepClean ?? null;
      if (deep !== null) {
        try {
          const stats = deep.kind === "closeClick" ? this.applyCloseClick(deep) : this.applyMarkAndRemove(deep);
          result.removed += stats.removed;
          result.clicked += stats.clicked;
        } catch (err) {
          result.errors.push(deep.kind);
          // سلوك AdvancedAntiAdvertising الأصلي (L1115): فشل المعالج يُسجل ولا يرمي
          this.opts.log?.("error", `فشل معالج deepClean (${A03(err)}) — متابعة`);
        }
      }
    });

    return { hidden: result.hidden, removed: result.removed, clicked: result.clicked, skippedSelectors: result.skipped, handlerErrors: result.errors };
  }

  /** markAndRemove — Bing/Yandex/So360/Sogou: كشف بdetectSelector ثم وسم/إزالة. */
  private applyMarkAndRemove(rule: DeepCleanRule): { removed: number; clicked: number } {
    let removed = 0;
    const candidates = this.safeQuery(rule.selector);
    for (const node of candidates) {
      let detected = false;
      // فحص الكشف المزدوج (So360: نص 'إعلان' أو fallbackDetectSelector — L1122-1125)
      const detectEls = rule.detectSelector ? this.safeQueryIn(node, rule.detectSelector) : [];
      if (detectEls.length > 0) {
        if (rule.textPattern !== null && rule.textPattern !== undefined) {
          // Yandex/So360: regex على نص عنصر الكشف
          detected = detectEls.some((el) => new RegExp(rule.textPattern ?? "", "i").test(el.textContent ?? ""));
        } else if (rule.detectStyleCheck !== null && rule.detectStyleCheck !== undefined) {
          // Bing: computStyle(:before) display=inline-block وverticalAlign!=middle (L1111)
          detected = detectEls.some((el) => {
            const cs = this.opts.dom.getComputedStylePseudo?.(el, ":before");
            return cs !== null && cs !== undefined && cs.display === rule.detectStyleCheck && cs.verticalAlign !== "middle";
          });
        } else {
          detected = true;
        }
      }
      if (!detected && rule.fallbackDetectSelector) {
        detected = this.safeQueryIn(node, rule.fallbackDetectSelector).length > 0;
      }
      if (detected) {
        node.classList.add(AD_HIDE_CLASS);
        node.remove();
        if (node.parentNode === null) removed++;
      }
    }
    return { removed, clicked: 0 };
  }

  /** closeClick — Ecosia/Duckduckgo/Qwant: نقر زر الإغلاق (L1126-1128). */
  private applyCloseClick(rule: DeepCleanRule): { removed: number; clicked: number } {
    let clicked = 0;
    for (const btn of this.safeQuery(rule.selector)) {
      (btn as HTMLElement).click();
      clicked++;
    }
    return { removed: 0, clicked };
  }

  /** استعلام نطاق الدفعة إن وُجدت وإلا كامل الوثيقة (سلوك الأصل qA). */
  private scopeQuery(nodes: readonly Element[], selector: string): Element[] {
    if (nodes.length === 0) return this.safeQuery(selector);
    const out: Element[] = [];
    const seen = new Set<Element>();
    const consider = (el: Element): void => { if (!seen.has(el)) { seen.add(el); out.push(el); } };
    for (const scope of nodes) {
      // العقدة نفسها قد تكون الإعلان (محددات البيانات مثل li.b_ad تطابق
      // النتيجة ذاتها لا أحفادها) — فحص ذاتي عند توفر matches في المنفذ
      if (this.opts.dom.matches !== undefined) {
        try {
          if (this.opts.dom.matches(scope, selector)) consider(scope);
        } catch {
          // فشل الفحص الذاتي — الفحص النزولي أدناه يقرر
        }
      }
      for (const el of this.safeQueryIn(scope, selector)) consider(el);
    }
    return out;
  }

  private safeQuery(selector: string): Element[] {
    try {
      return this.opts.dom.querySelectorAll(selector);
    } catch {
      return []; // فشل مغلق — لا إسقاط دفعة
    }
  }

  private safeQueryIn(scope: Element, selector: string): Element[] {
    try {
      return this.opts.dom.querySelectorAll(selector, scope);
    } catch {
      return [];
    }
  }

  /** الجدولة المجمع — rAF إن توفر وإلا microtask (اختبارات Node). */
  private schedule(fn: () => void): void {
    const sched = this.opts.schedule ?? ((cb: () => void) => {
      const raf = (globalThis as { requestAnimationFrame?: (cb: () => void) => number }).requestAnimationFrame;
      if (typeof raf === "function") raf(cb);
      else queueMicrotask(cb);
    });
    sched(fn);
  }
}

/** رسالة خطأ مقصوصة — لسجلات A-03 المختصرة. */
function A03(err: unknown): string {
  return (err instanceof Error ? err.message : String(err)).slice(0, 80);
}
