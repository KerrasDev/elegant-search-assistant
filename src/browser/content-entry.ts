/**
 * نقطة دخول سكربتات المحتوى — Composition Root (طبقة browser — G2).
 * المرجع: تلقينة P05 §T002/§T006 + P06 §T008/§T009 + عقد CSC (§1.3).
 *
 * يبني المُرسل الموثق (T005) بسياق "content-script" المثبت، ثم السلك الكامل
 * لمتحكم المحتوى (T008): الخدمات الحقيقية (RPS مع AFS/KFS/HLS/RCS) +
 * محول الصفحة (content-page-adapter T009: document/MutationObserver الحقيقيان)
 * + الجدولة (throttle قنوات mainTask/hover كما الأصل) + أزرار التبديل
 * (engine.switch عبر المُرسل — التنفيذ في الخلفية SSS).
 * لا شيء يلمس واجهات المتصفح خارج المحولات — قاعدة G2.
 */

import { MessagingSender } from "../application/messaging/messaging-sender.ts";
import type { BrowserNamespaceLike } from "../infrastructure/browser/browser-adapter.ts";
import { getExtensionNamespace } from "../infrastructure/browser/browser-adapter.ts";
import { BrowserRuntimeAdapter } from "../infrastructure/messaging/browser-runtime-adapter.ts";
import { BrowserStorageAdapter } from "../infrastructure/storage/browser-storage-adapter.ts";
import { detectEngine, listEngines } from "../domain/engine-registry.ts";
import type { EngineDef } from "../domain/engine.ts";
import type { EngineSwitchPayload } from "../domain/messages.ts";
import { toEngineId } from "../domain/guards.ts";
import { ResultProcessingService, type ResultNode } from "../application/processing/result-processing-service.ts";
import { AdFilteringService } from "../application/ads/ad-filtering-service.ts";
import { KeywordFilteringService } from "../application/filtering/keyword-filtering-service.ts";
import { HighlightingService } from "../application/highlighting/highlighting-service.ts";
import { RedirectCleaningService, makeMessagingSender, type LinkElement } from "../application/redirect/redirect-cleaner.ts";
import { SettingsService } from "../application/settings/settings-service.ts";
import { ContentScriptController, type SchedulerPort } from "../application/content/content-script-controller.ts";
import type { SwitchButtonHost } from "../application/content/switch-buttons.ts";
import { createPageDomPort } from "./content-page-adapter.ts";

export interface ContentHandle {
  /** المُرسل الجاهز — كل نداء send يثبت سياق "content-script". */
  readonly messaging: MessagingSender;
  /** سياق الصفحة المكتشف عند الإقلاع — null لصفحة غير مدعومة (خروج مبكر CSC). */
  readonly engine: { readonly id: string } | null;
  /** المتحكم — null لصفحة غير مدعومة (صفر عمل). */
  readonly controller: ContentScriptController | null;
}

/** بالوعة تسجيل G6 — console منضبط بلا تفاصيل DOM غير موثوقة. */
const log = (level: "warn" | "error", message: string): void => {
  (level === "warn" ? console.warn : console.error)(`[esa:${level}] ${message}`);
};

/**
 * الجدولة الحقيقية — throttle قناة واحدة لكل مفتاح (سلوك throttle الأصلي:
 * timer باسم "mainTask"/"google_ar" — نداءات متجددة لا تتراكم مؤقتات).
 */
function createScheduler(): SchedulerPort {
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  return {
    throttle(key, fn, delayMs) {
      // timer الأصل: مؤقت جديد يستبدل القديم (تجدد القناة الواحدة)
      const existing = timers.get(key);
      if (existing !== undefined) clearTimeout(existing);
      timers.set(key, setTimeout(() => { timers.delete(key); fn(); }, delayMs));
    },
  };
}

/** مضيف أزرار التبديل — إرسال engine.switch عبر المُرسل + الاستعلام من URL/الحقل. */
function createButtonHost(
  messaging: MessagingSender,
  engineDef: EngineDef,
  doc: Document,
  location: { readonly search: string },
): SwitchButtonHost {
  const getQuery = (): string => {
    // getQueryString الأصلي: URL أولًا ثم حقل الإدخال
    try {
      const fromUrl = new URLSearchParams(location.search).get(engineDef.input.urlParam);
      if (fromUrl !== null && fromUrl !== "") return fromUrl;
    } catch { /* URL فاسد — الحقل ثانيًا */ }
    const input = doc.querySelector(engineDef.input.selector) as HTMLInputElement | null;
    return input?.value ?? "";
  };
  return {
    createElement: (tag) => doc.createElement(tag),
    sendSwitch(req) {
      // فحص النمط وقت التشغيل (toEngineId) — الحقل مطلوب EngineId بالتعداد
      const guarded = toEngineId(req.targetEngineId);
      if (!guarded.ok || guarded.value === null) {
        log("warn", `معرف محرك غير صالح لزر التبديل: ${req.targetEngineId}`);
        return;
      }
      const payload: EngineSwitchPayload = {
        targetEngineId: guarded.value,
        query: req.query,
        searchType: req.searchType,
        newTab: req.newTab,
      };
      void messaging.send("engine.switch", payload, "content-script").catch(() => {
        log("warn", "فشل إرسال engine.switch — الخلفية غير مستعدة");
      });
    },
    getQuery,
    // K1 (T010): إعادة بناء شريحة الأزرار عند تغير selectedSite — الشريحة
    // القديمة تُزال ويُعاد التركيب في الدورة الكاملة التالية (idempotent)
    onSettingsChanged(rebuild) {
      try {
        doc.querySelector("[data-esa-switcher]")?.remove();
      } catch { /* DOM غير جاهز — التركيب التالي يخالفه */ }
      rebuild();
    },
  };
}

