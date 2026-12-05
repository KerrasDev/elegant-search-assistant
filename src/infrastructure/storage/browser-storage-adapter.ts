/**
 * تنفيذ منفذ التخزين — BrowserStorageAdapter (infrastructure).
 * المرجع: p03-module-contracts §1.13 + p03-storage-spec §4 (الترحيل) §5 (المعطوب) §7 (المفاتيح).
 *
 * الموضع الوحيد المسموح فيه browser./chrome. (قاعدة §5) — يغلّف storage.local/session
 * ويستدعي منطق الدومين الخالص (mergeWithDefaults/migrations) عبر المنفذ.
 */

import type { UserSettings } from "../../domain/settings.ts";
import { CURRENT_SCHEMA_VERSION, mergeWithDefaults } from "../../domain/defaults.ts";
import type { MergeResult } from "../../domain/defaults.ts";
import { STORAGE_KEYS } from "../../domain/storage.ts";
import type { StorageAreaName } from "../../domain/storage.ts";
import type { StoragePort, RawStoragePort, SettingsKeyWhiteListed, StorageError, MigrationResult } from "../../application/ports/storage-port.ts";

/** واجهة WebExtensions storage الدنيا — تمرر من Composition Root (قابلية الاختبار في Node). */
export interface BrowserStorageLike {
  local: BrowserStorageArea;
  session?: BrowserStorageArea;
}

/** منطقة تخزين واحدة — get/set/remove + onChanged عبر مساحة الأسماء. */
export interface BrowserStorageArea {
  get(keys: string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string[]): Promise<void>;
}

/**
 * مستمع onChanged — يمرر من Composition Root (browser.storage.onChanged).
 * يعيد دالة إلغاء الاشتراك (لف addListener/removeListener في جذر الربط).
 */
export type StorageChangeListener = (
  cb: (changes: Record<string, { newValue?: unknown; oldValue?: unknown }>, areaName: string) => void
) => () => void;

/** خيارات الإنشاء. */
export interface BrowserStorageAdapterOptions {
  /** مساحة أسماء browser.storage (أو chrome.storage) — من Composition Root. */
  storage: BrowserStorageLike;
  /** مستمع onChanged للمزامنة بين السياقات — من Composition Root. */
  onStorageChanged?: StorageChangeListener;
  /** سجل تشخيصي اختياري (G6 بالوعة التسجيل — يوصل في T008). */
  log?: (level: "info" | "warn" | "error", message: string) => void;
}

/** القائمة البيضاء للمفاتيح — عقد §1.13 الأمني. */
const WHITELIST: readonly SettingsKeyWhiteListed[] = [
  "settings",
  "settings.corruptBackup",
  "settings.preImportBackup",
  "diagnostics.log",
  "session.navInfo",
  "session.redirectCache",
];

/** منطقة المفتاح من بادئته (مواصفة §7 — session.* في session، والباقي في local). */
function areaOfKey(key: string): StorageAreaName {
  return key.startsWith("session.") ? "session" : "local";
}

/**
 * الترحيل — سلسلة خطوات مرتبة (مواصفة §4).
 * كل خطوة تحول من n إلى n+1 فقط، للأمام فقط، ولا تحذف مفتاحًا لم يُصرح بإهماله.
 * فشل خطوة = إيقاف السلسلة + الإبقاء على البيانات المقروءة (defaults للمفاتيح الفاشلة فقط).
 */
export const MIGRATIONS: Readonly<Record<number, (data: Record<string, unknown>) => void>> = {
  // 1 → 2 مثال مستقبلي: يضاف عند رفع CURRENT_SCHEMA_VERSION فقط.
};

