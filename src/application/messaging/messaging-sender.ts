/**
 * المُرسل — MessagingSender (application).
 * المرجع: p03-messaging-spec §2 (المغلف والمهلة) + messaging-security §3/§5.
 *
 * المسؤولية: بناء المغلف (requestId UUID v4) + الفحوص الوقائية محليًا قبل الإرسال
 * (نوع معروف، سياق مصرح، حمولة صالحة، حجم ≤ 8KB) + مهلة 15s (فوق مهلة fetch 10s — ADR-04)
 * + مطابقة requestId في الاستجابة (منع سباقات الاستجابات المتقاطعة — مواصفة §2).
 *
 * ملاحظة موثقة: التعداد المغلق للأخطاء لا يضم رمزًا خاصًا للمرسل غير المصرح له —
 * يستخدم E_INVALID_PAYLOAD برسالة صريحة (لا اختراع رمز جديد خارج العقد).
 */

import { isMessageType, isSenderContextAllowed, messageSizeBytes, validatePayload } from "../../domain/guards.ts";
import { makeRequestId } from "../../domain/messages.ts";
import type { AnyExtensionResponse, ErrorCode, MessagePayloadMap, MessageType } from "../../domain/messages.ts";
import { MAX_MESSAGE_BYTES, SENDER_TIMEOUT_MS } from "../../domain/context.ts";
import type { BrowserContext } from "../../domain/context.ts";
import type { RuntimePort } from "../ports/runtime-port.ts";

/** خيارات المُرسل — المهلة قابلة للحقن للاختبار (الافتراضي 15s). */
export interface MessagingSenderOptions {
  readonly timeoutMs?: number;
}

/** إشارة انتهاء المهلة الداخلية — لا تخرج من الوحدة. */
class TimeoutSignal extends Error {}

export class MessagingSender {
  constructor(
    private readonly port: RuntimePort,
    private readonly opts: MessagingSenderOptions = {}
  ) {}

  /**
   * إرسال طلب موثق النوع — السياق يثبته Composition Root لكل نقطة دخول
   * (content-entry: "content-script"، popup: "popup"، options: "options").
   */
  async send<T extends MessageType>(
    type: T,
    payload: MessagePayloadMap[T],
    senderContext: BrowserContext
  ): Promise<AnyExtensionResponse<T>> {
    const requestId = makeRequestId();
    const localError = (code: ErrorCode, message: string): AnyExtensionResponse<T> => ({
      ok: false,
      requestId,
      error: { code, message },
    });

    // الفحوص المحلية — رفض فوري بلا إرسال (مواصفة §4: البيانات غير الصحيحة)
    if (!isMessageType(type)) {
      return localError("E_UNKNOWN_TYPE", `نوع غير معروف: ${String(type)}`);
    }
    if (!isSenderContextAllowed(type, senderContext)) {
      return localError(
        "E_INVALID_PAYLOAD",
        `السياق "${senderContext}" غير مصرح له بإرسال "${type}" (مصفوفة SENDER_CONTEXTS)`
      );
    }
    const payloadCheck = validatePayload(type, payload as unknown as Record<string, unknown>);
    if (!payloadCheck.ok) {
      return localError(payloadCheck.errorCode ?? "E_INVALID_PAYLOAD", payloadCheck.message);
    }
    const envelope = { type, payload, requestId };
    if (messageSizeBytes(envelope) > MAX_MESSAGE_BYTES) {
      return localError("E_INVALID_PAYLOAD", `حجم الرسالة يتجاوز الحد ${MAX_MESSAGE_BYTES} بايت`);
    }

    // الإرسال مع المهلة — انتهاؤها يلغي الاهتمام بالاستجابة اللاحقة (security §5)
    let timer: ReturnType<typeof setTimeout> | undefined;
    let raw: unknown;
    try {
      raw = await Promise.race([
        this.port.sendMessage(envelope),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new TimeoutSignal()), this.opts.timeoutMs ?? SENDER_TIMEOUT_MS);
        }),
      ]);
    } catch (err) {
      if (err instanceof TimeoutSignal) {
        return localError("E_TIMEOUT", `انتهت مهلة المُرسل (${this.opts.timeoutMs ?? SENDER_TIMEOUT_MS}ms)`);
      }
      // خطأ اتصال: لا مستقبِل / قناة مغلقة
      return localError("E_INTERNAL", `فشل الاتصال بالخلفية: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }

    // التحقق من شكل الاستجابة ومطابقة requestId
    if (typeof raw !== "object" || raw === null) {
      return localError("E_INTERNAL", "استجابة غير كائنية من المستقبِل");
    }
    const res = raw as Record<string, unknown>;
    if (res["requestId"] !== requestId) {
      return localError("E_INTERNAL", "استجابة لا تطابق requestId الطلب — سباق استجابات محتمل");
    }
    if (res["ok"] !== true && res["ok"] !== false) {
      return localError("E_INTERNAL", "استجابة بلا حقل ok منطقي");
    }
    return raw as AnyExtensionResponse<T>;
  }
}
