/**
 * سجل محركات البحث — Engine Registry (domain، L3).
 * المراجع الحاكمة: p03-engine-def-spec (§3 تحقق التسجيل، §5 عزل التعريفات، §6 المصفوفة)
 * + تلقينة P05 §T007 (المحركات الـ18 بالهوية الأصلية + جدول المقابلة + المحركات ذات
 * السلوك الخاص) + P01 §7/§11 (القدرات وآليات الفك من المصدر).
 *
 * القواعد الملزمة:
 * - بيانات المحرك منفصلة عن منطق معالجته: القيم في engine-data.ts (مولدة ميكانيكيًا
 *   من المصدر — لا تحرير يدوي)، والمنطق هنا حصرًا.
 * - الاستهلاك عبر واجهة موحدة: getEngine/detectEngine/listEngines — لا وحدة تقرأ
 *   بيانات المحرك مباشرة (مواصفة §5).
 * - التحقق عند التسجيل لا عند الاستخدام — fail-fast: بناء الوحدة نفسه يرمي عند أول
 *   تعريف غير صالح (مواصفة §4/Registrar).
 * - نطاق "السجل الأولي": قواعد الحجب العميق والقوائم الشرطية الكاملة ودمج معاملات
 *   الصور — استخراجها النهائي في P06 وفق تنبيه المواصفة §4؛ الحقيقة الموثقة عن
 *   قدرات كل محرك في capabilitiesFromSource (null في features لا يعني بالضرورة
 *   عدم دعم في الأصل — انظر الحقل).
 */

import type { EngineDef, EngineId, RedirectExtract, RedirectRuleKind, SupportStatus } from "./engine.ts";
import { toEngineId } from "./guards.ts";
import { RAW_ENGINE_DATA } from "./engine-data.ts";

// ── أنواع السجلات الخام (من المولد) ──

interface RawRedirectRule {
  readonly kind: string;
  readonly urlPattern: string;
  readonly extract: string;
  readonly paramName: string;
  readonly responsePattern: string | null;
  readonly hoverOnly: boolean;
  readonly note?: string;
}

interface RawEngineRecord {
  readonly id: string;
  readonly originalSiteTypeId: number;
  readonly originalButtonName: string;
  readonly originalHostName: string;
  readonly name: string;
  readonly order: number;
  readonly domains: readonly string[];
  readonly matchPatterns: readonly string[];
  readonly detection: { readonly hostRegex: string; readonly resultPathPattern: string };
  readonly search: {
    readonly webUrlTemplate: string;
    readonly imageUrlTemplate: string | null;
    readonly queryParam: string;
  };
  readonly input: { readonly selector: string; readonly urlParam: string };
  readonly results: { readonly listSelector: string };
  readonly highlight: { readonly keywordSelectors: readonly string[]; readonly classMap: object; readonly note?: string } | null;
  readonly adFilter: {
    readonly cssRules: readonly string[];
    readonly removeNodes: boolean;
    readonly deepClean?: {
      readonly kind: "markAndRemove" | "closeClick";
      readonly selector: string;
      readonly detectSelector?: string | null;
      readonly fallbackDetectSelector?: string | null;
      readonly textPattern?: string | null;
      readonly detectStyleCheck?: string | null;
      readonly note?: string;
    } | null;
    readonly note?: string;
  } | null;
  readonly redirectRules: readonly RawRedirectRule[];
  readonly capabilitiesFromSource: {
    readonly redirect: boolean;
    readonly adFilter: boolean;
    readonly highlight: boolean;
    readonly cookies: boolean;
  };
  readonly support: { readonly status: string; readonly notes: string };
}

/** قدرات المحرك الأصلي كما هي في المصدر — الحقيقة الموثقة المستقلة عن اكتمال الاستخراج. */
export interface EngineCapabilities {
  readonly redirect: boolean;
  readonly adFilter: boolean;
  readonly highlight: boolean;
  readonly cookies: boolean;
}

// ── التحقق عند التسجيل (مواصفة §3 — fail-fast) ──

const ID_RE = /^[a-z][a-z0-9-]{1,20}$/;
const HOSTNAME_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;
const EXTRACTS: readonly RedirectExtract[] = ["base64Param", "datasetAttr", "decodeUriLoop", "responseRegex"];
const KINDS: readonly RedirectRuleKind[] = ["local", "xhr"];
const STATUSES: readonly SupportStatus[] = ["active", "degraded", "deprecated"];