/** تنفيذ سلسلة الترحيل — بلا فقدان بيانات أبدًا (القاعدة الذهبية). */
export function runMigrations(stored: Record<string, unknown>, fromVersion: number): MigrationResult {
  const applied: number[] = [];
  let version = fromVersion;
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (step === undefined) {
      // لا خطوة معرفة لهذا الإصدار — توقف آمن (لا حذف، الدمج المتحفظ يكمل الباقي)
      return { fromVersion, toVersion: version, applied, failedAt: null };
    }
    try {
      step(stored);
      applied.push(version);
      version++;
    } catch (err) {
      // إيقاف السلسلة + الإبقاء على البيانات — لا تفريغ كامل أبدًا (مواصفة §4)
      return { fromVersion, toVersion: version, applied, failedAt: version };
    }
  }
  return { fromVersion, toVersion: version, applied, failedAt: null };
}

/**
 * محول التخزين — ينفذ StoragePort وRawStoragePort.
 * ملاحظة: أعيد استخدام كائن واحد للمنفذين لتقليل الملفات (مسؤولية واحدة: تغليف storage).
 */
export class BrowserStorageAdapter implements StoragePort, RawStoragePort {
  private readonly opts: BrowserStorageAdapterOptions;
  /** وعد التهيئة المشترك — أول قراءة تنتظر التحميل (lazy، مواصفة §5). */
  private initPromise: Promise<MergeResult> | null = null;
  private settingsCache: UserSettings | null = null;
  private readonly settingsListeners = new Set<(s: UserSettings) => void>();

  constructor(options: BrowserStorageAdapterOptions) {
    this.opts = options;
    // بث onChanged للإعدادات (القناة الموثقة §7): إعادة دمج + إشعار المشتركين
    this.opts.onStorageChanged?.((changes, areaName) => {
      if (areaName !== "local" || !(STORAGE_KEYS.settings in changes)) return;
      const raw = (changes[STORAGE_KEYS.settings]?.newValue ?? undefined) as unknown;
      const merged = mergeWithDefaults(raw);
      this.settingsCache = merged.settings;
      for (const cb of this.settingsListeners) cb(merged.settings);
    });
  }

  // ── StoragePort ──

  async getSettings(): Promise<MergeResult> {
    // تهيئة lazy: أول قراءة تقرأ التخزين وتحمل الترحيل/الفحص (مواصفة §5).
    // إصلاح B-D3 (اكتشاف E2E — P06-G-T005): بعد أول تهيئة تُقرأ settingsCache
    // — المتجدد عبر قناة onChanged أعلاه — بدل إعادة اللقطة الأولى للأبد،
    // فتتبع دورات K1 الإعدادات الحية.
    this.initPromise ??= this.readAndMerge();
    const first = await this.initPromise;
    if (this.settingsCache !== null && this.settingsCache !== first.settings) {
      return { settings: this.settingsCache, issues: [], usedDefaultsFor: [] };
    }
    return first;
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    await this.writeWithRetry(STORAGE_KEYS.settings, settings);
    this.settingsCache = settings;
  }

  async backupSettings(reason: "pre-import" | "corrupt"): Promise<void> {
    const key = reason === "pre-import" ? STORAGE_KEYS.preImportBackup : STORAGE_KEYS.corruptBackup;
    const current = await this.area(STORAGE_KEYS.settings).get([STORAGE_KEYS.settings]);
    await this.area(key).set({ [key]: current[STORAGE_KEYS.settings] ?? null });
  }

  onSettingsChanged(cb: (settings: UserSettings) => void): () => void {
    this.settingsListeners.add(cb);
    if (this.settingsCache !== null) cb(this.settingsCache);
    return () => this.settingsListeners.delete(cb);
  }

  // ── RawStoragePort ──

  async get(area: StorageAreaName, key: string): Promise<unknown> {
    void area; // المنطقة تُستنتج من بادئة المفتاح (§7) — المعامل باقٍ لثبات الواجهة
    this.assertWhitelisted(key);
    const bag = await this.area(key).get([key]);
    return bag[key] ?? null;
  }

  async set(area: StorageAreaName, key: string, value: unknown): Promise<void> {
    void area; // كما أعلاه — المنطقة من بادئة المفتاح
    this.assertWhitelisted(key);
    await this.writeWithRetry(key, value);
  }

