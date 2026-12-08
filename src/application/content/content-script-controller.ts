/**
 * متحكم سكربت المحتوى — ContentScriptController (application، L5).
 * المرجع الحاكم: p03-module-contracts §1.3 (عقد CSC) + تلقينة P06 §T008/§T010
 * + دورة الأصل الحرفية processMainThreadTasks (L2442-2451):
 *   أنماط → securePage → إعلانات → indexPage → أزرار → CSS محرك → فلترة → فك
 *   + searchButtonAndStylesObserve (L2453-2460): مراقب طفرات مخنوق 50ms
 *     (childList/subtree) + SPA navigation/pushState/replaceState.
 *
 * K1=تبني (T010 — Feature Enhancement موثق): مستمع الإعدادات الحية —
 * storage.onChanged (عبر SettingsService.watch) يعيد تطبيق كل الميزات
 * فورًا (تمييز/فلترة/إعلانات/أزرار) بلا إعادة تحميل الصفحة. الأصل ينتظر
 * أول طفرة؛ هنا التغيير من Options/Popup يبلغ CSC مباشرة.
 *
 * التصميم: منسق عبر منافذ (قابل للاختبار في Node بdom-shim):
 * - PageDomPort: الوثيقة والمراقب والأحداث — CSC لا تلمس DOM إلا عبره.
 * - SchedulerPort: المؤقتات (خنق 50ms دورة، تحويم 50ms debounce).
 * - RPS/RCS/Settings/أزرار التبديل تُحقن حقيقية — CSC تنسق فقط.
 *
 * قواعد العقد الملزمة:
 * - خروج مبكر صامت للصفحات غير المدعومة (detect=null) — صفر عمل.
 * - فشل محدد النتائج → تسجيل A-03 + متابعة بقية الميزات.
 * - علامة data-esa-processed داخل RPS — لا إعادة معالجة.
 * - لا كتابة تخزين (قراءة فقط) ولا تنفيذ تنقل (زر التبديل يرسل
 *   engine.switch — التنفيذ في الخلفية عبر SSS).
 */

import type { EngineDef } from "../../domain/engine.ts";
import { detectEngine } from "../../domain/engine-registry.ts";
import type { UserSettings } from "../../domain/settings.ts";
import type {
  ResultProcessingService, ResultNode, PipelineResult,
} from "../processing/result-processing-service.ts";
import type { RedirectCleaningService } from "../redirect/redirect-cleaner.ts";
import type { RedirectRule } from "../../domain/engine.ts";
import type { SettingsService } from "../settings/settings-service.ts";
import type { SwitchButtonHost } from "./switch-buttons.ts";
import { mountSwitchButtons } from "./switch-buttons.ts";

/** سياق تبويب — يمرر مفتاح التشغيل من content-entry. */
export interface TabContext {
  readonly url: string;
  /** URL الصفحة الحالي عند الإقلاع (لفحص صفحة الفهرس). */
  readonly pageUrl: string;
}

/** منفذ صفحة DOM — كل ما تحتاجه CSC من الوثيقة (يُحقن؛ dom-shim/الصفحة). */
export interface PageDomPort {
  /** جمع عقد النتائج الجديدة من سجلات الطفرة (أو الحالية عند null). */
  collectResultNodes(engineDef: EngineDef, records: readonly unknown[] | null): readonly ResultNode[];
  /** حاوية تركيب الأزرار — null = المحرك بلا نطاق نتائج مرئي. */
  buttonContainer(engineDef: EngineDef): { querySelector(sel: string): Element | null; insertBefore(n: Element, ref: Node | null): Node; firstChild: ChildNode | null } | null;
  /** اشتراك تحويم الروابط — يستدعي المستمع للرابط المُحوَّم؛ يعيد دالة الفصل. */
  onLinkHover(cb: (link: ResultNode & { readonly href: string }) => void): () => void;
  /** تسجيل مراقب الطفرات — يعيد دالة الفصل. */
  observeMutations(cb: (records: readonly unknown[]) => void): () => void;
  /** تسجيل تنقل SPA (navigation/pushState/replaceState — الأصل L2457-2460). */
  onSpaNavigation(cb: () => void): () => void;
  /** فحص سياسة أمان الصفحة (securePage الأصلي L2443). */
  isSecurePage(): boolean;
  /** فحص صفحة الفهرس — لا استعلام بحث (checkIndexPage الأصلي). */
  isIndexPage(): boolean;
  /**
   * إزالة قاعدة أنماط K1 (T010) — يزيل style#esa-highlight عند تعطيل
   * التمييز. undefined = المنفذ لا يدعم الإزالة (يبقى الأثر حتى تحديث).
   */
  removeStyle?(key: string): boolean;
}

