/**
 * خدمة معالجة النتائج — ResultProcessingService (application، L2).
 * المرجع الحاكم: p03-module-contracts §1.7 (عقد RPS) + تلقينة P06 §T007.
 *
 * خط المعالجة بترتيب معلن ثابت (عقد §1.7):
 *   1. فلترة إعلانات (AFS) — إخفاء قابل للعكس/حذف بحسب removeNodes.
 *   2. فك محلي متزامن (RCS.decodeLocal) للروابط المطابقة لقواعد غير hoverOnly
 *      — يزوّد الفلترة بالرابط المفكوك (تداخل getDecodeURI: الفك قبل مطابقة
 *        الفلترة على الرابط — موجه عبر RPS، KFS لا تعتمد على RCS مباشرة).
 *   3. فلترة كلمات (KFS) — قرار hide → صنف الإخفاء القابل للعكس.
 *   4. فك شبكي غير متزامن (RCS.resolve عبر M-02) للروابط المتبقية.
 *   5. تمييز (HLS) — حقن CSS مرة واحدة (لا لكل دفعة).
 *
 * قواعد ملزمة:
 * - عقدة فاشلة (رمت في أي خطوة) = تخطيها والمتابعة — لا إسقاط الدفعة.
 * - عقد معالجة مسبقًا (data-esa-processed) تُتخطى (أداء العقد).
 * - لا شبكة مباشرة (فك الشبكي عبر RCS فقط) ولا Browser Adapter.
 * - الحذف الإعلاني يُجمّع داخل rAF واحد (AFS.apply يتكفل بذلك داخليًا).
 * - لا يمرر نص DOM لأي عرض — تعديلات السمات/الأصناف فقط.
 */

import type { EngineDef, RedirectRule } from "../../domain/engine.ts";
import type { UserSettings } from "../../domain/settings.ts";
import { AdFilteringService, AD_HIDE_CLASS } from "../ads/ad-filtering-service.ts";
import { KeywordFilteringService } from "../filtering/keyword-filtering-service.ts";
import { HighlightingService, HIGHLIGHT_STYLE_KEY } from "../highlighting/highlighting-service.ts";
import { RedirectCleaningService, decodeLocal, type LinkElement } from "../redirect/redirect-cleaner.ts";

/** وسم المعالجة — عقدة موسومة لا تُعاد معالجتها (أداء العقد). */
export const PROCESSED_ATTR = "data-esa-processed";

/** الحد الأدنى من عقدة نتيجة DOM الذي يلمسه RPS (dom-shim/الحقيقي كلاهما يفي). */
export interface ResultNode {
  readonly nodeType: number;
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
  classList: { add(c: string): void; remove(c: string): void; contains(c: string): boolean };
  querySelectorAll?(selector: string): ResultNode[];
  readonly textContent: string | null;
  remove?(): void;
  readonly parentNode: unknown;
}

/** منفذ DOM الذي يحتاجه RPS — يوفره CSC (T008). */
export interface ResultDomPort {
  /** جلب الروابط داخل نتيجة — "a" أو linkSelector إن عُبئ لاحقًا. */
  queryLinks(node: ResultNode): { href: string; el: LinkElement & ResultNode; datasetValue: string | null }[];
}

/** تبعيات خط المعالجة — كلها حقن (نقاء قابل للاختبار). */
export interface PipelineServices {
  readonly ads: AdFilteringService;
  readonly keywords: KeywordFilteringService;
  readonly highlighting: HighlightingService;
  readonly redirect: RedirectCleaningService;
  readonly dom: ResultDomPort;
  /** بالوعة تسجيل G6/A-03. */
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** نتيجة معالجة الدفعة — للتشخيص واختبارات القبول. */
export interface PipelineResult {
  readonly total: number;
  /** عقد جديدة عولجت هذه الدفعة (الموسومة سابقًا تُخطيت). */
  readonly processed: number;
  /** عقد فاشلة تُخطيت (رمت) — لا تكسر الدفعة. */
  readonly failed: number;
  /** عقد أُخفيت إعلانيًا أو بالفلترة. */
  readonly hidden: number;
  /** روابط فُكت محليًا (متزامن، قبل الفلترة). */
  readonly decodedLocal: number;
  /** روابط قيد الفك الشبكي (غير متزامن — resolve لا يُنتظر داخل الدفعة). */
  readonly resolveQueued: number;
  /** قواعد فلترة معطلة (regex فاسد — خطأ صريح). */
  readonly disabledRules: readonly { ruleId: string; pattern: string; reason: string }[];
  /** CSS التمييز حُقن هذه الدفعة (مرة لكل صفحة — false بعدها). */
  readonly highlightInjected: boolean;
}

export class ResultProcessingService {
  constructor(private readonly deps: PipelineServices) {}

