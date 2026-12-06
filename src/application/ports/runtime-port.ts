/**
 * منفذ runtime — السطح الوحيد لمراسلة المتصفح (يملكه التطبيق — G3).
 * المرجع: p03-module-contracts §1.14 + p03-messaging-spec §1-§2 + messaging-security §3.A.
 *
 * التنفيذ في infrastructure (BrowserRuntimeAdapter) — يُحقن من Composition Root (T006).
 * هوية المرسل تأتي حصرًا من بنية المتصفح — لا يوثق أي معرف يرسله المحتوى نفسه (security §3.A).
 */

/** سياق المرسل كما استنتجه المتصفح — null عند تعذر الاستنتاج → المستقبِل يرفض (رفض المجهول). */
export interface RuntimeSenderInfo {
  /** مستنتَج من بنية runtime (tab/صفحة الإضافة) — لا من محتوى الرسالة. */
  readonly context: "background" | "content-script" | "popup" | "options" | null;
  /** معرف التبويب للرسائل الواردة من content scripts — لربط rate limit بالتبويب (M-02). */
  readonly tabId: number | null;
  /** رابط صفحة المرسل إن وفره المتصفح — للتشخيص فقط. */
  readonly url: string | null;
}

/** معالج رسالة واردة — يعيد وعد الاستجابة (نموذج الاستجابة الواحدة لruntime). */
export type MessageListener = (msg: unknown, sender: RuntimeSenderInfo) => Promise<unknown>;

/**
 * منفذ المراسلة — يغلف runtime.sendMessage وruntime.onMessage.
 * رفض sendMessage عند غياب المستقبِل يظهر كخطأ اتصال — المُرسل يلفه في E_INTERNAL.
 */
export interface RuntimePort {
  /** إرسال رسالة خام (المغلف بناه المُرسل) — وعد الاستجابة الواحدة. */
  sendMessage(msg: unknown): Promise<unknown>;
  /** الاشتراك في الرسائل الواردة — يعيد دالة إلغاء الاشتراك. */
  onMessage(listener: MessageListener): () => void;
}