/** منفذ الجدولة — المؤقتات الحقيقية (setTimeout في الصفحة). */
export interface SchedulerPort {
  /**
   * مؤقت قناة واحدة — يستدعي fn بعد delayMs من آخر نداء للمفتاح نفسه
   * (throttle الأصلي: قناة "mainTask" واحدة، نداءات الطفرات تتجدد لا تتراكم).
   */
  throttle(key: string, fn: () => void, delayMs: number): void;
  /** مؤقت فوري — لفصل المستمعين في الاختبارات. */
  flush?(): void;
}

/** تبعيات المُتحكم — كلها حقن. */
export interface ControllerDeps {
  readonly page: PageDomPort;
  readonly scheduler: SchedulerPort;
  readonly processing: ResultProcessingService;
  readonly redirect: RedirectCleaningService;
  readonly settings: SettingsService;
  /** قواعد فك المحرك — يمررها content-entry من EngineDef (hoverOnly هنا). */
  readonly redirectRules: readonly RedirectRule[];
  /** المفضلة للأزرار — أول محركين غير الحالي (آلية الأصل P01 §8). */
  readonly favorites: readonly EngineDef[];
  /** مضيف أزرار التبديل — undefined = الأزرار معطلة (اختبار/محرك بلا نطاق). */
  readonly buttons?: SwitchButtonHost;
  /** زر NCR — K2=نقل: يمرر فقط على صفحات Google (null خلاف ذلك). */
  readonly ncr?: { readonly url: string; readonly label: string } | null;
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** نتيجة الإقلاع — للتشخيص وقبول «غير المدعوم = صفر عمل». */
export interface BootstrapResult {
  readonly started: boolean;
  readonly engineId: string | null;
  /** عدد دورات المهام المنفذة (بما فيها الأولى الفورية). */
  readonly cycles: number;
  /** آخر إحصاء معالجة RPS. */
  readonly lastResult: PipelineResult | null;
}

/** توقيتات حرفية من الأصل — ثوابت موثقة. */
export const TIMING = {
  /** خنق دورة المهام — throttle mainTask (L2454). */
  MAIN_THROTTLE_MS: 50,
  /** debounce فك التحويم — Google hoverOnly (L920-929). */
  HOVER_DEBOUNCE_MS: 50,
  /**
   * خنق إعادة تطبيق الإعدادات الحية (K1 — T010): قناة مستقلة كي لا
   * تتنافس مع قناة الطفرات؛ اندماج تحديثات متتالية (سحب شريط تمرير
   * الألوان في Options) في دورة واحدة.
   */
  SETTINGS_THROTTLE_MS: 50,
} as const;

export class ContentScriptController {
  private cycleCount = 0;
  private disposed = false;
  private detachObserver: (() => void) | null = null;
  private detachSpa: (() => void) | null = null;
  private detachHover: (() => void) | null = null;
  private detachSettings: (() => void) | null = null;
  private lastResult: PipelineResult | null = null;
  /** آخر إعدادات مطبقة — K1: قفل ضد بث watch بنفس القيم (لا دورة بلا داعٍ). */
  private appliedSettings: UserSettings | null = null;
  /**
   * K1: علم إزالة قاعدة التمييز قبل الدفعة القادمة — يضبطه بث الإعدادات
   * (ألوان جديدة/تفعيل)؛ الدفعة تزيل القديمة وتحقن الجديدة (استبدال).
   */
  private pendingHighlightRefresh = false;

  constructor(private readonly deps: ControllerDeps) {}

