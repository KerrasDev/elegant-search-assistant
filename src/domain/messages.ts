/**
 * عقد الرسائل — ExtensionMessage وأنواعها المشتركة.
 * المرجع الحاكم: docs/design/p03/p03-messaging-spec.md (§2 البنية، §3 الجدول الكامل)
 * + docs/architecture/p03-update-messaging-security.md (§3 الضوابط، §4 المخططات).
 *
 * مبادئ ملزمة (مواصفة §2 و§4):
 * - type من تعداد مغلق — أي قيمة خارجه ترفض فورًا (E_UNKNOWN_TYPE).
 * - requestId (UUID v4) لغرض وحيد: مطابقة الاستجابة بطلبها — لا علاقة له بأي توقيع.
 * - لا حقل تنفيذي إطلاقًا: لا دوال، لا selectors تُمرر للتنفيذ — بيانات فقط.
 * - المهلة القصوى للمُرسل: 15 ثانية.
 * - الرسالة كاملة ≤ 8KB (مواصفة §7.3).
 */

import type { EngineId } from "./engine.ts";

/** نوع الرسالة من التعداد المغلق السبعة (مواصفة §3 — لا أنواع بلا مستقبل حقيقي). */
export const MESSAGE_TYPES = [
  "page.reportContext", // M-01: CSC → BGC
  "redirect.resolve", // M-02: RCS(عبر CSC) → BGC
  "engine.switch", // M-03/M-05: CSC أو Popup → BGC
  "cookies.apply", // M-04: CSC → BGC — موقوف على ADR-09
  "permissions.requestOrigins", // M-06: Options/Popup → BGC
  "diagnostics.get", // M-07: Options → BGC
] as const;

export type MessageType = (typeof MESSAGE_TYPES)[number];

/** رموز الأخطاء من التعداد المغلق (messaging-security §4). */
export const ERROR_CODES = [
  "E_UNKNOWN_TYPE",
  "E_INVALID_PAYLOAD",
  "E_INVALID_URL",
  "E_RATE_LIMIT",
  "E_DUPLICATE_PENDING",
  "E_NETWORK",
  "E_TIMEOUT",
  "E_NO_DESTINATION",
  "E_UNKNOWN_ENGINE",
  "E_NAVIGATION_FAILED",
  "E_ADR09_PENDING",
  "E_INTERNAL",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

/** رسالة خطأ موحدة — code من التعداد أعلاه + رسالة بشرية. */
export interface MessageError {
  readonly code: ErrorCode;
  readonly message: string;
}

// ── الحمولات حسب النوع (مواصفة §3 — الجدول الكامل) ──

/** M-01: إبلاغ الخلفية بسياق الصفحة — لأغراض diagnostics. */
export interface PageReportContextPayload {
  readonly engineId: EngineId;
  /** مخطط http/https، طول ≤ 2048. */
  readonly url: string;
}

/** M-02: فك رابط توجيه عبر fetch الخلفية — وظيفة أصلية #9. */
export interface RedirectResolvePayload {
  /** مخطط http/https فقط، طول ≤ 2048، ليس نطاق الإضافة (منع self-request). */
  readonly url: string;
  readonly engineId: EngineId;
  /** ضمن قواعد فك التوجيه المعلنة للمحرك. */
  readonly ruleIndex: number;
}

/** M-03/M-05: تنفيذ تبديل محرك — وظيفة أصلية #1-3. */
export interface EngineSwitchPayload {
  readonly targetEngineId: EngineId;
  /** سلسلة ≤ 512 (حد HTML5 لحقول البحث). */
  readonly query: string;
  readonly searchType: "web" | "image";
  readonly newTab: boolean;
}

/** M-04: تطبيق كوكيز تفضيلات محرك — القواعد تُقرأ من EngineDef بالخلفية، لا من الرسالة. */
export interface CookiesApplyPayload {
  readonly engineId: EngineId;
}

/** M-06: طلب نطاقات وجهات فك التوجيه — ⊆ قائمة Registry المغلقة حصرًا. */
export interface PermissionsRequestOriginsPayload {
  readonly origins: readonly string[];
}

/** M-07: جلب سجل diagnostics — منذ زمن اختياري. */
export interface DiagnosticsGetPayload {
  readonly since?: number;
}

/** خريطة النوع → حمولته (تحقق وقت التشغيل عبر guards). */
export interface MessagePayloadMap {
  readonly "page.reportContext": PageReportContextPayload;
  readonly "redirect.resolve": RedirectResolvePayload;
  readonly "engine.switch": EngineSwitchPayload;
  readonly "cookies.apply": CookiesApplyPayload;
  readonly "permissions.requestOrigins": PermissionsRequestOriginsPayload;
  readonly "diagnostics.get": DiagnosticsGetPayload;
}

/**
 * مغلف الطلب العام — T يقيد payload إلى حمولته الصحيحة.
 * requestId يولّده المرسل (UUID v4) ويُطابق في الاستجابة.
 */
export interface ExtensionMessage<T extends MessageType = MessageType> {
  readonly type: T;
  readonly payload: MessagePayloadMap[T];
  readonly requestId: string;
}

// ── الاستجابات حسب النوع (مواصفة §3) ──

/** استجابة ناجحة موحدة — data حسب النوع. */
export interface ExtensionResponse<T extends MessageType = MessageType> {
  readonly ok: true;
  readonly requestId: string;
  readonly data: ResponseDataMap[T];
}

/** استجابة فاشلة موحدة. */
export interface ExtensionErrorResponse {
  readonly ok: false;
  readonly requestId: string;
  readonly error: MessageError;
}

/** خريطة النوع → بيانات استجابته الناجحة. */
export interface ResponseDataMap {
  readonly "page.reportContext": { readonly acknowledged: true };
  readonly "redirect.resolve": {
    /** مفحوص المخطط والطول قبل الإرسال. */
    readonly finalUrl: string;
    readonly depth: number;
  };
  readonly "engine.switch": { readonly navigated: true };
  readonly "cookies.apply": {
    readonly applied: true;
    readonly reloadRequired: boolean;
  };
  readonly "permissions.requestOrigins": {
    readonly granted: boolean;
    readonly grantedOrigins: readonly string[];
  };
  readonly "diagnostics.get": {
    readonly version: string;
    readonly browser: string;
    readonly log: readonly unknown[];
  };
}

/** أي استجابة (ناجحة أو فاشلة). */
export type AnyExtensionResponse<T extends MessageType = MessageType> =
  | ExtensionResponse<T>
  | ExtensionErrorResponse;

/** إجبار TypeScript على استنفاد الحالات عند إضافة نوع جديد (مواصفة §7.1). */
export type AssertNever<T extends never> = T;

/**
 * توليد requestId — UUID v4 لغرض وحيد: مطابقة الاستجابة بطلبها (security §2).
 * بديل Math.random بصيغة v4 للبيئات بلا crypto.randomUUID.
 */
export function makeRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const hex = "0123456789abcdef";
  let out = "";
  for (let i = 0; i < 36; i++) {
    if (i === 8 || i === 13 || i === 18 || i === 23) out += "-";
    else if (i === 14) out += "4";
    else if (i === 19) out += hex[(Math.floor(Math.random() * 16) & 0x3) | 0x8];
    else out += hex[Math.floor(Math.random() * 16)];
  }
  return out;
}
