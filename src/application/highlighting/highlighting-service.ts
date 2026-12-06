/**
 * خدمة تمييز النتائج — HighlightingService (application، L2).
 * المرجع الحاكم: p03-module-contracts §1.8 (عقد HLS) + تلقينة P06 §T006
 * + سلوك الأصل hlstyle (L1613 + L2297):
 *   `${keywords}{background-color:${bgcolor}!important;color:${fgcolor}!important;font-weight:600}`
 *   يُحقن مرة واحدة لكل صفحة ضمن حزمة الأنماط (updateAdoptedStyleSheets)،
 *   فقط عند تفعيل keywordHighlight، والألوان من customColor (Settings).
 *
 * v1 = **CSS فقط** (عقد §1.8): إعادة تلوين em/b/mark كما الأصل عبر قاعدة
 * واحدة من keywordSelectors — بلا DOM traversal إطلاقًا (ممنوع بقرار
 * الحفاظ على السلوك الأصلي؛ TreeWalker المخصص = Feature Enhancement مؤجل).
 *
 * قواعد ملزمة:
 * - حقن واحد لكل صفحة — لا يتكرر بالطفرات (علاج P-02، عقد الأداء).
 * - selector فاسد → تسجيل + تخطي (A-03) — لا إسقاط بقية المحددات.
 * - الأمان: CSS ثابت البنية من التعريف — الألوان الوحيدة من Settings
 *   (تتحقق طبقة Settings من صيغة hex قبل الوصول هنا — defaults T002).
 * - الخدمة لا تلمس DOM: تُرجع نص القاعدة، والحقن عبر منفذ StyleInjectionPort
 *   يوفره CSC (T008) — قابل للاختبار في Node الصرف.
 */

import type { EngineDef } from "../../domain/engine.ts";
import type { HighlightSettings } from "../../domain/settings.ts";

/** منفذ حقن الأنماط — يوفره CSC (T008): يضمن الحقن مرة واحدة بمفتاح ثابت. */
export interface StyleInjectionPort {
  /**
   * حقن قاعدة CSS بمفتاح — التنفيذ مسؤول عن idempotency:
   * نفس المفتاح لا يُحقن مرتين (بديل findAdoptedStyleSheet الأصلي).
   */
  injectOnce(key: string, cssText: string): boolean;
}

/** خيارات الخدمة. */
export interface HighlightingOptions {
  readonly style: StyleInjectionPort;
  /** بالوعة تسجيل A-03 — محدد فاسد يُسجل ويُتخطى. */
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** نتيجة التطبيق — للتشخيص واختبارات القبول. */
export interface HighlightResult {
  /** القاعدة المولدة (سلسلة فارغة عند غياب الميزة/التعطيل). */
  readonly cssText: string;
  /** هل حُقنت القاعدة هذا النداء؟ (false عند: معطلة/لا محددات/محقونة سابقًا) */
  readonly injected: boolean;
  /** محددات فاسدة تُخطيت (A-03). */
  readonly skippedSelectors: readonly string[];
  /** عدد المحددات الصالحة في القاعدة. */
  readonly selectorCount: number;
}

/** مفتاح الحقن — ثابت لكل الصفحة (idempotency عقد §1.8). */
export const HIGHLIGHT_STYLE_KEY = "esa-highlight";

export class HighlightingService {
  constructor(private readonly opts: HighlightingOptions) {}

  /**
   * توليد قاعدة التمييز وحقنها مرة واحدة — الواجهة العامة (عقد §1.8).
   * @param engineDef تعريف المحرك (keywordSelectors من بيانات T002).
   * @param settings إعدادات التمييز (enabled + الألوان من Settings).
   *
   * القاعدة حرفية البنية من الأصل L1613:
   * `selectors{background-color:P!important;color:S!important;font-weight:600}`
   */
  apply(engineDef: EngineDef, settings: HighlightSettings): HighlightResult {
    const feature = engineDef.features?.highlight ?? null;

    // لا ميزة للمحرك → لا شيء (قبول عقد §1.8: «محركات بلا highlight تُتخطى»)
    if (feature === null || feature.keywordSelectors.length === 0) {
      return { cssText: "", injected: false, skippedSelectors: [], selectorCount: 0 };
    }
    // معطلة في Settings → لا حقن (keywordHighlight الأصلي L2297)
    if (settings.enabled !== true) {
      return { cssText: "", injected: false, skippedSelectors: [], selectorCount: 0 };
    }

    // فلترة المحددات الفاسدة (A-03) — لا إسقاط للبقية
    const skipped: string[] = [];
    const valid: string[] = [];
    for (const selector of feature.keywordSelectors) {
      if (isValidSelector(selector)) valid.push(selector);
      else {
        skipped.push(selector);
        this.opts.log?.("warn", `محدد تمييز فاسد تُخطي (A-03): ${selector.slice(0, 80)}`);
      }
    }
    if (valid.length === 0) {
      return { cssText: "", injected: false, skippedSelectors: skipped, selectorCount: 0 };
    }

    // القاعدة الحرفية من الأصل — الألوان من Settings (hex مُتحقق منه في طبقة الإعدادات)
    const cssText = `${valid.join(",")}{background-color:${settings.colors.primary}!important;color:${settings.colors.secondary}!important;font-weight:600}`;

    // حقن واحد لكل صفحة — المنفذ يضمن idempotency بالمفتاح الثابت
    const injected = this.opts.style.injectOnce(HIGHLIGHT_STYLE_KEY, cssText);

    return { cssText, injected, skippedSelectors: skipped, selectorCount: valid.length };
  }
}

/**
 * فحص صلاحية محدد — بنيوي (توازن أقواس/اقتباسات + أقواس زائدة) لأن
 * خدمة التمييز لا تملك منفذ DOM (CSS فقط — لا استعلام أصلًا). يلتقط
 * الفساد الشائع في محددات البيانات قبل بلوغ CSSOM.
 */
function isValidSelector(selector: string): boolean {
  const s = selector.trim();
  if (s === "") return false;
  let depth = 0, quote: string | null = null;
  for (const ch of s) {
    if (quote !== null) { if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "[") depth++;
    else if (ch === "]") depth--;
    if (depth < 0) return false;
  }
  return depth === 0 && quote === null;
}
