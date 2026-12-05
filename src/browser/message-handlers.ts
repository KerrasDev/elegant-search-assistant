/**
 * ربط معالجات الرسائل الستة — wireMessageHandlers (طبقة browser — G2: composition).
 * المراجع: تلقينة P05 §T008 + p03-messaging-spec §3 (الجدول الكامل) + عقد §1.18
 * + ما خططه T006 في background.ts ("المعالجات الحقيقية تُسجل مع T008").
 *
 * استبدال "لا معالج مسجل" (E_INTERNAL) بمعالجات فعلية للأنواع الستة كلها:
 *   M-01 page.reportContext          → سجل التشخيص + session.navInfo (بديل __Navigation#INFO__)
 *   M-02 redirect.resolve            → بوابة Registry (T007) + حل أساسي بfetch الخلفية
 *   M-03 engine.switch               → SwitchingService (قوالب Registry)
 *   M-04 cookies.apply               → رفض موثق E_ADR09_PENDING (ADR-09 غير محسوم)
 *   M-06 permissions.requestOrigins  → قائمة مغلقة ⊆ Registry ثم requestHostPermissions
 *   M-07 diagnostics.get             → سجل التشخيص + الإصدار + نوع المتصفح
 *
 * حدود التنفيذ الأساسي موثقة في التقرير P05-T008 §6 (فك التوجيه الكامل P06، واجهة
 * Options التي تستهلك SettingsService مرحلة لاحقة — فصل الإدارة عن الواجهة).
 */

import { DiagnosticsLog } from "../application/diagnostics/diagnostics-log.ts";
import { MessageFailure, MessagingDispatcher } from "../application/messaging/messaging-dispatcher.ts";
import type { BrowserPort } from "../application/ports/browser-port.ts";
import type { RawStoragePort, StoragePort } from "../application/ports/storage-port.ts";
import { SettingsService } from "../application/settings/settings-service.ts";
import { SwitchingService } from "../application/switching/switching-service.ts";
import { getEngine, listEngines } from "../domain/engine-registry.ts";
import { isInternalNetworkUrl } from "../domain/guards.ts";
import { STORAGE_KEYS, type SessionNavInfo } from "../domain/storage.ts";
import { CORE_VERSION } from "../shared/version.ts";

/** مهلة طلب فك التوجيه — TIMEOUT الأصلي 10 ثوان (P01 §11: L985-991). */
const REDIRECT_FETCH_TIMEOUT_MS = 10_000;

export interface WireHandlersDeps {
  readonly dispatcher: MessagingDispatcher;
  readonly storage: StoragePort;
  readonly rawStorage: RawStoragePort;
  readonly browserPort: BrowserPort;
  /** بالوعة التسجيل المشتركة (G6) — نفسها الممررة للموجه والمحول. */
  readonly log?: (level: "info" | "warn" | "error", message: string) => void;
  /**
   * دالة الطلب القابل للحقن للاختبارات — الافتراضي globalThis.fetch.
   * حل أساسي موثق: fetch يتبع التحويلات وresponse.url هو الرابط النهائي —
   * وهو أولوية الأصل الأولى (finalUrl، P01 §11). سلاسل الفك المحلية والregex
   * fallback تعالج في Redirect Fetcher (P06) ومحتوى الصفحة.
   */
  readonly fetchFn?: typeof fetch;
}

/** ناتج الربط — الخدمات المكوَّنة (تستهلكها الاختبارات وواجهة Options لاحقًا). */
export interface WiredHandlers {
  readonly settings: SettingsService;
  readonly diagnostics: DiagnosticsLog;
  readonly switching: SwitchingService;
}

