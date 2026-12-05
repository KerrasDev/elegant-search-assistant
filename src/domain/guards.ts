/**
 * تحقق وقت التشغيل للعقود — Runtime Guards.
 * المرجع: p03-engine-def-spec §3 (قواعد التحقق) + p03-storage-spec §2 (قواعد الإلزامية)
 * + p03-messaging-spec §2-§4 + messaging-security §3.B.
 *
 * لماذا هذا الملف: TypeScript يفحص وقت الترجمة فقط؛ البيانات القادمة من
 * storage/الرسائل غير موثوقة ويجب فحصها بنيويًا قبل أي استخدام.
 *
 * قاعدة الدومين (G1): لا WebExtensions ولا DOM هنا — دوال فحص خالصة.
 */

import { ERROR_CODES, MESSAGE_TYPES } from "./messages.ts";
import type { ErrorCode, MessageType } from "./messages.ts";
import type { EngineId } from "./engine.ts";
import type { ThemeMode } from "./settings.ts";
import type { BrowserContext } from "./context.ts";
import { SENDER_CONTEXTS } from "./context.ts";

/** نتيجة فحص موحدة — بلا استثناءات: الخطأ قيمة تُعاد. */
export interface GuardResult<T> {
  readonly ok: boolean;
  readonly value: T | null;
  /** رمز خطأ من تعداد الرسائل عند الفشل، أو null. */
  readonly errorCode: ErrorCode | null;
  /** رسالة بشرية للتشخيص — لا تُعرض للمستخدم النهائي مباشرة. */
  readonly message: string;
}

/** فحص ناجح. */
function ok<T>(value: T): GuardResult<T> {
  return { ok: true, value, errorCode: null, message: "" };
}

/** فشل فحص برمز من تعداد الأخطاء. */
function fail<T>(errorCode: ErrorCode, message: string): GuardResult<T> {
  return { ok: false, value: null, errorCode, message };
}

/** هل القيمة كائن (ليست null/مصفوفة)؟ */
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** هل القيمة سلسلة ضمن التعداد المطلوب؟ */
function isOneOf<T extends string>(v: unknown, allowed: readonly T[]): v is T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v);
}

/** نمط معرف المحرك — مواصفة engine-def §3: ^[a-z][a-z0-9-]{1,20}$ */
const ENGINE_ID_RE = /^[a-z][a-z0-9-]{1,20}$/;

/**
 * تحويل سلسلة إلى EngineId بعد فحص النمط وقت التشغيل.
 * نقطة الإنشاء الوحيدة للنوع الاسمي — كل ما عداها يفشل الفحص.
 */
export function toEngineId(v: unknown): GuardResult<EngineId> {
  if (typeof v !== "string" || !ENGINE_ID_RE.test(v)) {
    return fail("E_INVALID_PAYLOAD", `معرف محرك غير صالح: ${String(v)}`);
  }
  return ok(v as EngineId);
}

// ── ThemeMode (قرار K02) ──

const THEME_MODES: readonly ThemeMode[] = ["system", "light", "dark"];

/** فحص قيمة المظهر — الفاسد يرد إلى "system" (K02/P04U-T006 §3.2). */
export function isThemeMode(v: unknown): v is ThemeMode {
  return isOneOf(v, THEME_MODES);
}

// ── الرسائل (messaging-spec §2 + security §3.B) ──

/** هل type من التعداد المغلق؟ */
export function isMessageType(v: unknown): v is MessageType {
  return isOneOf(v, MESSAGE_TYPES);
}

/**
 * فحص مغلف رسالة وارد: type معروف + payload كائن + requestId سلسلة UUID-like.
 * فحص الحمولة التفصيلي (حسب النوع) مسؤولية layer أعلى تستدعي validatePayload.
 */
export function validateMessageEnvelope(
  raw: unknown
): GuardResult<{ type: MessageType; payload: Record<string, unknown>; requestId: string }> {
  if (!isPlainObject(raw)) {
    return fail("E_INVALID_PAYLOAD", "الرسالة ليست كائنًا");
  }
  if (!isMessageType(raw["type"])) {
    return fail("E_UNKNOWN_TYPE", `نوع رسالة غير معروف: ${String(raw["type"])}`);
  }
  if (!isPlainObject(raw["payload"])) {
    return fail("E_INVALID_PAYLOAD", "الحمولة ليست كائنًا");
  }
  if (typeof raw["requestId"] !== "string" || raw["requestId"].length === 0) {
    return fail("E_INVALID_PAYLOAD", "requestId مفقود أو ليس سلسلة");
  }
  return ok({ type: raw["type"], payload: raw["payload"], requestId: raw["requestId"] });
}

/** طول الرسالة كاملة بالبايت (UTF-8) — الحد 8KB (مواصفة §7.3). */
export function messageSizeBytes(msg: unknown): number {
  return new TextEncoder().encode(JSON.stringify(msg)).length;
}