  /** الإقلاع — الواجهة العامة (عقد §1.3). */
  bootstrap(tabContext: TabContext): BootstrapResult {
    const engine = this.detectSafe(tabContext.url);
    if (engine === null) {
      // خروج مبكر صامت — صفر عمل (عقد §1.3)
      return { started: false, engineId: null, cycles: 0, lastResult: null };
    }

    // الدورة الأولى فورية ثم بكل طفرة (مخنوقة 50ms) وتنقل SPA
    this.runCycle(engine);
    this.detachObserver = this.deps.page.observeMutations((records) => {
      this.deps.scheduler.throttle("esa-main", () => this.runCycle(engine), TIMING.MAIN_THROTTLE_MS);
      // العقد الجديدة تُعالج فورًا — الطفرة تصل قناة الأزرار/الأنماط فقط
      // عبر الخنق أعلاه؛ المعالجة نفسها عقد جديدة فقط (قبول العقد)
      this.processArrivals(engine, records);
    });
    this.detachSpa = this.deps.page.onSpaNavigation(() => this.runCycle(engine));
    this.detachHover = this.deps.page.onLinkHover((link) => this.onLinkHover(link));

    // K1=تبني (T010): الإعدادات الحية — storage.onChanged يعيد التطبيق فورًا
    this.detachSettings = this.deps.settings.watch((settings) => {
      if (this.disposed) return;
      if (this.appliedSettings !== null && sameSettings(this.appliedSettings, settings)) return;
      this.appliedSettings = settings;
      this.deps.scheduler.throttle("esa-settings", () => this.onSettingsChanged(engine, settings), TIMING.SETTINGS_THROTTLE_MS);
    });

    return { started: true, engineId: engine.id, cycles: this.cycleCount, lastResult: this.lastResult };
  }

  /** دورة المهام الشرطية — ترتيب المصدر الحرفي (L2442-2451). */
  private runCycle(engine: EngineDef): void {
    if (this.disposed) return;
    this.cycleCount++;

    // خطوة الأنماط: تُدار ضمن RPS/المنافذ (HLS idempotent + حزمة الأزرار)
    // securePage: صفحة بسياسة أمان مانعة → الأنماط فقط ثم توقف (L2443-2444)
    if (this.deps.page.isSecurePage()) return;

    // indexPage: لا استعلام بحث → إعلانات ثم توقف (L2445-2446)
    if (this.deps.page.isIndexPage()) {
      void this.processBatch(engine, null);
      return;
    }

    // إعلانات + أزرار + فلترة + فك — دفعة RPS واحدة للعقد الحالية
    // أزرار التبديل: تركيب idempotent قرب النطاق (L2447)
    if (this.deps.buttons !== undefined) {
      const container = this.deps.page.buttonContainer(engine);
      if (container !== null) {
        try {
          mountSwitchButtons(engine, this.deps.favorites, this.deps.buttons, container, { ncr: this.deps.ncr ?? null });
        } catch (err) {
          this.logWarn("فشل تركيب أزرار التبديل", err);
        }
      }
    }
    void this.processBatch(engine, null);
  }

  /** معالجة وصول عقد جديدة — دفعة RPS (علامة processed تمنع التكرار). */
  private processArrivals(engine: EngineDef, records: readonly unknown[] | null): void {
    if (this.disposed) return;
    void this.processBatch(engine, records);
  }

  /** تحويم رابط — فك hoverOnly (قواعد Google) بdebounce 50ms (L920-929). */
  onLinkHover(link: ResultNode & { readonly href: string }): void {
    if (this.disposed) return;
    const ruleIndex = this.hoverRuleIndex(link.href);
    if (ruleIndex === -1) return; // ليس رابط قاعدة تحويم — لا عمل
    // debounce القناة الواحدة — timer الأصل "google_ar" (L1215)
    this.deps.scheduler.throttle("esa-hover", () => {
      try {
        void this.deps.redirect.resolve(link as never, ruleIndex, null);
      } catch (err) {
        this.logWarn("فشل فك تحويم", err);
      }
    }, TIMING.HOVER_DEBOUNCE_MS);
  }

  /**
   * K1=تبني (T010) — الإعدادات الحية: إعادة تطبيق فورية بلا إعادة تحميل.
   * أربعة مسارات تبعًا للتغيير:
   * - التمييز: تعطيل → إزالة قاعدة esa-highlight؛ تفعيل/ألوان → دورة كاملة
   *   (RPS يعيد الحقن idempotent بالمفتاح، والقاعدة الجديدة تستبدل القديمة).
   * - الفلترة/الإعلانات: دورة كاملة على العقد الحالية — عقد أعلاه معالَجة
   *   (data-esa-processed) فتتخطاها RPS؛ العقد الجديدة تلتقطها المراقبة
   *   العادية بالقيم الجديدة. عكس الإخفاء عند التعطيل عبر صنف قابل للعكس.
   * - الأزرار (selectedSite): إعادة بناء الشريحة عبر مضيف الأزرار.
   */
  private onSettingsChanged(engine: EngineDef, settings: UserSettings): void {
    if (this.disposed) return;
    try {
      // 1) التمييز المعطل → إزالة القاعدة فورًا (لا انتظار طفرة)
      if (settings.highlight.enabled !== true && this.deps.page.removeStyle !== undefined) {
        this.deps.page.removeStyle("esa-highlight");
      } else {
        // مفعّل (أو ألوان جديدة) → الدفعة القادمة تستبدل القاعدة
        this.pendingHighlightRefresh = true;
      }
      // 2) إزالة شريحة الأزرار — selectedSite قد يتغير (المضيف يوفر الإزالة؛
      //    التركيب الجديد بالقيم الجديدة يتم في الدورة أدناه — idempotent)
      this.deps.buttons?.onSettingsChanged(() => { /* الإزالة داخل المضيف */ });
      // 3) دورة كاملة — حقن تمييز جديد/أزرار/فلترة على العقد غير المعالجة
      this.runCycle(engine);
    } catch (err) {
      this.logWarn("فشل إعادة تطبيق الإعدادات الحية (K1)", err);
    }
  }

