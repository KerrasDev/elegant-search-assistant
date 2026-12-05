/**
 * عقد تعريف المحرك — EngineDef.
 * المرجع الحاكم: docs/design/p03/p03-engine-def-spec.md (§2 البنية، §3 جدول التحقق).
 *
 * قواعد ملزمة (مواصفة §1 و§5):
 * - بيانات صرفة JSON-serializable: لا دوال، لا CSS واجهة، لا مراجع DOM/متصفح.
 * - ملف المحرك لا يستورد شيئًا ويستهلك عبر Registry حصرًا (G1 — الطبقة نقية).
 * - الحقول الاختيارية = ميزة غير مدعومة لهذا المحرك فقط (غيابها يعطل الميزة له).
 * - التحقق عند التسجيل (fail-fast) — انظر guards.ts.
 */

/** رمز تمييز النوع الاسمي — يمنع خلط string عادي بمعرف محرك. */
declare const engineIdBrand: unique symbol;

/**
 * معرف محرك فريد ثابت — من فهرس listSite الأصلي (L1173).
 * نمط الصلاحية: `^[a-z][a-z0-9-]{1,20}$` (مواصفة §3).
 * لا يُنشأ إلا عبر toEngineId (guards.ts) لضمان النمط وقت التشغيل.
 */
export type EngineId = string & { readonly [engineIdBrand]: "EngineId" };

/** حالة دعم المحرك (حقل إداري — مواصفة §2 "support"). */
export type SupportStatus = "active" | "degraded" | "deprecated";

/** نوع قاعدة فك التوجيه — local: فك محلي | xhr: طلب وجهة عبر الخلفية (مواصفة §2.1). */
export type RedirectRuleKind = "local" | "xhr";

/** طريقة استخراج الوجهة — من مسارات الأصل الموثقة (مواصفة §2.1). */
export type RedirectExtract =
  | "base64Param" // معامل u= المشفر (Bing)
  | "datasetAttr" // سمة dataset (Sogou, 360)
  | "decodeUriLoop" // حلقة decodeURI (Yahoo, Toutiao)
  | "responseRegex"; // regex على نص الاستجابة (للنوع xhr)

/** قاعدة فك توجيه واحدة — من processRedirectTasks الأصلي (P01 §11). */
export interface RedirectRule {
  readonly kind: RedirectRuleKind;
  /** نمط regex مطابقة الرابط — مثل "bing\\.com/ck/a". */
  readonly urlPattern: string;
  readonly extract: RedirectExtract;
  /** معامل الوجهة في الرابط (u، url...). */
  readonly paramName: string;
  /** regex استخراج الوجهة من نص الاستجابة — للنوع xhr فقط، وإلا null. */
  readonly responsePattern: string | null;
  /** فك عند التحويم فقط — سلوك Google الموثق (debounce 50ms). */
  readonly hoverOnly: boolean;
}

/** حذف عميق بمطابقة نص/فحص — من siteAdblockHandlers (P06-T002). */
export interface DeepCleanRule {
  /** آلية المعالج: وسم + إزالة (مطابقة نص/فحص) أو نقر زر إغلاق. */
  readonly kind: "markAndRemove" | "closeClick";
  /** المحدد الذي يُطبق على العقد المرشحة (markAndRemove) أو زر الإغلاق (closeClick). */
  readonly selector: string;
  /** محدد عنصر الكشف داخل العقدة (markAndRemove) — وإلا غائب. */
  readonly detectSelector?: string | null;
  /** محدد كشف بديل (So360: res-recommend-tag) — وإلا غائب. */
  readonly fallbackDetectSelector?: string | null;
  /** نمط regex على نص عنصر الكشف (Yandex: Реклама/ad؛ So360: 广告) — وإلا غائب. */
  readonly textPattern?: string | null;
  /** فحص computStyle(:before) (Bing: display=inline-block) — وإلا غائب. */
  readonly detectStyleCheck?: string | null;
}

/** قاعدة كوكيز تفضيلات محرك — من setPreferences (L2287) — موقوفة على ADR-09. */
export interface CookieRule {
  readonly name: string;
  readonly value: string;
  readonly domain: string;
  readonly path: string;
  readonly reloadAfter: boolean;
}

/** ميزة تمييز النتائج — من hlstyle الأصلي (L1613). */
export interface HighlightFeature {
  /** محددات العناصر التي تُطبق عليها ألوان التمييز — غير فارغة عند وجود الميزة. */
  readonly keywordSelectors: readonly string[];
  /** خريطة وسم HTML → صنف CSS للتمييز. */
  readonly classMap: Readonly<Record<string, string>>;
}