/**
 * فحص سياق المرسل مقابل النوع (security §3.A):
 * هل يُسمح لهذا السياق بإرسال هذا النوع أصلًا؟
 */
export function isSenderContextAllowed(
  type: MessageType,
  context: BrowserContext
): boolean {
  const allowed = SENDER_CONTEXTS[type];
  return Array.isArray(allowed) && allowed.includes(context);
}

// ── فحوص مشتركة للحُمولات (messaging-spec §3 — الحدود) ──

/** مخطط http/https فقط + طول ≤ 2048 (سلسلة الفحص الثلاثية الموثقة). */
export function isSafeUrlString(v: unknown): v is string {
  if (typeof v !== "string" || v.length > 2048) return false;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** سلسلة استعلام ≤ 512 (حد HTML5 لحقول البحث — M-03). */
export function isQueryString(v: unknown): v is string {
  return typeof v === "string" && v.length <= 512;
}

/**
 * فحص SSRF (security §3.D): وجهة شبكة داخلية/localhost → مرفوضة كـE_INVALID_URL
 * (توثيق تسمية — لا نوع جديد وفق security §4).
 * النطاق المغطى: loopback 127/8 + 0/8، RFC1918 (10/8، 172.16/12، 192.168/16)،
 * link-local 169.254/16، localhost.* و.local، IPv6 (::1، ::، fc00::/7، fe80::/10).
 * WHATWG URL يوحد الصيغ الرقمية البديلة (0x7f.1، 2130706433) إلى dotted quad — الفحص يلتقطها.
 */
export function isInternalNetworkUrl(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return true; // غير قابل للتحليل → عامل كداخلي (فشل مغلق)
  }
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (v4 !== null) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  // IPv6 — hostname بين قوسين مع WHATWG URL
  const v6 = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (v6 === "::" || v6 === "::1") return true;
  if (v6.startsWith("fc") || v6.startsWith("fd")) return true; // fc00::/7 unique local
  if (/^fe[89ab]/.test(v6)) return true; // fe80::/10 link-local
  return false;
}

/**
 * فحص حمولة حسب النوع — القواعد من جدول messaging-spec §3.
 * ملاحظة نطاق P05: فحص engineId مقابل Registry الفعلي يتم في T007/T005
 * (يتطلب السجل المُنشأ) — هنا الفحص البنيوي + النمط.
 */
export function validatePayload(
  type: MessageType,
  payload: Record<string, unknown>
): GuardResult<Record<string, unknown>> {
  const need = (k: string): GuardResult<Record<string, unknown>> =>
    fail("E_INVALID_PAYLOAD", `الحقل المطلوب مفقود أو غير صالح: ${k}`);

  switch (type) {
    case "page.reportContext": {
      if (!toEngineId(payload["engineId"]).ok) return need("engineId");
      if (!isSafeUrlString(payload["url"])) return need("url");
      return ok(payload);
    }
    case "redirect.resolve": {
      if (!isSafeUrlString(payload["url"])) return need("url");
      if (!toEngineId(payload["engineId"]).ok) return need("engineId");
      if (
        typeof payload["ruleIndex"] !== "number" ||
        !Number.isInteger(payload["ruleIndex"]) ||
        payload["ruleIndex"] < 0
      ) {
        return need("ruleIndex");
      }
      return ok(payload);
    }
    case "engine.switch": {
      if (!toEngineId(payload["targetEngineId"]).ok) return need("targetEngineId");
      if (!isQueryString(payload["query"])) return need("query");
      if (!isOneOf(payload["searchType"], ["web", "image"] as const)) return need("searchType");
      if (typeof payload["newTab"] !== "boolean") return need("newTab");
      return ok(payload);
    }
    case "cookies.apply": {
      if (!toEngineId(payload["engineId"]).ok) return need("engineId");
      return ok(payload);
    }
    case "permissions.requestOrigins": {
      if (
        !Array.isArray(payload["origins"]) ||
        payload["origins"].length === 0 ||
        !payload["origins"].every((o) => typeof o === "string")
      ) {
        return need("origins");
      }
      return ok(payload);
    }
    case "diagnostics.get": {
      if (payload["since"] !== undefined && typeof payload["since"] !== "number") {
        return need("since");
      }
      return ok(payload);
    }
    default: {
      // استنفاد حالات التعداد (مواصفة §7.1: لا نوع عام يمرر أي شيء)
      const exhaustive: never = type;
      return fail("E_UNKNOWN_TYPE", `نوع غير مفحوص: ${String(exhaustive)}`);
    }
  }
}

/** تصدير تعداد الأخطاء للاستهلاك الموحد (وليس سلاسل حرة). */
export { ERROR_CODES };