  /**
   * معالجة دفعة عقد جديدة — الواجهة العامة (عقد §1.7).
   * متزامنة الشكل: الفك الشبكي يُطلق دون انتظار (نار ونِسْيان بسلامة
   * dedup داخل RCS — بديل parallelTasks الأصلي L1023).
   */
  processNewNodes(nodes: readonly ResultNode[], engineDef: EngineDef, settings: UserSettings): PipelineResult {
    const stats = {
      total: nodes.length, processed: 0, failed: 0, hidden: 0,
      decodedLocal: 0, resolveQueued: 0, highlightInjected: false,
    };
    const disabled = new Map<string, { ruleId: string; pattern: string; reason: string }>();
    const fresh = nodes.filter((n) => {
      try { return n.getAttribute(PROCESSED_ATTR) !== "true"; }
      catch { return false; }
    });
    const rules = engineDef.features?.redirect ?? [];
    const hoverOnly = rules.some((r) => r.hoverOnly === true);
    const filterRules = this.deps.keywords.rulesFromSettings(settings.resultFilter);

    // 1) فلترة إعلانات — دفعة واحدة داخل rAF مجمع (AFS يتكفل داخليًا)
    if (settings.antiAds === true && engineDef.features?.adFilter != null) {
      try {
        this.deps.ads.apply(fresh as unknown as Element[], engineDef.features.adFilter);
      } catch (err) {
        this.deps.log?.("warn", `فشل فلترة الإعلانات للدفعة (${errName(err)}) — متابعة`);
      }
    }

    for (const node of fresh) {
      try {
        // (نطاق العمل على الباقي داخل الحلقة — كتل معزولة)

        // 2) فك محلي متزامن — قبل مطابقة الفلترة (تداخل getDecodeURI)
        let decodedHref: string | null = null;
        for (const { href, el, datasetValue } of this.deps.dom.queryLinks(node)) {
          const ruleIndex = matchRuleIndex(rules, href);
          const rule = ruleIndex === -1 ? undefined : rules[ruleIndex];
          if (rule === undefined || rule.hoverOnly) continue; // التحويم يستدعيه CSC من مستمع التحويم
          if (rule.kind === "local") {
            const decoded = decodeLocal(href, rule, datasetValue);
            if (decoded !== null) {
              el.setAttribute("href", decoded);
              el.setAttribute("data-esa-real-href", decoded);
              decodedHref = decodedHref ?? decoded;
              stats.decodedLocal++;
            }
          }
        }

        // 3) فلترة كلمات — الرابط المفكوك (إن نجح) + نص النتيجة
        if (filterRules.length > 0) {
          const d = this.deps.keywords.match(node.textContent ?? "", decodedHref ?? "", filterRules);
          for (const err of d.disabledRules) disabled.set(err.ruleId, err);
          if (d.action === "hide") {
            node.classList.add(AD_HIDE_CLASS);
            stats.hidden++;
            this.markProcessed(node);
            stats.processed++;
            continue; // نتيجة مخفية — لا فك شبكي ولا حاجة لمزيد
          }
        }

        // 4) فك شبكي — يُطلق دون انتظار (dedup داخل RCS)
        for (const { href, el, datasetValue } of this.deps.dom.queryLinks(node)) {
          const ruleIndex = matchRuleIndex(rules, href);
          const rule = ruleIndex === -1 ? undefined : rules[ruleIndex];
          if (rule === undefined || rule.hoverOnly) continue;
          if (rule.kind === "xhr") {
            void this.deps.redirect.resolve(el, ruleIndex, datasetValue).catch(() => {
              /* الفشل مغلق داخل RCS (يعيد الأصلي) — هذا صمام أمان */
            });
            stats.resolveQueued++;
          }
        }

        // 5) تمييز — حقن مرة واحدة (لا لكل عقدة)
        // (استدعاء واحد خارج الحلقة أدناه — هنا فقط عد العقد)

        this.markProcessed(node);
        stats.processed++;
      } catch (err) {
        // عقدة فاشلة = تخطيها والمتابعة (عقد §1.7 — لا إسقاط دفعة)
        stats.failed++;
        this.deps.log?.("warn", `عقدة نتيجة فاشلة تُتخطى (${errName(err)})`);
        try { this.markProcessed(node); } catch { /* لا شيء إضافي */ }
      }
    }

    // 5) تمييز — استدعاء واحد للدفعة (حقن idempotent داخل HLS)
    if (settings.highlight.enabled === true && engineDef.features?.highlight != null) {
      try {
        const hl = this.deps.highlighting.apply(engineDef, settings.highlight);
        stats.highlightInjected = hl.injected;
      } catch (err) {
        this.deps.log?.("warn", `فشل حقن التمييز (${errName(err)}) — متابعة`);
      }
    }

    void hoverOnly; // التحويم مسار CSC (مستمع التحويم) — لا حركة هنا
    return { ...stats, disabledRules: [...disabled.values()] };
  }

  private markProcessed(node: ResultNode): void {
    node.setAttribute(PROCESSED_ATTR, "true");
  }
}

/** فهرس أول قاعدة يطابق urlPattern الرابط — كما الأصل يختار القاعدة بنمط الرابط. */
function matchRuleIndex(rules: readonly RedirectRule[], href: string): number {
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (rule === undefined) continue;
    try {
      if (new RegExp(rule.urlPattern, "i").test(href)) return i;
    } catch {
      // نمط فاسد في البيانات — تخطي (A-03)
    }
  }
  return -1;
}

/** اسم خطأ مقصوص — لسجلات موجزة. */
function errName(err: unknown): string {
  return (err instanceof Error ? `${err.name}: ${err.message}` : String(err)).slice(0, 100);
}

export { HIGHLIGHT_STYLE_KEY };