/** تشغيل سياق المحتوى — CSC كامل عبر محول الصفحة الحقيقي. */
export function startContent(ns: BrowserNamespaceLike): ContentHandle {
  const runtimePort = new BrowserRuntimeAdapter({ runtime: ns.runtime });
  const messaging = new MessagingSender(runtimePort);

  // T001 — الإبلاغ الأولي (M-01) + خروج مبكر صامت لغير المدعوم (عقد §1.3)
  const engine = detectEngine(location.href);
  if (engine === null) {
    return { messaging, engine: null, controller: null };
  }
  void messaging
    .send("page.reportContext", { engineId: engine.id, url: location.href }, "content-script")
    .catch(() => {
      /* الخلفية غير مستعدة بعد (إقلاع متزامن) — إعادة المحاولة ليست من سلوك الأصل */
    });

  // ── السلك الكامل (T008/T009/T010) — كل التبعيات محقونة ──
  const doc = globalThis.document;
  const scheduler = createScheduler();
  const senderContext = "content-script" as const;
  // K1 (T010): storage.onChanged حقيقي — قناة الإعدادات الحية (بث الخلفية/Options)
  const storageAdapter = new BrowserStorageAdapter({
    storage: ns.storage,
    // onStorageChanged يثبته getExtensionNamespace على الكائن الخام (إصلاح B-D2)
    onStorageChanged: ns.onStorageChanged,
  });
  const settings = new SettingsService({ storage: storageAdapter });

  // RCS بممرر M-02 الحقيقي — قواعد المحرك من Registry
  const redirect = new RedirectCleaningService({
    sender: makeMessagingSender(runtimePort, engine.id, senderContext),
    senderContext,
    engineId: engine.id,
    rules: engine.features?.redirect ?? [],
    log,
  });

  // RPS مع الخدمات الأربع
  const processing = new ResultProcessingService({
    ads: new AdFilteringService({
      dom: {
        querySelectorAll: (sel, scope) => Array.from((scope ?? doc).querySelectorAll(sel)),
        matches: (el, sel) => el.matches(sel),
        isSelectorValid: (sel) => { try { doc.querySelector(sel); return true; } catch { return false; } },
        // B-D1 (اكتشاف E2E — P06-G-T005): كان مفقودًا → كشف deepClean لـBing/Yandex
        // (شرط computStyle :before) كان معطلاً صامتًا عبر ?.
        getComputedStylePseudo: (el, pseudo) => (typeof globalThis.getComputedStyle === "function" ? globalThis.getComputedStyle(el, pseudo) : null),
      },
      log,
    }),
    keywords: new KeywordFilteringService(),
    highlighting: new HighlightingService({
      style: {
        injectOnce(key, cssText) {
          // حقن مرة واحدة — بديل findAdoptedStyleSheet (بديل معتمد D-05 موثق)
          const id = `esa-style-${key}`;
          if (doc.getElementById(id) !== null) return false;
          const style = doc.createElement("style");
          style.id = id;
          style.textContent = cssText;
          doc.head?.appendChild(style);
          return true;
        },
      },
      log,
    }),
    redirect,
    dom: {
      queryLinks: (node) => {
        // روابط النتيجة: العقد الحقيقية من DOM (LinkElement & ResultNode كلاهما تفي به)
        const links = Array.from(node.querySelectorAll?.("a") ?? []) as unknown as (LinkElement & ResultNode & { href: string })[];
        return links.map((el) => ({
          href: el.href,
          el,
          datasetValue: el.getAttribute("data-url"),
        }));
      },
    },
    log,
  });

  // أزرار التبديل — مفضلات من Registry (آلية الأصل: أول محركين غير الحالي)
  const buttonHost = createButtonHost(messaging, engine, doc, location);
  const favorites = listEngines().filter((e) => e.id !== engine.id && e.search.webUrlTemplate !== "").slice(0, 2);

  const controller = new ContentScriptController({
    page: createPageDomPort({
      document: doc,
      location,
      navigation: (globalThis as { navigation?: Parameters<typeof createPageDomPort>[0]["navigation"] }).navigation ?? null,
      // مراقب الطفرات الحقيقي — في بيئات بلا DOM (اختبار Node) مراقب خامل آمن:
      // يثبت فورًا ولا يبث شيئًا (دخان t001 يغطي السلك — بلا مراقب حقيقي هناك)
      MutationObserver: (globalThis as { MutationObserver?: unknown }).MutationObserver as never
        ?? class { observe(): void { /* خاملة */ } disconnect(): void { /* خاملة */ } },
      scheduler,
      // بغياب navigation وaddEventListener (بيئة Node) — لا مساري SPA (آمن)
      addEventListener: typeof globalThis.addEventListener === "function"
        ? (type, cb) => { globalThis.addEventListener(type, cb); }
        : undefined,
      log,
    }),
    scheduler,
    processing,
    redirect,
    settings,
    redirectRules: engine.features?.redirect ?? [],
    favorites,
    buttons: buttonHost,
    // K2=نقل: زر NCR على صفحات Google غير www.google.com (getGlobalGoogle L2437-2440)
    ncr: engine.id === "google" && location.hostname !== "www.google.com"
      ? { url: `https://www.google.com/ncr?prev=${encodeURIComponent(location.pathname + location.search)}`, label: "Google NCR" }
      : null,
    log,
  });
  controller.bootstrap({ url: location.href, pageUrl: location.href });

  return { messaging, engine: { id: engine.id }, controller };
}

// التشغيل الذاتي داخل بيئة الإضافة — manifest.content_scripts يُشتق في build.mjs (T009)
const extNs = getExtensionNamespace();
if (extNs !== null) void startContent(extNs);