  async remove(area: SettingsKeyWhiteListed): Promise<void> {
    this.assertWhitelisted(area);
    await this.area(area).remove([area]);
  }

  onChanged(
    cb: (changes: Record<string, { newValue: unknown }>) => void,
    area?: StorageAreaName
  ): () => void {
    const dispose = this.opts.onStorageChanged?.((changes, areaName) => {
      if (area !== undefined && areaName !== area) return;
      cb(changes as Record<string, { newValue: unknown }>);
    }) ?? null;
    return () => dispose?.();
  }

  private area(key: string): BrowserStorageArea {
    const a = areaOfKey(key) === "local" ? this.opts.storage.local : this.opts.storage.session;
    if (!a) throw new Error("منطقة session غير متاحة في هذا السياق");
    return a;
  }

  // ── داخلية ──

  private assertWhitelisted(key: string): void {
    if (!(WHITELIST as readonly string[]).includes(key)) {
      const err: StorageError = { kind: "key-not-whitelisted", key };
      throw new Error(`مفتاح خارج القائمة البيضاء: ${err.key}`);
    }
  }

  private async readAndMerge(): Promise<MergeResult> {
    let raw: unknown;
    try {
      const bag = await this.opts.storage.local.get([STORAGE_KEYS.settings]);
      raw = bag[STORAGE_KEYS.settings] ?? null;
    } catch (err) {
      this.opts.log?.("error", `قراءة الإعدادات فشلت: ${String(err)}`);
      raw = null;
    }
    // JSON تالف (مواصفة §5): defaults كاملة + حفظ النسخة التالفة للفحص + إشعار واحد
    if (isCorruptJson(raw)) {
      await this.backupSettings("corrupt").catch(() => undefined);
      this.opts.log?.("warn", "JSON تالف في settings — أُخذت الافتراضيات وحُفظت النسخة التالفة في settings.corruptBackup");
      const r = mergeWithDefaults(null);
      this.settingsCache = r.settings;
      return r;
    }
    // الترحيل قبل الدمج (مواصفة §4: عند كل قراءة أولى إذا stored.schemaVersion < CURRENT)
    if (isPlainObject(raw) && typeof raw["schemaVersion"] === "number" && raw["schemaVersion"] < CURRENT_SCHEMA_VERSION) {
      const result = runMigrations(raw, raw["schemaVersion"]);
      if (result.failedAt !== null) {
        this.opts.log?.("warn", `ترحيل متوقف عند الخطوة ${result.failedAt} — البيانات محفوظة، الدمج المتحفظ يكمل المفاتيح الفاشلة`);
      }
    }
    const merged = mergeWithDefaults(raw);
    this.settingsCache = merged.settings;
    return merged;
  }

  private async writeWithRetry(key: string, value: unknown): Promise<void> {
    try {
      await this.area(key).set({ [key]: value });
    } catch (first) {
      // كتابة فاشلة (quota/قفل): إعادة محاولة واحدة بعد 500ms (مواصفة §5)
      this.opts.log?.("warn", `كتابة فاشلة لـ${key}: ${String(first)} — إعادة محاولة واحدة بعد 500ms`);
      await new Promise((r) => setTimeout(r, 500));
      try {
        await this.area(key).set({ [key]: value });
      } catch (second) {
        const err: StorageError = { kind: "write-failed", retryAfterMs: 500 };
        this.opts.log?.("error", `فشلت الكتابة النهائي لـ${key}: ${String(second)}`);
        throw new Error(`فشلت كتابة ${key} بعد إعادة المحاولة (${err.kind})`);
      }
    }
  }
}

/** كشف JSON تالف — قيمة مخزنة كسلسلة غير قابلة للتحليل وليست كائنًا. */
function isCorruptJson(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  try {
    JSON.parse(raw);
    return false;
  } catch {
    return true;
  }
}

/** هل القيمة كائن صرف؟ */
function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
