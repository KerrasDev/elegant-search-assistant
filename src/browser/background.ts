/**
 * نقطة دخول الخلفية — Composition Root (طبقة browser — G2).
 * المرجع: تلقينة P05 §T002 (تحديد موقع Composition Root) و§T006 (Browser Integration)
 * + p03-module-contracts §1.14/§1.1 + ADR-05 (عديم الحالة بمستمعين تزامنيين).
 *
 * ما يربطه: محول المراسلة ↔ الموجِّه (T005) + أوامر الاختصارات الثلاثة (T006)
 * + الخدمات والمعالجات الستة الحقيقية (T008 — wireMessageHandlers): استُبدل
 * "لا معالج مسجل" (E_INTERNAL) بمعالجات الأنواع الستة كلها؛ فك التوجيه الكامل
 * (القواعد المحلية وسلاسل manual-redirect) يبقى نطاق Redirect Fetcher (P06).
 */

import { MessagingDispatcher } from "../application/messaging/messaging-dispatcher.ts";
import type { BrowserPort } from "../application/ports/browser-port.ts";
import { BrowserAdapter, getExtensionNamespace } from "../infrastructure/browser/browser-adapter.ts";
import type { BrowserNamespaceLike } from "../infrastructure/browser/browser-adapter.ts";
import { BrowserRuntimeAdapter } from "../infrastructure/messaging/browser-runtime-adapter.ts";
import { BrowserStorageAdapter } from "../infrastructure/storage/browser-storage-adapter.ts";
import type { WiredHandlers } from "./message-handlers.ts";
import { wireMessageHandlers } from "./message-handlers.ts";
import { wireCommands } from "./command-router.ts";

/** مسار صفحة الإعدادات — يستخدمه موجِّه الأوامر (الصفحة نفسها مرحلة واجهة لاحقة). */
export const OPTIONS_PAGE_PATH = "options.html";

export interface BackgroundHandle {
  readonly detachMessaging: () => void;
  readonly detachCommands: () => void;
  /** منفذ المتصفح المكوَّن — يستهلكه Coordinator عند بنائه (T008). */
  readonly browserPort: BrowserPort;
  /** الخدمات المكوَّنة (T008) — تستهلكها الاختبارات وصفحات الإضافة لاحقًا. */
  readonly services: WiredHandlers;
}

export interface BackgroundLogSink {
  (level: "info" | "warn" | "error", message: string): void;
}

export interface BackgroundOptions {
  /** دالة الطلب المحقونة لفك التوجيه — للاختبارات؛ الافتراضي globalThis.fetch. */
  readonly fetchFn?: typeof fetch;
}

/**
 * تشغيل الخلفية على نطاق متصفح مُحقن — الربط الوحيد بين المنافذ والتنفيذات.
 * بالوعة التسجيل مؤقتًا وحدة التحكم حتى Logging (§1.18) يبنى في T008.
 */
export function startBackground(ns: BrowserNamespaceLike, log?: BackgroundLogSink, opts?: BackgroundOptions): BackgroundHandle {
  const sink: BackgroundLogSink =
    log ??
    ((level, message) => {
      if (level === "warn") console.warn("[esa]", message);
      else if (level === "error") console.error("[esa]", message);
    });

  const browserPort = new BrowserAdapter(ns);
  // سطح المراسلة تحت runtime — BrowserRuntimeAdapter يلف runtime نفسه (T005)
  const runtimePort = new BrowserRuntimeAdapter({ runtime: ns.runtime });
  // التخزين عبر المحول المقيد بالقائمة البيضاء (T004) — بالوعة التسجيل موصولة (T008)
  // onStorageChanged يثبته getExtensionNamespace على الكائن الخام (إصلاح B-D2)
  const storageAdapter = new BrowserStorageAdapter({ storage: ns.storage, onStorageChanged: ns.onStorageChanged, log: sink });
  const dispatcher = new MessagingDispatcher({ log: sink });
  const detachMessaging = dispatcher.attach(runtimePort);
  const services = wireMessageHandlers({ dispatcher, storage: storageAdapter, rawStorage: storageAdapter, browserPort: browserPort, log: sink, fetchFn: opts?.fetchFn });
  const detachCommands = wireCommands({
    browserPort,
    optionsPagePath: OPTIONS_PAGE_PATH,
    onError: (command, err) => sink("error", `أمر "${command}" فشل: ${err instanceof Error ? err.message : String(err)}`),
  });
  return { detachMessaging, detachCommands, browserPort, services };
}

// التشغيل الذاتي داخل بيئة الإضافة فقط (الاختبارات تستدعي startBackground بنطاق مُحقن)
const extNs = getExtensionNamespace();
if (extNs !== null) startBackground(extNs);