  /** الفصل — إيقاف المراقب والمستمعين (اختبارات/إيقاف). */
  dispose(): void {
    this.disposed = true;
    this.detachObserver?.(); this.detachObserver = null;
    this.detachSpa?.(); this.detachSpa = null;
    this.detachHover?.(); this.detachHover = null;
    this.detachSettings?.(); this.detachSettings = null;
  }

  /** أول فهرس قاعدة hoverOnly يطابق الرابط — القواعد من deps لا من RCS. */
  private hoverRuleIndex(href: string): number {
    for (let i = 0; i < this.deps.redirectRules.length; i++) {
      const rule = this.deps.redirectRules[i];
      if (rule === undefined || rule.hoverOnly !== true) continue;
      try {
        if (new RegExp(rule.urlPattern, "i").test(href)) return i;
      } catch {
        // نمط فاسد في البيانات — تخطي (A-03)
      }
    }
    return -1;
  }

  /** دفعة RPS مع الإعدادات — فشل التحميل يلغي الدفعة بلا كسر الدورة. */
  private async processBatch(engine: EngineDef, records: readonly unknown[] | null): Promise<void> {
    let settings: UserSettings;
    try {
      settings = await this.deps.settings.get();
    } catch (err) {
      this.logWarn("تعذر تحميل الإعدادات — تخطي الدفعة", err);
      return;
    }
    this.appliedSettings = settings; // K1: خط الأساس لمقارنة watch اللاحقة
    let nodes: readonly ResultNode[];
    try {
      nodes = this.deps.page.collectResultNodes(engine, records);
    } catch (err) {
      this.logWarn("فشل محدد النتائج (A-03) — متابعة بقية الميزات", err);
      return;
    }
    // K1 (T010): صفر عقد لا يمنع التمييز — الحقن CSS عام لا يحتاج عقدًا؛
    // تغيير الألوان على صفحة كل نتائجها معالَجة يجب أن يعيد الحقن فورًا.
    if (nodes.length === 0 && settings.highlight.enabled !== true) return;
    try {
      // ك1: إزالة القاعدة القديمة قبل الدفعة عند تغير التمييز — القاعدة
      // الجديدة تُحقن داخل RPS بألوان Settings الحالية (استبدال لا تراكم)
      if (this.pendingHighlightRefresh && this.deps.page.removeStyle !== undefined) {
        this.deps.page.removeStyle("esa-highlight");
      }
      this.pendingHighlightRefresh = false;
      this.lastResult = this.deps.processing.processNewNodes(nodes, engine, settings);
    } catch (err) {
      this.logWarn("فشل معالجة دفعة", err);
    }
  }

  private detectSafe(url: string): EngineDef | null {
    try {
      return detectEngine(url);
    } catch (err) {
      this.logWarn("فشل اكتشاف المحرك — خروج صامت", err);
      return null;
    }
  }

  private logWarn(prefix: string, err: unknown): void {
    const name = (err instanceof Error ? `${err.name}: ${err.message}` : String(err)).slice(0, 100);
    this.deps.log?.("warn", `${prefix} (${name})`);
  }
}

/**
 * مقارنة إعدادات K1 — تسلسلية عميقة (الإعدادات JSON-serializable بنيويًا
 * بحكم البناء من defaults + patch). بث watch بنفس القيم → لا دورة.
 */
function sameSettings(a: UserSettings, b: UserSettings): boolean {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false; // تسلسل فاشل → اعتبرها متغيرة (الدورة أرخص من التكرار الغلط)
  }
}
