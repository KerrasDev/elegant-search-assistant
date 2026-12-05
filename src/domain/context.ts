/**
 * عقد سياقات الإضافة — BrowserContext ومصفوفة الاتجاهات.
 * المرجع: docs/design/p03/p03-messaging-spec.md (§1 نطاق النظام والاتجاهات)
 * + messaging-security §3.A (هوية المرسل — ما يوفره المتصفح فقط).
 *
 * قاعدة مركزية (security §3.A): هوية المرسل تأتي حصرًا من بنية WebExtensions
 * (runtime.onMessage / sender.tab) — **لا يُوثق أي معرف يرسله المحتوى نفسه**.
 */

/** سياق تنفيذ الإضافة — يحدد من يرسل/يستقبل كل نوع رسالة. */
export type BrowserContext =
  | "background" // Background Coordinator (service worker / event page)
  | "content-script" // Content Script Controller داخل صفحات المحركات
  | "popup" // واجهة Popup
  | "options"; // واجهة Options

/**
 * مصفوفة المستقبِلين المسموحين لكل نوع (messaging-spec §1 و§3).
 * المستقبِل دائمًا background في v1 — قرار التبسيط الموثق: لا قناة خلفية→صفحة
 * (التحديثات تصل عبر storage.onChanged مباشرة).
 */
export const MESSAGE_DIRECTIONS: Readonly<
  Record<
    "page.reportContext" | "redirect.resolve" | "engine.switch" | "cookies.apply" | "permissions.requestOrigins" | "diagnostics.get",
    readonly BrowserContext[]
  >
> = {
  "page.reportContext": ["background"],
  "redirect.resolve": ["background"],
  "engine.switch": ["background"],
  "cookies.apply": ["background"],
  "permissions.requestOrigins": ["background"],
  "diagnostics.get": ["background"],
};

/** السياقات المسموح لها *إرسال* كل نوع (مواصفة §3.1 و§3.2). */
export const SENDER_CONTEXTS: Readonly<Record<string, readonly BrowserContext[]>> = {
  "page.reportContext": ["content-script"],
  "redirect.resolve": ["content-script"],
  "engine.switch": ["content-script", "popup"],
  "cookies.apply": ["content-script"],
  "permissions.requestOrigins": ["popup", "options"],
  "diagnostics.get": ["options"],
};

/** معلومات مرسل موثوقة — من بنية المتصفح لا من محتوى الرسالة (security §3.A). */
export interface TrustedSenderInfo {
  /** سياق الإرسال كما استنتجه المتصفح. */
  readonly context: BrowserContext;
  /** معرف التبويب إذا كان المرسل content script — لربط rate limit بالتبويب. */
  readonly tabId: number | null;
}

/** المهلة القصوى للمُرسل بالمللي ثانية — 15s فوق مهلة fetch الداخلية 10s (ADR-04). */
export const SENDER_TIMEOUT_MS = 15_000;

/** الحد الأقصى لحجم الرسالة بالبايت — فوقه رفض بنيوي (مواصفة §7.3). */
export const MAX_MESSAGE_BYTES = 8 * 1024;
