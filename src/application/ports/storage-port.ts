/**
 * منفذ التخزين — SettingsStorePort (يملكه التطبيق — G3).
 * المرجع: p03-module-contracts §1.12/§1.13 + p03-storage-spec §4/§5/§7.
 *
 * المنفذ يعرّف ما يحتاجه التطبيق؛ التنفيذ في infrastructure (BrowserStorageAdapter).
 * الدومين نقي (G1) والدمج/التحقق منطق domain خالص يستهلكه التطبيق عبر هذا المنفذ.
 */

import type { UserSettings } from "../../domain/settings.ts";
import type { MergeResult } from "../../domain/defaults.ts";
import type { StorageAreaName } from "../../domain/storage.ts";

/**
 * عمليات التخزين التي يحتاجها التطبيق — مغلفة خلف منفذ واحد.
 * المفاتيح مقيدة بـStorageKey (قائمة بيضاء — عقد §1.13 الأمني).
 */
export interface StoragePort {
  /** قراءة الإعدادات مع الدمج المتحفظ + الترحيل — الاستدعاء الأول يهيئ (lazy، وعد مشترك). */
  getSettings(): Promise<MergeResult>;
  /** حفظ الإعدادات كاملة (الكاتب: Settings Manager فقط — علاج A-05). */
  saveSettings(settings: UserSettings): Promise<void>;
  /** نسخة احتياطية قبل الاستيراد أو للبيانات التالفة (settings.preImportBackup / corruptBackup). */
  backupSettings(reason: "pre-import" | "corrupt"): Promise<void>;
  /** الاشتراك في تغييرات الإعدادات (بث storage.onChanged — القناة الموثقة §7). */
  onSettingsChanged(cb: (settings: UserSettings) => void): () => void;
}

/**
 * التخزين الخام ذو المفاتيح المقيدة — يستخدمه التطبيق لغير الإعدادات
 * (diagnostics.log، session.navInfo...) دون كشف المتصفح.
 */
export interface RawStoragePort {
  /** قراءة قيمة من منطقة — المفتاح من القائمة البيضاء فقط. */
  get(area: StorageAreaName, key: string): Promise<unknown>;
  /** كتابة قيمة — يرفض المفاتيح خارج القائمة البيضاء (أمن §1.13). */
  set(area: StorageAreaName, key: string, value: unknown): Promise<void>;
  /** حذف قيمة — مقيد بالقائمة البيضاء. */
  remove(area: SettingsKeyWhiteListed): Promise<void>;
  /** الاشتراك في تغييرات منطقة (session) — bدون كشف المتصفح. */
  onChanged(cb: (changes: Record<string, { newValue: unknown }>) => void, area?: StorageAreaName): () => void;
}

/** المفاتيح المسموح تمريرها للمنفذ الخام — قائمة بيضاء (مواصفة §7). */
export type SettingsKeyWhiteListed = "settings" | "settings.corruptBackup" | "settings.preImportBackup" | "diagnostics.log" | "session.navInfo" | "session.redirectCache";

/** أخطاء التخزين الموحدة — لا كتم صامت (مواصفة §5). */
export type StorageError =
  | { kind: "write-failed"; retryAfterMs: number } // كتابة فاشلة (quota/قفل) — إعادة محاولة واحدة بعد 500ms
  | { kind: "key-not-whitelisted"; key: string }
  | { kind: "read-failed"; reason: string };

/** نتيجة الترحيل — تسجيل شفاف لكل خطوة (مواصفة §4). */
export interface MigrationResult {
  readonly fromVersion: number;
  readonly toVersion: number;
  /** الخطوات المنفذة بنجاح بالترتيب. */
  readonly applied: readonly number[];
  /** خطوة فاشلة إن حدثت — إيقاف السلسلة بلا فقدان بيانات (القاعدة الذهبية §4). */
  readonly failedAt: number | null;
}
