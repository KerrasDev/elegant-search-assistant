/**
 * منفذ المتصفح — BrowserPort (application).
 * المرجع: p03-module-contracts §1.1 (Browser Adapter — L4: القاع المعماري)
 * + p03-browser-compatibility #6/#8/#16 (توحيد فروق المتصفحين) + ADR-03.
 *
 * هو وحده يلمس واجهات المتصفح عالية المستوى (tabs/permissions/action/commands) —
 * التنفيذ في infrastructure (BrowserAdapter)؛ الأكواد الموحدة E_TAB_* / E_PERM_* من العقد.
 */

/** نوع المتصفح — يُستنتج بنيويًا (runtime.getBrowserInfo = Firefox حصرًا، MDN). */
export type BrowserKind = "firefox" | "chromium";

/** كائن السعة — يُخزن مرة واحدة بلا اكتشاف متكرر (عقد §1.1: الأداء). */
export interface BrowserCapabilities {
  readonly kind: BrowserKind;
  /**
   * مفتاح manifest الذي تُعلن فيه نطاقات host الاختيارية (compat #16 — تباعد حقيقي):
   * Firefox ← "optional_host_permissions" (منذ 109)؛ Chromium ← داخل "optional_permissions".
   */
  readonly hostPermissionsManifestKey: "optional_host_permissions" | "optional_permissions";
  /** هل action.openPopup متاح في runtime الحالي؟ (BCD 2026-11-29: FF ≥109، Chrome ≥127) */
  readonly supportsOpenPopup: boolean;
}

/** خيارات فتح تبويب — الحد المشترك الأدنى فقط (compat §3: تفاصيل tabs تُحسم في P07). */
export interface TabOptions {
  readonly active?: boolean;
}

/** معرفات أوامر الاختصارات الثلاثة — التسميات الموحدة من P04U-T005 §4. */
export type ShortcutCommandId = "open-settings" | "open-popup" | "open-filters";

/**
 * منفذ المتصفح — الأوامر الموحدة للقاع المعماري.
 * الرفض الموحد: BrowserFailure برمز E_TAB_* / E_PERM_* (عقد §1.1 — معالجة الأخطاء).
 */
export interface BrowserPort {
  getBrowserKind(): BrowserKind;
  getCapabilities(): BrowserCapabilities;
  /** مسار ملف داخل حزمة الإضافة → رابط كامل (runtime.getURL). */
  resolveExtensionUrl(path: string): string;
  /** فتح تبويب جديد — tabs.create بلا صلاحية tabs (compat #8). */
  openInTab(url: string, opts?: TabOptions): Promise<void>;
  /** تنقل تبويب قائم — tabs.update؛ بلا tabId = التبويب الحالي. */
  navigateInTab(url: string, tabId?: number): Promise<void>;
  /**
   * طلب نطاقات host وقت التشغيل (يحتاج إيماءة مستخدم — M-06 من Popup/Options).
   * رفض المستخدم (false) ليس خطأ — يعاد كما هو؛ خطأ النداء → E_PERM_REQUEST.
   * النطاقات يجب أن تكون معلنة في مفتاح capabilities.hostPermissionsManifestKey.
   */
  requestHostPermissions(origins: readonly string[]): Promise<boolean>;
  /** فتح صفحة الإعدادات — يتطلب options_ui في manifest (تضاف مع مرحلة الواجهة). */
  openOptionsPage(): Promise<void>;
  /**
   * فتح القائمة المنبثقة برمجيًا — مثبت من BCD (اطلاع 2026-11-29):
   * FF ≥109 (إيماءة مستخدم إلزامية قبل 149 — onCommand يوفرها)، Chrome ≥127.
   * الوعد يرفض E_TAB_POPUP عند غياب الدعم أو رفض الفتح — الميزة مؤجلة عن التنفيذ
   * الفعلي لحين تجربة يدوية (P14) وفق تلقينة P05 §7.
   */
  openPopup(): Promise<void>;
  /** الاشتراك في أوامر الاختصارات — يعيد دالة إلغاء؛ مجهول الأوامر يتجاهل. */
  onCommand(listener: (command: ShortcutCommandId) => void | Promise<void>): () => void;
}
