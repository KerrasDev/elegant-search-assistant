/**
 * الموجِّه (المستقبِل في الخلفية) — MessagingDispatcher (application).
 * المرجع: p03-messaging-spec §4 (آليات المنع) و§6 (توزيع المعالجات)
 * + messaging-security §3 (الضوابط الخمسة) و§5 (سجل الرفض الكامل).
 *
 * تسلسل الفحص لكل رسالة واردة:
 *  1. المغلف: type من التعداد المغلق (المجهول → E_UNKNOWN_TYPE + تسجيل كمحاولة مشبوهة)
 *  2. سياق المرسل مستنتَج من البنية (null → رفض المجهول)
 *  3. الحجم ≤ 8KB (مواصفة §7.3 — فحص بنيوي، بلا تنفيذ جزئي)
 *  4. مصفوفة SENDER_CONTEXTS (السياق × النوع)
 *  5. الحمولة حسب النوع (validatePayload)
 *  6. ضوابط M-02 الخاصة: SSRF → rate limit (5/ث/تبويب) → dedup (خريطة المعلق)
 *  7. التوجيه للمعالج المسجل — خطأ المعالج MessageFailure يلف برمزه، وسواها E_INTERNAL.
 *
 * ملاحظة موثقة: لا رمز مخصص في التعداد المغلق لرفض "سياق غير مصرح" — يستخدم
 * E_INVALID_PAYLOAD برسالة صريحة (لا اختراع رمز خارج العقد؛ مرشح لإضافة موثقة مستقبلًا).
 */

import { isInternalNetworkUrl, isSenderContextAllowed, messageSizeBytes, validateMessageEnvelope, validatePayload } from "../../domain/guards.ts";
import type { ErrorCode, MessagePayloadMap, MessageType, ResponseDataMap } from "../../domain/messages.ts";
import { MAX_MESSAGE_BYTES } from "../../domain/context.ts";
import type { RuntimePort, RuntimeSenderInfo } from "../ports/runtime-port.ts";

/** خطأ معالج برمز معروف من التعداد المغلق — يلف في استجابة فاشلة موحدة. */
export class MessageFailure extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string
  ) {
    super(message);
    this.name = "MessageFailure";
  }
}

/** معالج نوع واحد — يبني بيانات الاستجابة الناجحة (استثناءات تلف في E_INTERNAL أو MessageFailure). */
export type MessageHandlerOf<T extends MessageType> = (
  payload: MessagePayloadMap[T],
  sender: RuntimeSenderInfo
) => Promise<ResponseDataMap[T]> | ResponseDataMap[T];

export interface MessagingDispatcherOptions {
  /** بالوعة التسجيل (G6) — تمر من Composition Root في T006. */
  readonly log?: (level: "info" | "warn" | "error", message: string) => void;
  /** حصة M-02 لكل تبويب في الثانية — الافتراضي 5 (مواصفة §4). */
  readonly redirectRatePerSecond?: number;
}

const DEFAULT_REDIRECT_RATE = 5;

export class MessagingDispatcher {
  private readonly handlers = new Map<MessageType, MessageHandlerOf<MessageType>>();
  /** dedup — روابط M-02 قيد المعالجة حاليًا (بديل pending-map الأصل). */
  private readonly pendingRedirectUrls = new Set<string>();
  /** rate limit — طوابع آخر ثانية لكل تبويب (security §3.A: الربط بsender.tab.id). */
  private readonly rateWindows = new Map<number, number[]>();
  private readonly opts: MessagingDispatcherOptions;
  private readonly redirectRate: number;

  constructor(opts: MessagingDispatcherOptions = {}) {
    this.opts = opts;
    this.redirectRate = opts.redirectRatePerSecond ?? DEFAULT_REDIRECT_RATE;
  }

  /** تسجيل معالج نوع — معالج واحد لكل نوع (مواصفة §6: توزيع محدد). */
  register<T extends MessageType>(type: T, handler: MessageHandlerOf<T>): void {
    this.handlers.set(type, handler as unknown as MessageHandlerOf<MessageType>);
  }

  /** الاشتراك في منفذ runtime — يعيد دالة إلغاء (Composition Root في T006). */
  attach(port: RuntimePort): () => void {
    return port.onMessage((msg, sender) => this.handle(msg, sender));
  }