/** رمي فشل التسجيل — الرسالة تحمل المحرك والحقل (Registrar fail-fast). */
function reject(engineId: string, field: string, why: string): never {
  throw new Error(`E_REGISTRY_INVALID: المحرك "${engineId}" — الحقل ${field}: ${why}`);
}

function validateRedirectRule(engineId: string, rule: RawRedirectRule, index: number): void {
  const tag = `redirectRules[${index}]`;
  if (!KINDS.includes(rule.kind as RedirectRuleKind)) reject(engineId, tag + ".kind", `خارج التعداد: ${rule.kind}`);
  if (!EXTRACTS.includes(rule.extract as RedirectExtract)) reject(engineId, tag + ".extract", `خارج التعداد: ${rule.extract}`);
  try {
    new RegExp(rule.urlPattern);
  } catch {
    reject(engineId, tag + ".urlPattern", `regex غير صالح: ${rule.urlPattern}`);
  }
  if (typeof rule.hoverOnly !== "boolean") reject(engineId, tag + ".hoverOnly", "ليس منطقيًا");
  // responsePattern للنوع xhr فقط (مواصفة §2.1) — والسجل الأولي يعتمد سلسلة الأولوية الموثقة بدله
  if (rule.kind === "local" && rule.responsePattern !== null) reject(engineId, tag + ".responsePattern", "محلي يجب أن يكون null");
}

