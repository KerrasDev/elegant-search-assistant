/**
 * عقد مخطط التخزين — StorageSchema.
 * المرجع الحاكم: docs/design/p03/p03-storage-spec.md (§2 المخطط، §7 خريطة المفاتيح).
 *
 * نطاق P05-T003: عقد الأنواع فقط. تنفيذ ال Port/Adapter والدمج المتحفظ والترحيل
 * نطاق P05-T004 — لا كود تنفيذي هنا.
 */

import type { EngineId } from "./engine.ts";
import type { UserSettings } from "./settings.ts";

/** مناطق تخزين WebExtensions المستخدمة (مواصفة §1.3: فصل الدائم عن المؤقت). */
export type StorageAreaName = "local" | "session";

/** مسار مفاتيح التخزين الموحدة (مواصفة §7) — الوصول عبر دوال القراءة لا نصًا حرًا. */
export const STORAGE_KEYS = {
  /** إعدادات المستخدم — local، الكاتب الوحيد Settings Manager. */
  settings: "settings",
  /** نسخة من بيانات تالفة للفحص اليدوي — local. */
  corruptBackup: "settings.corruptBackup",
  /** نسخة احتياطية قبل الاستيراد — local. */
  preImportBackup: "settings.preImportBackup",
  /** آخر 200 سجل تشخيصي (حلقي) — local. */
  diagnosticsLog: "diagnostics.log",
  /** حالة تبويب الجلسة — session، بديل __Navigation#INFO__ القابل للقراءة من الصفحة. */
  sessionNavInfo: "session.navInfo",
  /** خريطة روابط مفكوكة للجلسة — session، بديل ذاكرة الصفحة. */
  sessionRedirectCache: "session.redirectCache",
} as const;

/** مفتاح تخزين صالح — مسموح فقط في مفتاح من الخريطة أعلاه. */
export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/** حالة تبويب الجلسة — بديل __Navigation#INFO__ الأصلي (مواصفة §7). */
export interface SessionNavInfo {
  /** معرف التبويب — من sender.tab.id (ما يوفره المتصفح، لا ما ترسله الصفحة). */
  readonly tabId: number;
  /** محرك الصفحة الحالية إن كانت صفحة بحث معروفة. */
  readonly engineId: EngineId | null;
  /** رابط الصفحة — مخطط http/https، طول ≤ 2048. */
  readonly url: string;
}

/** سجل تشخيصي واحد من السجل الحلقي (آخر 200). */
export interface LogEntry {
  /** زمن الحدث — epoch milliseconds. */
  readonly timestamp: number;
  readonly level: "info" | "warn" | "error";
  readonly message: string;
  /** تفاصيل إضافية قابلة للتسلسل، أو null. */
  readonly detail: unknown | null;
}

/**
 * شكل البيانات كما تُقرأ من/تُكتب إلى منطقة تخزين.
 * قاعدة الدمج المتحفظ (مواصفة §3): كل مفتاح مفقود يأخذ الافتراضي، والموجود يُتحقق منه،
 * ولا حذف لأي بيانات موجودة أبدًا.
 */
export interface StorageSchema {
  /** منطقة local — إعدادات المستخدم الدائمة. */
  readonly local: {
    readonly [STORAGE_KEYS.settings]: UserSettings | undefined;
    readonly [STORAGE_KEYS.corruptBackup]?: unknown;
    readonly [STORAGE_KEYS.preImportBackup]?: unknown;
    readonly [STORAGE_KEYS.diagnosticsLog]?: readonly LogEntry[];
  };
  /** منطقة session — حالة الجلسة المؤقتة بين السياقات. */
  readonly session: {
    readonly [STORAGE_KEYS.sessionNavInfo]?: Record<number, SessionNavInfo>;
    readonly [STORAGE_KEYS.sessionRedirectCache]?: Readonly<Record<string, string>>;
  };
}
