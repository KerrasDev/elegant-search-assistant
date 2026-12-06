/**
 * خدمة الإعدادات — SettingsService (application — G3).
 * المراجع الحاكمة: p03-storage-spec (§2 المخطط، §3 الدمج المتحفظ، §5 الحالات المعطوبة)
 * + عقد §1.12 (Settings Manager — الكاتب الوحيد لمفتاح settings) + D-07 (الثلاثية)
 * + K02 (theme) + P04U-T007 (D-11 غير محسوم — البنية كما هي).
 *
 * فصل الإدارة عن الواجهة (تلقينة P05 §T008): هذه الخدمة هي نقطة الإدارة الوحيدة —
 * واجهة Options (مرحلة لاحقة) تستوردها مباشرة داخل صفحة الإضافة بلا رسائل (عقد
 * الرسائل مغلق بستة أنواع لا يشمل الإعدادات — القراءة/الكتابة عبر StoragePort حصرًا).
 *
 * طبقات التحقق عند أي كتابة:
 *  1. mergeWithDefaults (domain) — الدمج المتحفظ + التحقق البنيوي الكامل.
 *  2. عضوية Registry — معرفات selectedSite مسجلة فعليًا (تكملة موثقة لT003/T007).
 *  3. الكتابة عبر StoragePort.saveSettings — رفض الكتابة الفاسدة قبل وصولها للتخزين.
 * لا استثناءات للرفض المتوقع: نتائج موحدة (SettingsUpdateResult) بلا تنفيذ جزئي.
 */

import { validateSettings, CURRENT_SCHEMA_VERSION } from "../../domain/defaults.ts";
import type { MergeResult, SettingsIssue } from "../../domain/defaults.ts";
import { isRegisteredEngine } from "../../domain/engine-registry.ts";
import type { ThemeMode, UserSettings } from "../../domain/settings.ts";
import { toEngineId } from "../../domain/guards.ts";
import type { EngineId } from "../../domain/engine.ts";
import type { StoragePort } from "../ports/storage-port.ts";

/** نتيجة عملية كتابة موحدة — ok:false يعني لم يُلمس التخزين إطلاقًا. */
export interface SettingsUpdateResult {
  readonly ok: boolean;
  readonly settings?: UserSettings;
  readonly issues?: readonly SettingsIssue[];
}

export interface SettingsServiceDeps {
  /** منفذ التخزين — الكاتب الوحيد للمفتاح عبره (عقد §1.12 — علاج A-05). */
  readonly storage: StoragePort;
}

export class SettingsService {
  constructor(private readonly deps: SettingsServiceDeps) {}

  /**
   * التحميل — دمج متحفظ + ترحيل شفاف (المنفذ يهيئ عند أول استدعاء).
   * إصلاح B-D3 (اكتشاف E2E — P06-G-T005): بلا تخزين وعد للأبد — المنفذ
   * getSettings يتجدد عبر قناة onChanged فتتبع القراءات الإعدادات الحية،
   * وكل دورة K1 تعمل بقيم الحظظة لا لقطة أول قراءة.
   */
  async load(): Promise<MergeResult> {
    return this.deps.storage.getSettings();
  }

  /** الإعدادات الحالية — تضمن التهيئة أولًا. */
  async get(): Promise<UserSettings> {
    const result = await this.load();
    return result.settings;
  }

  /** اشتراك تغييرات خارجية (تبويب آخر/نسخة أخرى) — يبلغ المشترك مباشرة. */
  watch(cb: (settings: UserSettings) => void): () => void {
    return this.deps.storage.onSettingsChanged((settings) => {
      cb(settings);
    });
  }

