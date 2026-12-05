/**
 * القيم الافتراضية للإعدادات + التحقق + الدمج المتحفظ — DEFAULTS / validateSettings / mergeWithDefaults.
 * المرجع الحاكم: docs/design/p03/p03-storage-spec.md (§2 المخطط، §3 DEFAULTS والدمج، §5 الحالات المعطوبة)
 * + P04U-T004 (D-07 الثلاثية) + P04U-T006 (K02 theme).
 *
 * القيم المصدرية (reference/original-repo/Google & Baidu Switcher.user.js):
 * - الألوان L2498-2500: customColor = { foregroundColor: "#f73131cd", backgroundColor: "#ffff80ad" }
 *   → highlight.colors.primary = backgroundColor (#ffff80ad، خلفية التمييز)
 *   → highlight.colors.secondary = foregroundColor (#f73131cd، لون نص الكلمة)
 *   ⚠️ الأصل يستخدم hex-8 مع شفافية alpha — نمط التحقق يقبل 6 و8 خانات (CSS hex القياسية).
 * - selectedEngine [1,2,3] L2498 → selectedSite ["google","bing","baidu"] وفق جدول مقابلة T007.
 * - انحرافات موثقة عن الأصل (المواصفة الحاكمة §3 قُدمت على سلوكه):
 *   • highlight.enabled: true (المواصفة) مقابل keywordHighlight: false في الأصل L2498.
 *   • openInNewTab: false (المواصفة، مقابلة localWindow: true الأصلية — قلبناها: الأصل يفتح
 *     في النافذة الحالية افتراضيًا، والمواصفة اعتمدت "تبويب جديد = false" أي نفس سلوك الأصل).
 *   • antiAds: true (المواصفة) مقابل antiAds: false في الأصل L2499.
 *   القيم المنقولة من الأصل حرفيًا: selectedSite + الألوان + resultFilter.enabled: false
 *   + redirectCleaner.enabled: true (مقابلة antiLinkRedirect: true L2500).
 *
 * قاعدة الدمج المتحفظ (§3): لا حذف لأي مفتاح موجود أبدًا؛ المفقود يأخذ الافتراضي،
 * والفاسد يأخذ الافتراضي وحده مع تسجيل — بديل "التفريغ التعاقدي" للأصل (L2500-2503).
 */

import type { EngineId } from "./engine.ts";
import type { UserSettings } from "./settings.ts";
import { isThemeMode, toEngineId } from "./guards.ts";

/** إصدار المخطط الحالي — أساس الترحيل (مواصفة §2). */
export const CURRENT_SCHEMA_VERSION = 1;

/** رموز نتيجة التحقق — بلا استثناءات (نفس نهج guards). */
export type SettingsIssueCode =
  | "invalid_type"        // نوع الحقل خاطئ
  | "selected_site_count" // الثلاثية D-07: الطول ≠ 3
  | "selected_site_id"    // معرف غير صالح النمط
  | "selected_site_dup"   // تكرار معرف
  | "theme_invalid"       // theme خارج التعداد (يرد إلى system)
  | "color_invalid"       // لون خارج نمط hex
  | "schema_version";     // schemaVersion ليس عددًا صحيحًا موجبًا

/** موقع خطأ واحد (مسار الحقل + الرمز + رسالة تشخيصية). */
export interface SettingsIssue {
  readonly field: string;
  readonly code: SettingsIssueCode;
  readonly message: string;
}

/** نتيجة تحقق موحدة. */
export interface SettingsValidationResult {
  readonly ok: boolean;
  readonly issues: readonly SettingsIssue[];
}

/**
 * القيم الافتراضية — كائن واحد مجمد (مواصفة §3).
 * قيم الألوان منقولة حرفيًا من المصدر L2498-2500 — لا اختراع.
 */