/** بناء الخدمات + تسجيل المعالجات الستة — يُستدعى من Composition Root مرة واحدة. */
export function wireMessageHandlers(deps: WireHandlersDeps): WiredHandlers {
  const diagnostics = new DiagnosticsLog({
    storage: deps.rawStorage,
    onError: (message) => deps.log?.("warn", message),
  });
  const settings = new SettingsService({ storage: deps.storage });
  const switching = new SwitchingService({ browserPort: deps.browserPort });

  // قائمة نطاقات M-06 المغلقة — اتحاد matchPatterns المسجلة في Registry (T007) حصرًا
  const allowedOrigins = new Set<string>(listEngines().flatMap((engine) => [...engine.matchPatterns]));

  void diagnostics.init();
  void settings.load();

  // M-01 — إبلاغ بسياق الصفحة: سجل تشخيصي + حالة تبويب الجلسة (بديل __Navigation#INFO__)
  deps.dispatcher.register("page.reportContext", async (payload, sender) => {
    await diagnostics.add("info", `سياق صفحة: ${payload.engineId}`, payload.url);
    if (sender.tabId !== null) {
      try {
        const existing = (await deps.rawStorage.get("session", STORAGE_KEYS.sessionNavInfo)) as
          | Record<number, SessionNavInfo>
          | undefined;
        const navInfo: SessionNavInfo = { tabId: sender.tabId, engineId: payload.engineId, url: payload.url };
        await deps.rawStorage.set("session", STORAGE_KEYS.sessionNavInfo, { ...existing, [sender.tabId]: navInfo });
      } catch (err) {
        deps.log?.("warn", `فشل تحديث session.navInfo: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
    return { acknowledged: true as const };
  });

  // M-02 — فك التوجيه: بوابة Registry (E_UNKNOWN_ENGINE) + فحوص P06-T003 الثلاثة
  // (مطابقة urlPattern/نطاق القاعدة — بند سجل الرفض المؤجل من T009، عمق ≤ 2 عبر
  // عدّ التحويلات اليدوي، SSRF الكامل على الوجهة النهائية) ثم الحل بfetch الخلفية
  deps.dispatcher.register("redirect.resolve", async (payload) => {
    const engine = getEngine(payload.engineId);
    if (engine === null) {
      throw new MessageFailure("E_UNKNOWN_ENGINE", `محرك غير مسجل في Registry: ${payload.engineId}`);
    }
    const rules = engine.features?.redirect ?? [];
    const rule = rules[payload.ruleIndex];
    if (rule === undefined) {
      throw new MessageFailure("E_INVALID_PAYLOAD", `ruleIndex ${payload.ruleIndex} خارج قواعد "${payload.engineId}" المعلنة`);
    }
    // الفك المحلي (base64/dataset/decodeURI) يتم في محتوى الصفحة — هذه القناة لل xhr فقط
    if (rule.kind !== "xhr") {
      throw new MessageFailure("E_INVALID_PAYLOAD", `القاعدة "${rule.kind}" محلية — فكها في محتوى الصفحة لا عبر الخلفية`);
    }
    // ── فحص 1 (P06-T003): URL يطابق urlPattern للقاعدة أو نطاق المحرك المعلن ──
    // بند سجل الرفض المؤجل من T009 — رسالة مزيدة لا تطابق قاعدة المحرك ترفض فورًا
    const patternOk =
      (rule.urlPattern.length > 0 && payload.url.includes(rule.urlPattern)) ||
      engine.domains.some((domain) => new URL(payload.url).hostname === domain || new URL(payload.url).hostname.endsWith(`.${domain}`));
    if (!patternOk) {
      throw new MessageFailure("E_INVALID_PAYLOAD", `الرابط لا يطابق نمط القاعدة ("${rule.urlPattern}") ولا نطاق "${payload.engineId}"`);
    }
    // ── فحص 2 (P06-T003): عمق التحويلات ≤ 2 — عدّ يدوي (redirect: "manual") ──
    // fetch يتبع الكل افتراضيًا؛ العد اليدوي يحترم حد العمق ويوقف عند تجاوزه
    const fetchFn = deps.fetchFn ?? fetch;
    let currentUrl = payload.url;
    let depth = 0;
    let finalUrl: string | undefined;
    try {
      // محاولة أولى بمتابعة تلقائية (سلوك الأصل finalUrl) مع قياس العمق عبر
      // التحويل اليدوي عند الحاجة: نبسطها — متابعة يدوية خطوة بخطوة حتى العمق 2
      for (; depth <= 2; depth++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), REDIRECT_FETCH_TIMEOUT_MS);
        let response: Response;
        try {
          response = await fetchFn(currentUrl, { redirect: "manual", signal: controller.signal });
        } finally {
          clearTimeout(timer);
        }
        // 3xx مع Location → خطوة تحويل تالية
        const location = response.headers?.get?.("location");
        if (response.status >= 300 && response.status < 400 && location) {
          const next = new URL(location, currentUrl).href; // نسبي → مطلق
          if (depth + 1 > 2) {
            throw new MessageFailure("E_INVALID_URL", `سلسلة تحويلات أعمق من الحد (2): ${next.slice(0, 120)}`);
          }
          // SSRF وقائي: فحص كل وجهة وسيطة قبل طلبها (لا نطلب الشبكة الداخلية أصلًا)
          if (isInternalNetworkUrl(next)) {
            throw new MessageFailure("E_INVALID_URL", `وجهة تحويل داخل شبكة داخلية (SSRF): ${next.slice(0, 120)}`);
          }
          currentUrl = next;
          continue;
        }
        // لا تحويل — الوجهة النهائية (أولوية finalUrl الأصل P01 §11)
        finalUrl = response.url && response.url !== "" ? response.url : currentUrl;
        break;
      }
    } catch (err) {
      if (err instanceof MessageFailure) throw err;
      throw new MessageFailure("E_NETWORK", `فشل طلب فك التوجيه: ${err instanceof Error ? err.message : String(err)}`);
    }
    if (finalUrl === undefined) {
      throw new MessageFailure("E_INVALID_URL", "لم تُحدد وجهة نهائية خلال حد العمق");
    }
    if (!/^https?:\/\//i.test(finalUrl) || finalUrl.length > 2048) {
      throw new MessageFailure("E_INVALID_URL", `الرابط النهائي مخالف للمخطط/الطول: ${finalUrl.slice(0, 120)}`);
    }
    // ── فحص 3 (P06-T003): SSRF الكامل على الوجهة النهائية (security §3.D) ──
    if (isInternalNetworkUrl(finalUrl)) {
      throw new MessageFailure("E_INVALID_URL", `الوجهة النهائية داخل شبكة داخلية (SSRF): ${finalUrl.slice(0, 120)}`);
    }
    return { finalUrl, depth };
  });

  // M-03 — تبديل المحرك عبر قوالب Registry
  deps.dispatcher.register("engine.switch", (payload, sender) => switching.switch(payload, sender.tabId).then(() => ({ navigated: true as const })));

  // M-04 — كوكيز التفضيلات: رفض موثق — ADR-09 غير محسوم (مواصفة engine-def §3 حرفيًا)
  deps.dispatcher.register("cookies.apply", async () => {
    throw new MessageFailure("E_ADR09_PENDING", "كوكيز التفضيلات موقوفة على ADR-09 (غير محسوم) — لا تنفيذ حتى صدور القرار");
  });

  // M-06 — نطاقات فك التوجيه: قائمة مغلقة ⊆ Registry (T007) ثم طلب الصلاحية
  deps.dispatcher.register("permissions.requestOrigins", async (payload) => {
    const invalid = payload.origins.filter((origin) => !allowedOrigins.has(origin));
    if (invalid.length > 0) {
      throw new MessageFailure("E_INVALID_PAYLOAD", `نطاقات خارج قائمة Registry المغلقة: ${invalid.join(", ")}`);
    }
    // رفض المستخدم (false) ليس خطأ — يعاد كما هو (عقد §1.1)
    const granted = await deps.browserPort.requestHostPermissions(payload.origins);
    return { granted, grantedOrigins: granted ? payload.origins : [] };
  });

  // M-07 — سجل التشخيص: منذ زمن اختياري + الإصدار + نوع المتصفح
  deps.dispatcher.register("diagnostics.get", async (payload) => {
    return {
      version: CORE_VERSION,
      browser: deps.browserPort.getBrowserKind(),
      log: await diagnostics.getSince(payload.since),
    };
  });

  return { settings, diagnostics, switching };
}