  /**
   * تحديث جزئي — دمج عميق لمستوى واحد (الأقسام: highlight/redirectCleaner/resultFilter)
   * مع تثبيت schemaVersion على الحالي. الرفض الموحد بلا تنفيذ جزئي.
   */
  async update(patch: unknown): Promise<SettingsUpdateResult> {
    if (typeof patch !== "object" || patch === null || Array.isArray(patch)) {
      return { ok: false, issues: [{ field: "(patch)", code: "invalid_type", message: "التحديث يجب أن يكون كائنًا جزئيًا" }] };
    }
    const current = await this.get();
    const p = patch as Record<string, unknown>;
    const c = current as unknown as Record<string, unknown>;
    const merged: Record<string, unknown> = { ...c };
    for (const key of Object.keys(p)) {
      const value = p[key];
      // قسم متداخل معروف — دمج مستوى واحد؛ وإلا استبدال مباشر (حقول علوية وقيم null)
      if (isMergeableSection(value) && isMergeableSection(c[key])) {
        merged[key] = { ...(c[key] as Record<string, unknown>), ...(value as Record<string, unknown>) };
      } else {
        merged[key] = value;
      }
    }
    merged["schemaVersion"] = CURRENT_SCHEMA_VERSION; // التثبيت — الترحيل عبر التحميل لا عبر الرقعة
    return this.validateAndSave(merged);
  }

  /** تغيير المظهر — K02: القيمة خارج التعداد ترفض هنا (الارتداد ل"system" للقراءة التالفة فقط). */
  async setTheme(mode: unknown): Promise<SettingsUpdateResult> {
    const current = await this.get();
    if (mode !== "system" && mode !== "light" && mode !== "dark") {
      return {
        ok: false,
        issues: [{ field: "theme", code: "theme_invalid", message: `theme خارج التعداد: ${String(mode)} — المسموح system/light/dark (K02)` }],
      };
    }
    return this.validateAndSave({ ...(current as unknown as Record<string, unknown>), theme: mode as ThemeMode });
  }

  /**
   * تعيين الثلاثية — D-07: ثلاثة بالضبط، بلا تكرار، كلها مسجلة في Registry
   * (تكملة التحقق البنيوي في defaults — وفق ملاحظة النطاق الموثقة فيه).
   */
  async setFavorites(ids: unknown): Promise<SettingsUpdateResult> {
    const current = await this.get();
    if (!Array.isArray(ids) || ids.length !== 3) {
      return {
        ok: false,
        issues: [{ field: "selectedSite", code: "selected_site_count", message: "الثلاثية الإلزامية: ثلاثة بالضبط (D-07)" }],
      };
    }
    const engineIds: EngineId[] = [];
    for (const id of ids) {
      const guard = toEngineId(id);
      if (!guard.ok || guard.value === null || !isRegisteredEngine(guard.value)) {
        return {
          ok: false,
          issues: [{ field: "selectedSite", code: "selected_site_id", message: `معرف غير مسجل في Registry: ${String(id)}` }],
        };
      }
      engineIds.push(guard.value);
    }
    const [a, b, c] = engineIds;
    if (new Set(engineIds).size !== 3) {
      return {
        ok: false,
        issues: [{ field: "selectedSite", code: "selected_site_dup", message: "تكرار معرف في الثلاثية — ثلاثة محركات مختلفة (D-07)" }],
      };
    }
    const candidate = { ...(current as unknown as Record<string, unknown>), selectedSite: [a, b, c] };
    return this.validateAndSave(candidate);
  }

  /** التحقق الكامل + عضوية Registry ثم الحفظ — مسار الكتابة الوحيد (خاص). */
  private async validateAndSave(candidate: unknown): Promise<SettingsUpdateResult> {
    const structural = validateSettings(candidate);
    const registryIssues = registryMembershipIssues(candidate);
    const issues = [...structural.issues, ...registryIssues];
    if (!structural.ok || issues.length > 0) {
      return { ok: false, issues };
    }
    const settings = candidate as UserSettings;
    await this.deps.storage.saveSettings(settings);
    return { ok: true, settings };
  }
}

/** فحص عضوية Registry لمعرفات selectedSite — القضايا بنفس رموز defaults (بلا تعداد جديد). */
function registryMembershipIssues(candidate: unknown): SettingsIssue[] {
  const selected = (candidate as Record<string, unknown> | null)?.["selectedSite"];
  if (!Array.isArray(selected)) return [];
  const issues: SettingsIssue[] = [];
  for (const id of selected) {
    if (!isRegisteredEngine(id)) {
      issues.push({ field: "selectedSite", code: "selected_site_id", message: `معرف غير مسجل في Registry: ${String(id)}` });
    }
  }
  return issues;
}

/** هل القيمة كائن دمج-مستوى-واحد صالح؟ */
function isMergeableSection(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