  private async handle(raw: unknown, sender: RuntimeSenderInfo): Promise<unknown> {
    const respond = (requestId: string, code: ErrorCode | null, message: string, data?: unknown): unknown =>
      code === null
        ? { ok: true, requestId, data }
        : { ok: false, requestId, error: { code, message } };

    // 1) فحص المغلف — type من التعداد المغلق (رفض المجهول + تسجيل كمحاولة مشبوهة — مواصفة §4)
    const envelope = validateMessageEnvelope(raw);
    if (!envelope.ok || envelope.value === null) {
      const rawRequestId =
        typeof raw === "object" && raw !== null && typeof (raw as Record<string, unknown>)["requestId"] === "string"
          ? (raw as Record<string, unknown>)["requestId"] as string
          : "";
      if (envelope.errorCode === "E_UNKNOWN_TYPE") {
        this.opts.log?.("warn", `محاولة نوع رسالة مجهول: ${String((raw as Record<string, unknown>)["type"])}`);
      }
      return respond(rawRequestId, envelope.errorCode ?? "E_INVALID_PAYLOAD", envelope.message);
    }
    const { type, payload, requestId } = envelope.value;

    // 2) رفض المرسل المجهول — السياق لم يُستنتج من بنية المتصفح
    if (sender.context === null) {
      this.opts.log?.("warn", `مرسل مجهول السياق — رفض رسالة "${type}"`);
      return respond(requestId, "E_INVALID_PAYLOAD", "تعذر استنتاج سياق المرسل من بنية المتصفح — رفض (رفض المجهول)");
    }

    // 3) الحجم ≤ 8KB — فشل التسلسل (بنية دائرية) يعامل كفساد
    let bytes: number;
    try {
      bytes = messageSizeBytes(raw);
    } catch {
      return respond(requestId, "E_INVALID_PAYLOAD", "الرسالة غير قابلة للتسلسل JSON");
    }
    if (bytes > MAX_MESSAGE_BYTES) {
      return respond(requestId, "E_INVALID_PAYLOAD", `حجم الرسالة ${bytes} بايت يتجاوز الحد ${MAX_MESSAGE_BYTES}`);
    }

    // 4) مصفوفة SENDER_CONTEXTS — السياق المصرح له لكل نوع
    if (!isSenderContextAllowed(type, sender.context)) {
      this.opts.log?.("warn", `سياق "${sender.context}" غير مصرح له بإرسال "${type}"`);
      return respond(requestId, "E_INVALID_PAYLOAD", "سياق المرسل غير مصرح له بهذا النوع (مصفوفة SENDER_CONTEXTS)");
    }

    // 5) الحمولة حسب النوع — فشل أي حقل → رفض بلا تنفيذ جزئي (مواصفة §4)
    const payloadCheck = validatePayload(type, payload);
    if (!payloadCheck.ok) {
      return respond(requestId, payloadCheck.errorCode ?? "E_INVALID_PAYLOAD", payloadCheck.message);
    }

    // 6) ضوابط M-02 الخاصة (security §3.D): SSRF → rate limit → ثم المعالج وdedup
    if (type === "redirect.resolve") {
      const url = String(payload["url"]);
      if (isInternalNetworkUrl(url)) {
        this.opts.log?.("warn", `رفض SSRF: وجهة داخلية/localhost (${url})`);
        return respond(requestId, "E_INVALID_URL", "وجهة شبكة داخلية/localhost مرفوضة (E_INVALID_URL — SSRF)");
      }
      if (this.rateLimited(sender.tabId)) {
        return respond(requestId, "E_RATE_LIMIT", `تجاوز حصة ${this.redirectRate} طلب/ثانية/تبويب`);
      }
    }

    // 7) المعالج المسجل — غيابه خطأ خلفية (E_INTERNAL) لا رفض أمني
    const handler = this.handlers.get(type);
    if (handler === undefined) {
      this.opts.log?.("error", `لا معالج مسجل للنوع "${type}"`);
      return respond(requestId, "E_INTERNAL", `لا معالج مسجل للنوع "${type}"`);
    }

    // dedup: pending فقط أثناء المعالجة الفعلية — يزول مهما كانت النتيجة
    if (type === "redirect.resolve") {
      const url = String(payload["url"]);
      if (this.pendingRedirectUrls.has(url)) {
        return respond(requestId, "E_DUPLICATE_PENDING", "نفس الرابط قيد المعالجة حاليًا — لا طلب جديد");
      }
      this.pendingRedirectUrls.add(url);
      try {
        const data = await handler(payload as unknown as MessagePayloadMap[typeof type], sender);
        return respond(requestId, null, "", data);
      } catch (err) {
        if (err instanceof MessageFailure) {
          return respond(requestId, err.code, err.message);
        }
        this.opts.log?.("error", `معالج "${type}" فشل: ${err instanceof Error ? err.message : String(err)}`);
        return respond(requestId, "E_INTERNAL", `خطأ داخلي في معالجة "${type}"`);
      } finally {
        this.pendingRedirectUrls.delete(url);
      }
    }

    try {
      const data = await handler(payload as unknown as MessagePayloadMap[typeof type], sender);
      return respond(requestId, null, "", data);
    } catch (err) {
      if (err instanceof MessageFailure) {
        return respond(requestId, err.code, err.message);
      }
      this.opts.log?.("error", `معالج "${type}" فشل: ${err instanceof Error ? err.message : String(err)}`);
      return respond(requestId, "E_INTERNAL", `خطأ داخلي في معالجة "${type}"`);
    }
  }

  /** حصة M-02 — مفاتيح التبويب معزولة (null يفهرس سلة "مجهول" واحدة). */
  private rateLimited(tabId: number | null): boolean {
    const key = tabId ?? -1;
    const now = Date.now();
    const window = this.rateWindows.get(key) ?? [];
    const recent = window.filter((t) => now - t < 1000);
    if (recent.length >= this.redirectRate) {
      this.rateWindows.set(key, recent);
      return true;
    }
    recent.push(now);
    this.rateWindows.set(key, recent);
    return false;
  }
}
