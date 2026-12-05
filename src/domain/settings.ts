/**
 * عقد إعدادات المستخدم — UserSettings ومشتقاته.
 * المرجع الحاكم: docs/design/p03/p03-storage-spec.md (§2 المخطط، §3 DEFAULTS)
 * + قرار D-07 (P04U-T004: ثلاثية إلزامية) + قرار K02 (P04U-T006: theme).
 *
 * ملاحظة نطاق: هذا الملف عقود أنواع فقط — DEFAULTS والدمج المتحفظ والترحيل
 * نطاق P05-T004 (نظام التخزين)، لا يُنفذ هنا.
 */

import type { EngineId } from "./engine.ts";

/** قيم المظهر المسموحة — قرار K02: الافتراضي "system" (اتباع prefers-color-scheme حيًّا). */
export type ThemeMode = "system" | "light" | "dark";

/** لغة الواجهة — من default_locale الأصلي، الافتراضي "ar". */
export type LanguageCode = "ar" | "en";

/**
 * المحركات المفضلة — قرار D-07 (P04U-T004): **ثلاثة بالضبط**، لا 1-3.
 * - ترتيب المصفوفة = ترتيب اختيار المستخدم وله معنى لسلوك زر الانتقال (§4.3).
 * - القيمة الافتراضية ["google","bing","baidu"] — ترجمة [1,2,3] الأصلية (L2498).
 * - كل معرف يجب أن يكون مسجلًا في Registry وبلا تكرار (تحقق guards.ts + Registry).
 */
export type FavoriteEngines = [EngineId, EngineId, EngineId];

/** قاعدة فلترة نتائج واحدة — من _resultFilter_ الأصلي. */
export interface FilterRule {
  /** معرف فريد محليًا. */
  readonly id: string;
  /** regex أو نص — كما صيغة الأصل؛ يجب أن يكون regex قابلًا للترجمة (try/catch). */
  readonly pattern: string;
  /**
   * blocklist/allowlist — موسع عن الأصل (كان block فقط).
   * ⚠️ D-11 غير محسوم: البنية تبقى كما هي وعرض allow ينتظر قرار المستخدم (P04U-T007).
   */
  readonly type: "block" | "allow";
  /** الأصل حالة-غير-حساسة دائمًا — الافتراض false (متوافق). */
  readonly matchCase: boolean;
  /** تعطيل قاعدة فردية — تحسين موثق على الأصل. */
  readonly enabled: boolean;
  /** نطاق محركات — "all" أو قائمة معرفات (Feature Enhancement مؤجل، البنية جاهزة). */
  readonly scope: "all" | readonly string[];
}

/** إعدادات التمييز — من isHighlight وhlstyle الأصليين. */
export interface HighlightSettings {
  readonly enabled: boolean;
  /** صيغة #RRGGBB — القيم الافتراضية تُثبت من hlstyle (L1613) في T004، لا اختراع. */
  readonly colors: { readonly primary: string; readonly secondary: string };
}

/** إعدادات فك التوجيه — من isDecodeURI الأصلي. */
export interface RedirectCleanerSettings {
  readonly enabled: boolean;
  /** ثابت — قرار الأداء المحفوظ (debounce 50ms لفك Google عند التحويم). */
  readonly hoverOnlyForGoogle: true;
}

/** إعدادات الفلترة — من _resultFilter_ الأصلي. */
export interface ResultFilterSettings {
  readonly enabled: boolean;
  readonly rules: readonly FilterRule[];
}

/**
 * عقد إعدادات المستخدم الكامل — مخطط §2 من مواصفة التخزين حرفيًا.
 * كل حقل يقابل قيمة موثقة في _configures_/_resultFilter_ الأصليين — لا إعدادات مبتدعة.
 * مفتاح التخزين الوحيد لهذا الكائن: `settings` (منطقة local، الكاتب الوحيد Settings Manager).
 */
export interface UserSettings {
  /** إصدار المخطط — أساس الترحيل (الحالي: 1). */
  readonly schemaVersion: number;

  // ── عام ──
  readonly language: LanguageCode;
  readonly enabled: boolean;
  readonly antiAds: boolean;
  readonly isDebug: boolean;
  readonly theme: ThemeMode;

  // ── المحركات ──
  /** ⚠️ D-07: ثلاثة بالضبط — تحقق الأصل L2036 (رسالة النقص بالعدّاد). */
  readonly selectedSite: FavoriteEngines;
  readonly openInNewTab: boolean;

  // ── التمييز ──
  readonly highlight: HighlightSettings;

  // ── فك التوجيه ──
  readonly redirectCleaner: RedirectCleanerSettings;

  // ── الفلترة ──
  readonly resultFilter: ResultFilterSettings;

  // ── إداري ──
  /** آخر إصدار عُرض له "ما الجديد" — بديل _autoupdate_، أو null. */
  readonly lastChangelogShown: string | null;
}