export const DEFAULTS: Readonly<UserSettings> = deepFreeze({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  language: "ar",
  enabled: true,
  antiAds: true,
  isDebug: false,
  theme: "system", // K02
  selectedSite: ["google", "bing", "baidu"] as unknown as [EngineId, EngineId, EngineId], // D-07 — ترجمة [1,2,3] L2498
  openInNewTab: false,
  highlight: {
    enabled: true,
    colors: {
      primary: "#ffff80ad",   // backgroundColor الأصل — خلفية التمييز
      secondary: "#f73131cd", // foregroundColor الأصل — لون النص
    },
  },
  redirectCleaner: { enabled: true, hoverOnlyForGoogle: true },
  resultFilter: { enabled: false, rules: [] },
  lastChangelogShown: null,
});

/** تجميد عميق — حماية المرجع المشترك من التعديل العرضي. */
function deepFreeze<T>(obj: T): T {
  if (obj !== null && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const v of Object.values(obj as Record<string, unknown>)) deepFreeze(v);
  }
  return obj;
}

/** نسخة قابلة للتعديل من كائن مجمد (JSON round-trip — البيانات صرفة قابلة للتسلسل). */
function clone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

/** نمط لون CSS hex — 6 خانات (RGB) أو 8 خانات (RGBA مع alpha — صيغة المصدر الأصلي). */
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$/;

/** هل القيمة كائن صرف؟ */
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** هل sel مصفوفة معرفات صالحة النمط بطول 3؟ يعيد المعرفات أو null. */
function asEngineIds(v: unknown): EngineId[] | null {
  if (!Array.isArray(v) || v.length !== 3) return null;
  const ids: EngineId[] = [];
  for (const item of v) {
    const r = toEngineId(item);
    if (!r.ok || r.value === null) return null;
    ids.push(r.value);
  }
  return ids;
}

/** رسالة النقص/الزائد بنمط الأصل L2036 (عدّاد عربي صحيح). */
function selectedSiteCountMessage(sel: unknown): string {
  if (!Array.isArray(sel)) return "selectedSite مصفوفة متوقعة";
  const diff = sel.length - 3;
  if (diff < 0) {
    const n = Math.abs(diff);
    const word = n === 1 ? "محرك واحد" : n === 2 ? "محركين" : `${n} محركات`;
    return `ينقصك ${word} لإكمال الثلاثية الإلزامية (D-07)`;
  }
  return `الاختيار زائد بمقدار ${diff} — ثلاثة بالضبط (D-07)`;
}

/**
 * التحقق الكامل من كائن إعدادات (مواصفة §2 "تحقق الصحة" + D-07).
 * يعاد فحص كل الحقول وتُجمع الأخطاء — لا استثناءات، لا تنفيذ جزئي.
 * ملاحظة نطاق: فحص الوجود في Registry الفعلي يتم في T007/T008 (السجل لم يُنشأ بعد) —
 * هنا النمط البنيوي + الثلاثية.
 */
