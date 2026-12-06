/**
 * سجل التشخيص الحلقي — DiagnosticsLog (application — G3).
 * المراجع الحاكمة: p03-module-contracts §1.18 (Logging) + p03-storage-spec §2/§7
 * (مفتاح diagnostics.log — آخر 200 سجل، منطقة local) + عقد §1.12 (RawStoragePort).
 *
 * - حلقي بحجم أقصى 200 — الأحدث يبقى، الأقدم يُحذف (لا نمو بلا حدود).
 * - كتابة فورية عبر RawStoragePort (المفتاح في القائمة البيضاء — أمن §1.13)؛
 *   فشل الكتابة لا يقطع التشغيل — يبقى في الذاكرة ويُبلَّغ بالوعة التسجيل.
 * - مستهلكوه: معالج M-01 (سياق الصفحة) وM-07 (diagnostics.get — Options لاحقًا)
 *   وComposition Root (بالوعة G6).
 */

import { STORAGE_KEYS } from "../../domain/storage.ts";
import type { LogEntry } from "../../domain/storage.ts";
import type { RawStoragePort } from "../ports/storage-port.ts";

/** الحد الأقصى للسجل الحلقي — مواصفة §2 حرفيًا. */
export const DIAGNOSTICS_LOG_MAX = 200;

export interface DiagnosticsLogDeps {
  /** التخزين الخام المقيد — مفتاح diagnostics.log في local حصرًا. */
  readonly storage: RawStoragePort;
  /** حجم أقصى قابل للحقن للاختبار — الافتراضي 200 (المواصفة). */
  readonly maxEntries?: number;
  /** بالوعة أخطاء الكتابة (G6) — بلاها يصبح فشل الاستمرار صامتًا. */
  readonly onError?: (message: string) => void;
}

export class DiagnosticsLog {
  private entries: LogEntry[] = [];
  private initPromise: Promise<void> | null = null;

  constructor(private readonly deps: DiagnosticsLogDeps) {}

  /** قراءة السجل القائم من التخزين عند أول استدعاء — وعد مشترك مرة واحدة. */
  init(): Promise<void> {
    this.initPromise ??= this.deps.storage
      .get("local", STORAGE_KEYS.diagnosticsLog)
      .then((raw) => {
        if (Array.isArray(raw)) {
          this.entries = raw.filter(isLogEntry).slice(-this.capacity());
        }
      })
      .catch(() => {
        // قراءة فاشلة = سجل فارغ جديد — لا إيقاف (السجل تشخيصي لا حياتي)
        this.deps.onError?.("فشل قراءة diagnostics.log — يبدأ فارغًا");
      });
    return this.initPromise;
  }

  /** إضافة سجل — الأحدث في النهاية، القطع من البداية، كتابة فورية. */
  async add(level: LogEntry["level"], message: string, detail: unknown = null): Promise<void> {
    await this.init();
    const entry: LogEntry = {
      timestamp: Date.now(),
      level,
      message,
      detail: isSerializable(detail) ? detail : String(detail),
    };
    this.entries = [...this.entries, entry].slice(-this.capacity());
    try {
      await this.deps.storage.set("local", STORAGE_KEYS.diagnosticsLog, this.entries);
    } catch (err) {
      this.deps.onError?.(`فشل استمرار diagnostics.log: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  /** السجلات منذ زمن (epoch ms) — بلا since يعاد الكل الحالي. */
  async getSince(since?: number): Promise<readonly LogEntry[]> {
    await this.init();
    const list = this.entries;
    if (typeof since !== "number" || !Number.isFinite(since)) return list;
    return list.filter((entry) => entry.timestamp > since);
  }

  /** عدد السجلات الحالي (للاختبارات والتشخيص). */
  size(): number {
    return this.entries.length;
  }

  private capacity(): number {
    return this.deps.maxEntries ?? DIAGNOSTICS_LOG_MAX;
  }
}

/** حارس شكل LogEntry عند القراءة — البيانات التالفة تُسقط لا تُرمي. */
function isLogEntry(v: unknown): v is LogEntry {
  if (typeof v !== "object" || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e["timestamp"] === "number" &&
    (e["level"] === "info" || e["level"] === "warn" || e["level"] === "error") &&
    typeof e["message"] === "string"
  );
}

/** هل القيمة قابلة للتسلسل JSON؟ (تفادي دورات — سياسة "لا دوال في الرسائل"). */
function isSerializable(v: unknown): boolean {
  try {
    JSON.stringify(v);
    return true;
  } catch {
    return false;
  }
}
