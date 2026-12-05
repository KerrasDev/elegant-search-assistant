/**
 * محول المتصفح — BrowserAdapter (infrastructure).
 * المرجع: p03-module-contracts §1.1 (القاع المعماري) + p03-browser-compatibility #6/#8/#16
 * + P04U-T005 §4 (أوامر الاختصارات الثلاثة).
 *
 * - اكتشاف المتصفح بنيويًا: وجود runtime.getBrowserInfo دالة = Firefox (MDN:
 *   getBrowserInfo غير قياسي ولـFirefox حصرًا — استنتاج هندسي موثق 🧠، يُعاد فحصه P14).
 * - كائن السعة يُخزن مرة (عقد §1.1).
 * - طلب النطاقات: نفس نداء permissions.request في المتصفحين — الاختلاف الحقيقي هو
 *   مفتاح manifest المعلن فيه (capabilities.hostPermissionsManifestKey — compat #16).
 * - هذه الطبقة هي الوحيدة المسموح لها بنص browser./chrome. خارج مسمى §5/§7.
 */

import type {
  BrowserCapabilities,
  BrowserKind,
  BrowserPort,
  ShortcutCommandId,
  TabOptions,
} from "../../application/ports/browser-port.ts";

/** السطح الدنيا لواجهات المتصفح المستخدمة — بلا أي مرجع عالمي (قابلية الاختبار في Node).
 *  سطح المراسلة (sendMessage/onMessage) تحت runtime — كما توفره بيئة الإضافة فعليًا؛
 *  نقاط الربط تمر runtime نفسه إلى BrowserRuntimeAdapter (T005) بلا إعادة تغليف. */
export interface BrowserNamespaceLike {
  runtime: {
    getURL(path: string): string;
    openOptionsPage(): Promise<void>;
    sendMessage(message: unknown): Promise<unknown>;
    onMessage: {
      addListener(cb: (message: unknown, sender: RawRuntimeSenderLike) => unknown): void;
      removeListener(cb: (message: unknown, sender: RawRuntimeSenderLike) => unknown): void;
    };
    getBrowserInfo?: () => Promise<{ readonly name: string; readonly version: string }>;
  };
  /** التخزين الخام — يستهلكه BrowserStorageAdapter عبر Composition Root (T008). */
  storage: import("../storage/browser-storage-adapter.ts").BrowserStorageLike;
  /** مستمع onChanged الملفوف بدالة إلغاء — اختياري (المزامنة بين السياقات). */
  onStorageChanged?: import("../storage/browser-storage-adapter.ts").StorageChangeListener;
  tabs: {
    create(info: { url: string; active?: boolean }): Promise<unknown>;
    update(tabId: number | undefined, info: { url: string }): Promise<unknown>;
  };
  permissions: {
    request(perms: { origins: string[] }): Promise<boolean>;
  };
  action?: {
    openPopup?: () => Promise<void>;
  };
  commands: {
    onCommand: {
      addListener(cb: (command: string) => void): void;
      removeListener(cb: (command: string) => void): void;
    };
  };
}

/** شكل المرسل الخام المطلوب من مستمعي المراسلة — يطابق RawRuntimeSender بنيويًا. */
export interface RawRuntimeSenderLike {
  readonly tab?: { readonly id?: number } | undefined;
  readonly url?: string | undefined;
}

/** أسطر الأخطاء الموحدة — عقد BRA §1.1: E_TAB_* / E_PERM_*. */
export type BrowserFailureCode =
  | "E_TAB_OPEN"
  | "E_TAB_UPDATE"
  | "E_TAB_OPTIONS"
  | "E_TAB_POPUP"
  | "E_PERM_REQUEST";

/** خطأ محول موحد برمز من الأسطر المعتمدة. */
export class BrowserFailure extends Error {
  constructor(
    readonly code: BrowserFailureCode,
    message: string
  ) {
    super(message);
    this.name = "BrowserFailure";
  }
}

const COMMAND_IDS: readonly ShortcutCommandId[] = ["open-settings", "open-popup", "open-filters"];

export class BrowserAdapter implements BrowserPort {
  private readonly ns: BrowserNamespaceLike;
  /** كائن السعة — يُخزن مرة (عقد §1.1: بلا اكتشاف متكرر). */
  private cached: BrowserCapabilities | null = null;

  constructor(ns: BrowserNamespaceLike) {
    this.ns = ns;
  }

  getBrowserKind(): BrowserKind {
    return typeof this.ns.runtime.getBrowserInfo === "function" ? "firefox" : "chromium";
  }

  getCapabilities(): BrowserCapabilities {
    if (this.cached === null) {
      const kind = this.getBrowserKind();
      this.cached = {
        kind,
        hostPermissionsManifestKey: kind === "firefox" ? "optional_host_permissions" : "optional_permissions",
        supportsOpenPopup: typeof this.ns.action?.openPopup === "function",
      };
    }
    return this.cached;
  }

  resolveExtensionUrl(path: string): string {
    return this.ns.runtime.getURL(path);
  }