export function validateSettings(candidate: unknown): SettingsValidationResult {
  const issues: SettingsIssue[] = [];
  if (!isPlainObject(candidate)) {
    return {
      ok: false,
      issues: [{ field: "(root)", code: "invalid_type", message: "الإعدادات ليست كائنًا" }],
    };
  }
  const c: Record<string, unknown> = candidate;

  // schemaVersion — عدد صحيح موجب (مواصفة §2)
  if (typeof c["schemaVersion"] !== "number" || !Number.isInteger(c["schemaVersion"]) || c["schemaVersion"] <= 0) {
    issues.push({ field: "schemaVersion", code: "schema_version", message: "ليس عددًا صحيحًا موجبًا" });
  }

  // الحقول المنطقية العلوية
  for (const key of ["enabled", "antiAds", "isDebug", "openInNewTab"] as const) {
    if (typeof c[key] !== "boolean") {
      issues.push({ field: key, code: "invalid_type", message: "منطقي متوقع" });
    }
  }

  // language — من التعداد (الفاسد يرد "ar" عند الدمج)
  if (c["language"] !== "ar" && c["language"] !== "en") {
    issues.push({ field: "language", code: "invalid_type", message: "خارج التعداد ar/en" });
  }

  // theme — K02: الفاسد يرد "system" (P04U-T006 §3.2)
  if (!isThemeMode(c["theme"])) {
    issues.push({ field: "theme", code: "theme_invalid", message: "خارج التعداد system/light/dark — يرد إلى system" });
  }

  // selectedSite — D-07: ثلاثة بالضبط، بلا تكرار، نمط صالح
  if (!Array.isArray(c["selectedSite"]) || c["selectedSite"].length !== 3) {
    issues.push({
      field: "selectedSite",
      code: "selected_site_count",
      message: selectedSiteCountMessage(c["selectedSite"]), // نمط رسالة الأصل L2036
    });
  } else {
    const seen = new Set<string>();
    for (let i = 0; i < c["selectedSite"].length; i++) {
      const item = c["selectedSite"][i];
      if (typeof item !== "string" || !toEngineId(item).ok) {
        issues.push({ field: `selectedSite[${i}]`, code: "selected_site_id", message: `معرف غير صالح: ${String(item)}` });
      } else if (seen.has(item)) {
        issues.push({ field: `selectedSite[${i}]`, code: "selected_site_dup", message: `معرف مكرر: ${item}` });
      } else {
        seen.add(item);
      }
    }
  }

  // highlight — كائن + enabled منطقي + ألوان hex (6 أو 8 خانات)
  if (!isPlainObject(c["highlight"])) {
    issues.push({ field: "highlight", code: "invalid_type", message: "كائن متوقع" });
  } else {
    const h = c["highlight"];
    if (typeof h["enabled"] !== "boolean") {
      issues.push({ field: "highlight.enabled", code: "invalid_type", message: "منطقي متوقع" });
    }
    if (!isPlainObject(h["colors"])) {
      issues.push({ field: "highlight.colors", code: "invalid_type", message: "كائن متوقع" });
    } else {
      for (const k of ["primary", "secondary"] as const) {
        const v = h["colors"][k];
        if (typeof v !== "string" || !HEX_COLOR_RE.test(v)) {
          issues.push({ field: `highlight.colors.${k}`, code: "color_invalid", message: `ليس لون hex صالحًا (6 أو 8 خانات): ${String(v)}` });
        }
      }
    }
  }

  // redirectCleaner — كائن + enabled منطقي + hoverOnlyForGoogle ثابت true (قرار الأداء المحفوظ)
  if (!isPlainObject(c["redirectCleaner"])) {
    issues.push({ field: "redirectCleaner", code: "invalid_type", message: "كائن متوقع" });
  } else {
    const rc = c["redirectCleaner"];
    if (typeof rc["enabled"] !== "boolean") {
      issues.push({ field: "redirectCleaner.enabled", code: "invalid_type", message: "منطقي متوقع" });
    }
    if (rc["hoverOnlyForGoogle"] !== true) {
      issues.push({ field: "redirectCleaner.hoverOnlyForGoogle", code: "invalid_type", message: "ثابت تصميمي — يجب أن يبقى true" });
    }
  }

  // resultFilter — كائن + enabled منطقي + rules مصفوفة قواعد
  if (!isPlainObject(c["resultFilter"])) {
    issues.push({ field: "resultFilter", code: "invalid_type", message: "كائن متوقع" });
  } else {
    const rf = c["resultFilter"];
    if (typeof rf["enabled"] !== "boolean") {
      issues.push({ field: "resultFilter.enabled", code: "invalid_type", message: "منطقي متوقع" });
    }
    if (!Array.isArray(rf["rules"])) {
      issues.push({ field: "resultFilter.rules", code: "invalid_type", message: "مصفوفة متوقعة" });
    } else {
      issues.push(...validateFilterRules(rf["rules"]));
    }
  }

  // lastChangelogShown — سلسلة أو null
  if (c["lastChangelogShown"] !== null && typeof c["lastChangelogShown"] !== "string") {
    issues.push({ field: "lastChangelogShown", code: "invalid_type", message: "سلسلة أو null متوقعة" });
  }

  return { ok: issues.length === 0, issues };
}