function validateAndBuild(record: RawEngineRecord): EngineDef {
  const id = record.id;
  if (!ID_RE.test(id)) reject(id, "id", `لا يطابق النمط ${ID_RE.source}`);
  if (typeof record.name !== "string" || record.name.length === 0 || record.name.length > 40) reject(id, "name", "فارغ أو > 40 حرفًا");
  if (!Number.isInteger(record.order) || record.order < 0 || record.order > 99) reject(id, "order", "خارج 0-99");
  if (!Array.isArray(record.domains) || record.domains.length < 1) reject(id, "domains", "فارغة");
  for (const d of record.domains) {
    if (!HOSTNAME_RE.test(d)) reject(id, "domains", `hostname غير صالح: ${d}`);
  }
  if (!Array.isArray(record.matchPatterns) || record.matchPatterns.length < 1) reject(id, "matchPatterns", "فارغة");
  for (const p of record.matchPatterns) {
    if (!/^\*:\/\/[^/]+\/.+$/.test(p)) reject(id, "matchPatterns", `صيغة غير صالحة: ${p}`);
  }
  try {
    new RegExp(record.detection.hostRegex);
  } catch {
    reject(id, "detection.hostRegex", `regex غير صالح: ${record.detection.hostRegex}`);
  }
  if (!record.detection.resultPathPattern.startsWith("/")) reject(id, "detection.resultPathPattern", "لا يبدأ بـ/");
  if (!record.search.webUrlTemplate.includes("{query}")) reject(id, "search.webUrlTemplate", "بلا موضع {query}");
  if (record.search.imageUrlTemplate !== null && !record.search.imageUrlTemplate.includes("{query}")) {
    reject(id, "search.imageUrlTemplate", "بلا موضع {query} (والـnull وحدها مسموحة للمحركات بلا بحث صور)");
  }
  if (typeof record.search.queryParam !== "string" || record.search.queryParam.length === 0) reject(id, "search.queryParam", "فارغ");
  if (typeof record.input.selector !== "string" || record.input.selector.length === 0) reject(id, "input.selector", "فارغ");
  if (typeof record.input.urlParam !== "string" || record.input.urlParam.length === 0) reject(id, "input.urlParam", "فارغ");
  if (typeof record.results.listSelector !== "string" || record.results.listSelector.length === 0) reject(id, "results.listSelector", "فارغ");
  if (record.highlight !== null && (!Array.isArray(record.highlight.keywordSelectors) || record.highlight.keywordSelectors.length === 0)) {
    reject(id, "highlight.keywordSelectors", "فارغة مع وجود الميزة");
  }
  if (record.adFilter !== null) {
    if (!Array.isArray(record.adFilter.cssRules) || record.adFilter.cssRules.length === 0) {
      reject(id, "adFilter.cssRules", "فارغة مع وجود الميزة");
    }
    if (typeof record.adFilter.removeNodes !== "boolean") {
      reject(id, "adFilter.removeNodes", "ليس boolean");
    }
    const dc = record.adFilter.deepClean;
    if (dc !== null && dc !== undefined && (dc.kind !== "markAndRemove" && dc.kind !== "closeClick" || typeof dc.selector !== "string" || dc.selector.length === 0)) {
      reject(id, "adFilter.deepClean", `بنية غير صالحة: ${JSON.stringify(dc).slice(0, 80)}`);
    }
  }
  record.redirectRules.forEach((rule, i) => validateRedirectRule(id, rule, i));
  if (!STATUSES.includes(record.support.status as SupportStatus)) reject(id, "support.status", `خارج التعداد: ${record.support.status}`);

  return {
    id: toEngineId(id).value as EngineId,
    name: record.name,
    order: record.order,
    domains: Object.freeze([...record.domains]),
    matchPatterns: Object.freeze([...record.matchPatterns]),
    detection: { hostRegex: record.detection.hostRegex, resultPathPattern: record.detection.resultPathPattern },
    search: {
      webUrlTemplate: record.search.webUrlTemplate,
      imageUrlTemplate: record.search.imageUrlTemplate,
      queryParam: record.search.queryParam,
      imageTypeParam: undefined, // دمج imageType/splitTypeName بالقوالب — قرار موقوف P06 (مواصفة §7.1)
    },
    input: { selector: record.input.selector, urlParam: record.input.urlParam },
    results: { listSelector: record.results.listSelector },
    features: {
      highlight: record.highlight
        ? { keywordSelectors: Object.freeze([...record.highlight.keywordSelectors]), classMap: Object.freeze({ ...record.highlight.classMap }) }
        : null,
      // P06-T002: قواعد antiAdsFn الحرفية من المولد (cssRules/removeNodes/deepClean)
      adFilter: record.adFilter
        ? Object.freeze({
            cssRules: Object.freeze([...record.adFilter.cssRules]),
            removeNodes: record.adFilter.removeNodes,
            deepClean: record.adFilter.deepClean ? Object.freeze({ ...record.adFilter.deepClean }) : null,
          })
        : null,
      redirect: record.redirectRules.length > 0
        ? Object.freeze(record.redirectRules.map((rule) => ({
            kind: rule.kind as RedirectRuleKind,
            urlPattern: rule.urlPattern,
            extract: rule.extract as RedirectExtract,
            paramName: rule.paramName,
            responsePattern: rule.responsePattern,
            hoverOnly: rule.hoverOnly,
          })))
        : null,
      // موقوفة على ADR-09 (غير محسوم) — لا تُسجل وفق مواصفة §3 حرفيًا
      cookies: null,
    },
    support: { status: record.support.status as SupportStatus, notes: record.support.notes },
  };
}

// ── البناء (يُنفذ مرة عند تحميل الوحدة — fail-fast) ──

const built = new Map<string, EngineDef>();
const seenOrders = new Set<number>();
const seenOriginalIds = new Set<number>();

for (const record of RAW_ENGINE_DATA.engines) {
  const def = validateAndBuild(record);
  if (built.has(def.id)) throw new Error(`E_REGISTRY_INVALID: معرف مكرر "${def.id}"`);
  if (seenOrders.has(def.order)) throw new Error(`E_REGISTRY_INVALID: order مكرر ${def.order} (${def.id})`);
  if (seenOriginalIds.has(record.originalSiteTypeId)) {
    throw new Error(`E_REGISTRY_INVALID: siteTypeID أصلي مكرر ${record.originalSiteTypeId} (${def.id})`);
  }
  built.set(def.id, def);
  seenOrders.add(def.order);
  seenOriginalIds.add(record.originalSiteTypeId);
}

if (built.size !== RAW_ENGINE_DATA.engines.length) {
  throw new Error("E_REGISTRY_INVALID: عدد المحركات المبنية لا يطابق البيانات");
}