/** ميزة حجب الإعلانات — من antiAdsFn (L1192-1544) — P06-T002. */
export interface AdFilterFeature {
  /** قواعد CSS بياناتٍ (سلاسل selectors كما في المصدر) — تُحقن كقاعدة منفصلة واحدة. */
  readonly cssRules: readonly string[];
  /** isRemoveNodes === true → حذف فيزيائي مجمع للعقد المطابقة بعد الحقن (L1137). */
  readonly removeNodes: boolean;
  /** المعالج المتقدم (siteAdblockHandlers) — أو null عند غيابه. */
  readonly deepClean?: DeepCleanRule | null;
}

/**
 * عقد تعريف المحرك الكامل — مواصفة §2.
 * الحقول الإلزامية/الاختيارية وفق جدول §3 حرفيًا؛ لا حقول مبتدعة بلا أصل.
 */
export interface EngineDef {
  // ── الهوية (إلزامية) ──
  /** معرف فريد ثابت — يطابق نمط EngineId وفريد في Registry. */
  readonly id: EngineId;
  /** اسم العرض — غير فارغ، ≤ 40 حرفًا. */
  readonly name: string;
  /** ترتيب العرض في القوائم — عدد صحيح 1-99 (من ترتيب listSite). */
  readonly order: number;

  // ── الاكتشاف (إلزامية) ──
  /** نطاقات canonical — كل عنصر hostname صالح، عنصر واحد على الأقل. */
  readonly domains: readonly string[];
  /** أنماط WebExtensions match — من @match + engineMap. */
  readonly matchPatterns: readonly string[];
  readonly detection: {
    /** نمط regex اكتشاف المضيف — من engineMap (مثل "priv\\.au$"). */
    readonly hostRegex: string;
    /** نمط مسار صفحة النتائج — من searchProperties. */
    readonly resultPathPattern: string;
  };

  // ── البحث والتبديل (إلزامية) ──
  readonly search: {
    /** قالب بحث الويب — يجب أن يحتوي موضع {query}. */
    readonly webUrlTemplate: string;
    /**
     * قالب بحث الصور — يحتوي {query}، أو null إذا المحرك بلا بحث صور
     * (مواصفة §3: مسموح null — جدول توافق P01 §8).
     */
    readonly imageUrlTemplate: string | null;
    /** معامل الاستعلام في القالبين (q، search_text...). */
    readonly queryParam: string;
    /** معاملات نوع الصور — أزواج مفتاح/قيمة. */
    readonly imageTypeParam?: Readonly<Record<string, string>>;
  };

  // ── استخراج الإدخال (إلزامية) ──
  readonly input: {
    /** محدد حقل البحث — يُختبر عند أول استخدام لا عند التسجيل (مواصفة §3). */
    readonly selector: string;
    /** معامل الاستعلام في URL — للأولوية الثانية. */
    readonly urlParam: string;
  };

  // ── معالجة النتائج (اختيارية — غيابها = لا معالجة نتائج لهذا المحرك؛ مواصفة §3:
  //    كل حقل اختياري مستقل — السجل الأولي T007 يملأ listSelector الحرفي من المصدر،
  //    وبقية المحددات (item/link/title/snippet) تُستخرج في P06) ──
  readonly results?: {
    readonly listSelector: string;
    readonly itemSelector?: string;
    readonly linkSelector?: string;
    readonly titleSelector?: string;
    readonly snippetSelector?: string;
  };

  // ── الميزات (اختيارية حسب المحرك — مواصفة §6 مصفوفة التغطية) ──
  readonly features?: {
    readonly highlight?: HighlightFeature | null;
    readonly adFilter?: AdFilterFeature | null;
    readonly redirect?: readonly RedirectRule[] | null;
    /** لا يُفعّل إلا إذا حُسم ADR-09 بالخيار (ب) — حتىئذٍ تبقى القيم في التعريف ولا تُقبل من الرسائل. */
    readonly cookies?: readonly CookieRule[] | null;
  };

  // ── الحالة (إدارية) ──
  readonly support: {
    readonly status: SupportStatus;
    /** ملاحظات — مثال: قيد SearXNG بالمثيل الافتراضي au.priv.au وفق الأصل. */
    readonly notes?: string;
  };
}