/** فحص قواعد الفلترة — فحص بنيوي (فحص قابلية ترجمة الـregex في T008/T009 وفق مواصفة §2). */
function validateFilterRules(rules: readonly unknown[]): SettingsIssue[] {
  const issues: SettingsIssue[] = [];
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];
    if (!isPlainObject(rule)) {
      issues.push({ field: `resultFilter.rules[${i}]`, code: "invalid_type", message: "كائن متوقع" });
      continue;
    }
    const r = rule;
    if (typeof r["id"] !== "string" || r["id"].length === 0) {
      issues.push({ field: `resultFilter.rules[${i}].id`, code: "invalid_type", message: "سلسلة غير فارغة متوقعة" });
    }
    if (typeof r["pattern"] !== "string") {
      issues.push({ field: `resultFilter.rules[${i}].pattern`, code: "invalid_type", message: "سلسلة متوقعة" });
    }
    if (r["type"] !== "block" && r["type"] !== "allow") {
      issues.push({ field: `resultFilter.rules[${i}].type`, code: "invalid_type", message: "block/allow متوقع" });
    }
    if (typeof r["matchCase"] !== "boolean") {
      issues.push({ field: `resultFilter.rules[${i}].matchCase`, code: "invalid_type", message: "منطقي متوقع" });
    }
    if (typeof r["enabled"] !== "boolean") {
      issues.push({ field: `resultFilter.rules[${i}].enabled`, code: "invalid_type", message: "منطقي متوقع" });
    }
    if (r["scope"] !== "all" && !Array.isArray(r["scope"])) {
      issues.push({ field: `resultFilter.rules[${i}].scope`, code: "invalid_type", message: '"all" أو مصفوفة متوقعة' });
    }
  }
  return issues;
}

/**
 * الدمج المتحفظ — قلب نظام التخزين (مواصفة §3).
 * كل مفتاح مفقود يأخذ الافتراضي؛ الموجود يُتحقق منه؛ الفاسد يأخذ الافتراضي وحده
 * مع تسجيل issue — **لا حذف لأي بيانات موجودة أبدًا**.
 * القيم المخفية تحت default-masking توثق themselves عبر issues.
 */
export interface MergeResult {
  readonly settings: UserSettings;
  readonly issues: readonly SettingsIssue[];
  /** true إذا وُجد مفتاح مفقود أو فاسد استُبدل بقيمة افتراضية (للإشعار الموثق §5). */
  readonly usedDefaultsFor: readonly string[];
}