/** ترتيب الاكتشاف — من engineMap الأصلي حرفيًا؛ kaifa قبل baidu حاسم (kaifa.baidu.com). */
const DETECTION_LIST: readonly EngineDef[] = Object.freeze(
  RAW_ENGINE_DATA.detectionOrder.map((id) => {
    const def = built.get(id);
    if (!def) throw new Error(`E_REGISTRY_INVALID: ترتيب الاكتشاف يذكر معرفًا غير مسجل: ${id}`);
    return def;
  })
);

// ── الواجهة الموحدة (مواصفة §5: get/detect فقط + قوائم العرض) ──

/** المحرك بمعرفه — معرف غير معروف أو غير صالح يعيد null (لا يرمي). */
export function getEngine(id: unknown): EngineDef | null {
  const guard = toEngineId(id);
  if (!guard.ok || guard.value === null) return null;
  return built.get(guard.value) ?? null;
}

/** هل المعرف مسجل؟ — بوابة رسالة redirect.resolve (M-02) قبل أي معالجة. */
export function isRegisteredEngine(id: unknown): boolean {
  return getEngine(id) !== null;
}

/**
 * اكتشاف محرك الصفحة من رابطها — أول hostRegex يطابق المضيف يفوز، بترتيب engineMap
 * الأصلي حرفيًا (kaifa.baidu.com → kaifa وليس baidu). رابط غير صالح أو مضيف غير معروف
 * يعيد null — ودلالة "other" (siteTypeID 0) تُعالج عند الاستدعاء لا هنا.
 */
export function detectEngine(url: string): EngineDef | null {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  for (const def of DETECTION_LIST) {
    if (new RegExp(def.detection.hostRegex).test(host)) return def;
  }
  return null;
}

/** المحركات بترتيب العرض (ترتيب listSite الأصلي — order صاعد). */
export function listEngines(): readonly EngineDef[] {
  return [...built.values()].sort((a, b) => a.order - b.order);
}

/** المعرفات المسجلة بترتيب العرض. */
export function engineIds(): readonly EngineId[] {
  return listEngines().map((def) => def.id);
}

/** عدد المحركات المسجلة — 18 وفق جرد P01 §7. */
export function registrySize(): number {
  return built.size;
}

/** قدرات المحرك كما في المصدر الأصلي — مستقلة عن اكتمال استخراج القواعد (P06). */
export function getOriginalCapabilities(id: unknown): EngineCapabilities | null {
  const record = RAW_ENGINE_DATA.engines.find((engine) => engine.id === id);
  return record ? { ...record.capabilitiesFromSource } : null;
}

/** بيانات تبديل الصور الخام (imageType/splitTypeName) — دمجها بالقوالب قرار P06 §7.1. */
export function getImageSwitching(id: string): { readonly imageType: readonly string[]; readonly splitTypeName: unknown } | null {
  const raw = (RAW_ENGINE_DATA.imageSwitching as unknown as Record<string, { imageType: readonly string[]; splitTypeName: unknown }>)[id];
  return raw ? { imageType: [...raw.imageType], splitTypeName: raw.splitTypeName } : null;
}

/** محددات الإدخال العامة — من searchProperties.inputArray الأصلي (12 محددًا، حرفيًا). */
export const GENERIC_INPUT_SELECTOR: string = RAW_ENGINE_DATA.genericInputSelector;

/** مفاتيح الاستعلام العامة — من searchProperties.searchKeys الأصلي (7، حرفيًا). */
export const GENERIC_SEARCH_KEYS: readonly string[] = Object.freeze([...RAW_ENGINE_DATA.searchKeys]);

// ── ورمز "other" (المصدر: other: { siteTypeID: 0 }) ──

/** siteTypeID الأصلي لورم "other" — ليس محركًا بلا بيانات في المصدر، لذا ليس EngineDef؛
 *  دلالته (صفحة غير معروفة) تعالج عند الاستدعاء عندما يعيد detectEngine null. */
export const OTHER_SITE_TYPE_ID = 0;

/** جدول المقابلة: المعرف النصي ↔ siteTypeID الأصلي — التلقينة §T007 (بترتيب الاكتشاف). */
export function originalSiteTypeId(id: unknown): number | null {
  const def = getEngine(id);
  if (def) return def.order;
  return id === "other" ? OTHER_SITE_TYPE_ID : null;
}