  async openInTab(url: string, opts?: TabOptions): Promise<void> {
    try {
      await this.ns.tabs.create({ url, active: opts?.active ?? true });
    } catch (err) {
      throw new BrowserFailure("E_TAB_OPEN", `فشل فتح التبويب (${url}): ${describe(err)}`);
    }
  }

  async navigateInTab(url: string, tabId?: number): Promise<void> {
    try {
      await this.ns.tabs.update(tabId, { url });
    } catch (err) {
      throw new BrowserFailure("E_TAB_UPDATE", `فشل تنقل التبويب (${url}): ${describe(err)}`);
    }
  }

  async requestHostPermissions(origins: readonly string[]): Promise<boolean> {
    try {
      return await this.ns.permissions.request({ origins: [...origins] });
    } catch (err) {
      throw new BrowserFailure("E_PERM_REQUEST", `فشل طلب النطاقات: ${describe(err)}`);
    }
  }

  async openOptionsPage(): Promise<void> {
    try {
      await this.ns.runtime.openOptionsPage();
    } catch (err) {
      throw new BrowserFailure("E_TAB_OPTIONS", `فشل فتح صفحة الإعدادات: ${describe(err)}`);
    }
  }

  async openPopup(): Promise<void> {
    const action = this.ns.action;
    const open = action?.openPopup;
    if (typeof open !== "function") {
      throw new BrowserFailure(
        "E_TAB_POPUP",
        "action.openPopup غير متاح في runtime الحالي — افحص capabilities.supportsOpenPopup (BCD: FF ≥109، Chrome ≥127)"
      );
    }
    try {
      await open.call(action);
    } catch (err) {
      // الوعد يرفض عند عدم فتح القائمة (MDN action.openPopup) — نلفه بسطر موحد
      throw new BrowserFailure("E_TAB_POPUP", `رفض فتح القائمة المنبثقة: ${describe(err)}`);
    }
  }

  onCommand(listener: (command: ShortcutCommandId) => void | Promise<void>): () => void {
    const wrapped = (command: string): void => {
      // الأوامر الثلاثة المعروفة فقط (P04U-T005 §4) — المجهول يتجاهل بلا استثناء
      if ((COMMAND_IDS as readonly string[]).includes(command)) {
        void listener(command as ShortcutCommandId);
      }
    };
    this.ns.commands.onCommand.addListener(wrapped);
    return () => this.ns.commands.onCommand.removeListener(wrapped);
  }
}

function describe(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * الوصول العالمي الوحيد لنطاق الإضافة — في infrastructure حصرًا (قاعدة §5/§7:
 * نص browser./chrome. ممنوع خارج هذه الطبقة حتى في src/browser).
 * يعيد null خارج بيئة الإضافة (اختبارات Node) — نقاط الربط تتحقق قبل التشغيل.
 * إصلاح B-D2 (اكتشاف E2E — P06-G-T005): كائن chrome الخام لا يحمل onStorageChanged
 * في المستوى الأعلى (عقد BrowserNamespaceLike) — يُثبت عليه تلفيف storage.onChanged
 * هنا فيصله كل المستهلكين بلا استثناء.
 */
export function getExtensionNamespace(): BrowserNamespaceLike | null {
  const g = globalThis as { browser?: BrowserNamespaceLike; chrome?: BrowserNamespaceLike };
  const raw = g.browser ?? g.chrome;
  if (raw === undefined || raw === null) return null;
  if (raw.onStorageChanged === undefined) {
    try {
      const wrapped = wrapStorageOnChanged(raw);
      if (wrapped !== undefined) {
        Object.defineProperty(raw, "onStorageChanged", { value: wrapped, configurable: true });
      }
    } catch {
      // بيئة شبه ناقصة — يبقى undefined والمستهلكون يتحققون قبل الاستعمال
    }
  }
  return raw;
}

/**
 * تلفيف chrome.storage.onChanged (كائن Event) إلى دالة اشتراك StorageChangeListener.
 * العيب B-D2 (المكتشف E2E — P06-G-T005): السلك السابق كان يمرر `ns.onStorageChanged`
 * — حقل مستوى أعلى غير موجود على كائن chrome الخام — فصمتت قناة الإعدادات الحية
 * (K1) في كل السياقات. هذا الملحق هو السلك الصحيح من `ns.storage.onChanged`.
 */
export function wrapStorageOnChanged(ns: BrowserNamespaceLike): import("../storage/browser-storage-adapter.ts").StorageChangeListener | undefined {
  const ev = (ns.storage as unknown as {
    onChanged?: {
      addListener(cb: (changes: Record<string, { newValue?: unknown; oldValue?: unknown }>, areaName: string) => void): void;
      removeListener(cb: (changes: Record<string, { newValue?: unknown; oldValue?: unknown }>, areaName: string) => void): void;
    };
  }).onChanged;
  if (ev === undefined) return undefined;
  return (cb) => {
    ev.addListener(cb);
    return () => ev.removeListener(cb);
  };
}