export function mergeWithDefaults(stored: unknown): MergeResult {
  if (!isPlainObject(stored)) {
    // لا شيء مخزن بعد (أول تشغيل) أو ليس كائنًا — defaults كاملة بلا إشعار فقدان
    return { settings: clone(DEFAULTS), issues: [], usedDefaultsFor: [] };
  }
  const s: Record<string, unknown> = stored;
  const issues: SettingsIssue[] = [];
  const usedDefaultsFor: string[] = [];
  const merged: Record<string, unknown> = { schemaVersion: CURRENT_SCHEMA_VERSION };

  // language / theme — من التعداد أو الافتراضي
  merged["language"] = pickEnum(s, "language", ["ar", "en"], "ar", issues, usedDefaultsFor);
  merged["theme"] = pickEnum(s, "theme", ["system", "light", "dark"], "system", issues, usedDefaultsFor);

  // المنطقية العلوية
  for (const key of ["enabled", "antiAds", "isDebug", "openInNewTab"] as const) {
    merged[key] = pickBoolean(s, key, issues, usedDefaultsFor);
  }

  // selectedSite — D-07: صالحة تمامًا تُقبل؛ وإلا الافتراضي + issue
  const selIds = asEngineIds(s["selectedSite"]);
  if (selIds !== null && new Set(selIds).size === 3) {
    merged["selectedSite"] = selIds;
  } else {
    if ("selectedSite" in s) {
      const dup = selIds !== null && new Set(selIds).size !== 3;
      issues.push({
        field: "selectedSite",
        code: dup ? "selected_site_dup" : "selected_site_count",
        message: dup
          ? "معرف مكرر في المفضلات — أُخذ الافتراضي مع إشعار (لا تفريغ)"
          : selectedSiteCountMessage(s["selectedSite"]),
      });
    }
    usedDefaultsFor.push("selectedSite");
    merged["selectedSite"] = [...DEFAULTS.selectedSite];
  }

  // highlight
  merged["highlight"] = mergeHighlight(s["highlight"], issues, usedDefaultsFor);

  // redirectCleaner
  merged["redirectCleaner"] = mergeRedirectCleaner(s["redirectCleaner"], issues, usedDefaultsFor);

  // resultFilter
  merged["resultFilter"] = mergeResultFilter(s["resultFilter"], issues, usedDefaultsFor);

  // lastChangelogShown — سلسلة أو null فقط
  const lcs = s["lastChangelogShown"];
  if (lcs === null || typeof lcs === "string") {
    merged["lastChangelogShown"] = lcs;
  } else {
    if ("lastChangelogShown" in s) {
      issues.push({ field: "lastChangelogShown", code: "invalid_type", message: "سلسلة أو null متوقعة — أُخذ الافتراضي null" });
    }
    usedDefaultsFor.push("lastChangelogShown");
    merged["lastChangelogShown"] = null;
  }

  return { settings: merged as unknown as UserSettings, issues, usedDefaultsFor };
}

// ── أدوات الدمج الفرعية ──

function pickEnum(
  s: Record<string, unknown>, key: string, allowed: readonly string[], fallback: string,
  issues: SettingsIssue[], usedDefaultsFor: string[]
): string {
  const v = s[key];
  if (typeof v === "string" && allowed.includes(v)) return v;
  if (key in s) {
    issues.push({ field: key, code: key === "theme" ? "theme_invalid" : "invalid_type", message: `قيمة خارج التعداد — أُخذ الافتراضي "${fallback}"` });
  }
  usedDefaultsFor.push(key);
  return fallback;
}

function pickBoolean(
  s: Record<string, unknown>, key: string,
  issues: SettingsIssue[], usedDefaultsFor: string[]
): boolean {
  const v = s[key];
  if (typeof v === "boolean") return v;
  if (key in s) {
    issues.push({ field: key, code: "invalid_type", message: "منطقي متوقع — أُخذ الافتراضي" });
  }
  usedDefaultsFor.push(key);
  const fallback = (DEFAULTS as unknown as Record<string, boolean>)[key];
  return typeof fallback === "boolean" ? fallback : false;
}

function mergeHighlight(
  v: unknown, issues: SettingsIssue[], usedDefaultsFor: string[]
): { enabled: boolean; colors: { primary: string; secondary: string } } {
  const d = DEFAULTS.highlight;
  if (!isPlainObject(v)) {
    if (v !== undefined) usedDefaultsFor.push("highlight");
    return { enabled: d.enabled, colors: { ...d.colors } };
  }
  const h = v;
  const fallbackFlag = (): boolean => {
    flag(issues, usedDefaultsFor, "highlight.enabled");
    return d.enabled;
  };
  const enabled = typeof h["enabled"] === "boolean" ? h["enabled"] : fallbackFlag();
  const colors = isPlainObject(h["colors"]) ? h["colors"] : (flag(issues, usedDefaultsFor, "highlight.colors"), d.colors);
  const primary = typeof colors["primary"] === "string" && HEX_COLOR_RE.test(colors["primary"])
    ? colors["primary"] : (flag(issues, usedDefaultsFor, "highlight.colors.primary"), d.colors.primary);
  const secondary = typeof colors["secondary"] === "string" && HEX_COLOR_RE.test(colors["secondary"])
    ? colors["secondary"] : (flag(issues, usedDefaultsFor, "highlight.colors.secondary"), d.colors.secondary);
  return { enabled, colors: { primary, secondary } };
}

function mergeRedirectCleaner(
  v: unknown, issues: SettingsIssue[], usedDefaultsFor: string[]
): { enabled: boolean; hoverOnlyForGoogle: true } {
  const d = DEFAULTS.redirectCleaner;
  if (!isPlainObject(v)) {
    if (v !== undefined) usedDefaultsFor.push("redirectCleaner");
    return { enabled: d.enabled, hoverOnlyForGoogle: true };
  }
  const rc = v;
  const enabled = typeof rc["enabled"] === "boolean"
    ? rc["enabled"]
    : (flag(issues, usedDefaultsFor, "redirectCleaner.enabled"), d.enabled);
  // hoverOnlyForGoogle ثابت تصميمي (قرار الأداء المحفوظ) — لا يُقرأ من المخزن أبدًا
  if (rc["hoverOnlyForGoogle"] !== true) {
    flag(issues, usedDefaultsFor, "redirectCleaner.hoverOnlyForGoogle");
  }
  return { enabled, hoverOnlyForGoogle: true };
}

function mergeResultFilter(
  v: unknown, issues: SettingsIssue[], usedDefaultsFor: string[]
): { enabled: boolean; rules: unknown[] } {
  const d = DEFAULTS.resultFilter;
  if (!isPlainObject(v)) {
    if (v !== undefined) usedDefaultsFor.push("resultFilter");
    return { enabled: d.enabled, rules: [] };
  }
  const rf = v;
  const enabled = typeof rf["enabled"] === "boolean"
    ? rf["enabled"]
    : (flag(issues, usedDefaultsFor, "resultFilter.enabled"), d.enabled);
  if (!Array.isArray(rf["rules"])) {
    if ("rules" in rf) {
      issues.push({ field: "resultFilter.rules", code: "invalid_type", message: "مصفوفة متوقعة — أُخذ الافتراضي []" });
      usedDefaultsFor.push("resultFilter.rules");
    }
    return { enabled, rules: [] };
  }
  // القواعد السليمة فقط تُنقل؛ الفاسدة تُسقط مع تسجيل (لا حذف صامت)
  const rules: unknown[] = [];
  for (let i = 0; i < rf["rules"].length; i++) {
    const rule = rf["rules"][i];
    if (isPlainObject(rule) && ruleValidShape(rule)) {
      rules.push(rule);
    } else {
      issues.push({ field: `resultFilter.rules[${i}]`, code: "invalid_type", message: "قاعدة فاسدة — أُسقطت مع تسجيل" });
    }
  }
  return { enabled, rules };
}

/** شكل القاعدة البنيوي (فحص سطحي — العميق في T008). */
function ruleValidShape(r: Record<string, unknown>): boolean {
  return (
    typeof r["id"] === "string" && r["id"].length > 0 &&
    typeof r["pattern"] === "string" &&
    (r["type"] === "block" || r["type"] === "allow") &&
    typeof r["matchCase"] === "boolean" &&
    typeof r["enabled"] === "boolean" &&
    (r["scope"] === "all" || Array.isArray(r["scope"]))
  );
}

/** تسجيل استبدال افتراضي لحقل فرعي. */
function flag(issues: SettingsIssue[], usedDefaultsFor: string[], field: string): void {
  usedDefaultsFor.push(field);
  issues.push({ field, code: "invalid_type", message: "قيمة فاسدة — أُخذت القيمة الافتراضية (لا حذف)" });
}
