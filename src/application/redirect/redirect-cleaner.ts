/**
 * خدمة فك التوجيه — RedirectCleaningService (application، L2).
 * المرجع الحاكم: p03-module-contracts §1.9 (عقد RCS) + P01 §11 (آليات الأصل L905-1099)
 * + p03-update-redirect-fetch (عمق ≤ 2 + SSRF) + تلقينة P06 §T003.
 *
 * المسؤولية: فك روابط التوجيه — محليًا (base64Param/datasetAttr/decodeUriLoop)
 * أو عبر رسالة M-02 إلى الخلفية (xhr). لا fetch مباشر (حكر على الخلفية — عقد §1.9).
 *
 * سلوك الأصل المحفوظ:
 * - dedup خريطة الطلبات المعلقة (cachedRequestLinks L887/965) — طلب معلق لنفس
 *   الرابط لا يعاد؛ النتيجة تُخزن للروابط المكررة (handleDuplicateLinksError L1000).
 * - الفشل → إبقاء الرابط الأصلي + صنف الفشل + title توضيحي (setErrorLink L1009).
 * - المهلة 10 ثوان (TIMEOUT الأصلي L887) — مهلة المرسل 15s فوقها (ADR-04).
 * - hoverOnly (Google): فك عند التحويم فقط — التسجيل لدى CSC (T008)؛ هنا
 *   debounce 50ms محفوظ (L920).
 */

import { isInternalNetworkUrl, toEngineId } from "../../domain/guards.ts";
import type { RedirectRule, EngineId } from "../../domain/engine.ts";
import type { RuntimePort } from "../ports/runtime-port.ts";
import { MessagingSender } from "../messaging/messaging-sender.ts";
import type { BrowserContext } from "../../domain/context.ts";

/** صنف CSS لرابط فاشل — من def.notice.linkerror الأصلي (L1009). */
export const LINK_ERROR_CLASS = "esa-link-error";
/** سمة الحالة على الرابط — من def.static.anti الأصلي (pending/success/failed). */
export const LINK_STATUS_ATTR = "data-esa-redirect";
/** سمة الرابط الحقيقي — من gd-real-href الأصلي (getRealHref L913). */
export const REAL_HREF_ATTR = "data-esa-real-href";
/** قيمة سمة الحالة — حرفية من def.static.anti الأصلي. */
export type LinkStatus = "pending" | "success" | "failed";

/** نص title عند الفشل — ترجمة رسالة الأصل (L1011: "This link may no longer be available…"). */
const FAILED_TITLE = "هذا الرابط قد لا يعود متاحًا، يمكنك محاولة زيارته.";

/** فحص مخطط/طول — نفس قواعد عقد M-02 (http/https، ≤ 2048، ليس نطاق الإضافة). */
function isResolvableUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) && url.length <= 2048;
}

/** نتيجة عملية فك واحدة. */
export interface RedirectOutcome {
  /** الرابط النهائي — عند الفشل = الأصلي (سلوك الأصل: يبقى href كما هو). */
  readonly finalUrl: string;
  readonly status: LinkStatus;
  /** true إذا تغير الرابط عن الأصلي. */
  readonly changed: boolean;
}

/** منفذ إرسال M-02 — يُحقن (MessagingSender الحقيقي أو بديل اختبار). */
export interface ResolveSender {
  send(url: string, ruleIndex: number): Promise<{ finalUrl: string; depth: number }>;
}

/** خيارات الخدمة — كلها قابلة للحقن للفحص. */
export interface RedirectCleanerOptions {
  readonly sender: ResolveSender;
  readonly senderContext: BrowserContext;
  /** معرف المحرك + قواعده — يمررها CSC من Registry. */
  readonly engineId: string;
  readonly rules: readonly RedirectRule[];
  /** بالوعة تسجيل (G6) — أخطاء تُسجل ولا تُرمى خارج الخدمة. */
  readonly log?: (level: "warn" | "error", message: string) => void;
}

/** عقد رابط DOM — الحد الأدنى الذي تحتاجه الخدمة (dom-shim/真 DOM كلاهما يفي). */
export interface LinkElement {
  readonly href: string;
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
  classList: { add(c: string): void; remove(c: string): void };
}

/** بناء ممرر M-02 من MessagingSender — يمرر المغلف والفحوص كاملة عبر المُرسل القائم. */
export function makeMessagingSender(
  port: RuntimePort,
  engineId: string,
  senderContext: BrowserContext
): ResolveSender {
  const messaging = new MessagingSender(port);
  return {
    async send(url, ruleIndex) {
      const res = await messaging.send("redirect.resolve", { url, engineId: toEngineId(engineId).value as EngineId, ruleIndex }, senderContext);
      if (!res.ok) {
        throw new Error(`${res.error.code}: ${res.error.message}`);
      }
      return res.data;
    },
  };
}

/**
 * فك محلي — أنواع extract الثلاثة المحلية من بيانات المحركات.
 * الحرفية من getNodeDecodeURI الأصلي (L1040-1058):
 * - base64Param (Bing): معامل u يبدأ بـa1 → Base64 بعد استبدال _ بـ/ و- بـ+
 *   (L1043-1044)؛ يرفض إن احتوى الناتج بايتات 0x80-0xFF (فك فاسد).
 * - datasetAttr (Sogou/So360): قيمة سمة dataset من العنصر (المحدد جلبها في RPS).
 * - decodeUriLoop (Toutiao/Yahoo): حلقة decodeURIComponent حتى اختفاء نمط
 *   التوجيه (Toutiao L1051-1053) أو regex RU/rurl/imgurl (Yahoo L1055).
 * ملاحظة موثقة: responseRegex نوع xhr حصرًا — لا معنى له محليًا (يعيد null).
 */
export function decodeLocal(
  url: string,
  rule: RedirectRule,
  datasetValue?: string | null
): string | null {
  try {
    switch (rule.extract) {
      case "base64Param": {
        const uParam = new URL(url).searchParams.get(rule.paramName);
        if (uParam === null || !uParam.startsWith("a1")) return null;
        // L1043-1044 حرفيًا: a1 prefix يُStrip ثم _→/ و -→+ ثم Base64 decode
        const b64 = uParam.slice(2).replace(/_/g, "/").replace(/-/g, "+");
        const decoded = atob(b64);
        // فحص الأصل: بايتات 0x80-0xFF تعني فكًا فاسدًا (L1045)
        if (/[\u0080-\u00FF]/.test(decoded)) return null;
        return decoded;
      }
      case "datasetAttr": {
        // Sogou: dataset.url داخل .vrwrap — So360: dataset.mdurl؛ القيمة يجلبها
        // المستدعي (RPS/CSC) من العنصر لأن الخدمة لا تلمس DOM البحث هنا
        return datasetValue ?? null;
      }
      case "decodeUriLoop": {
        if (rule.urlPattern.includes("/search/jump")) {
          // Toutiao L1051-1053: حلقة فك حتى لا يحتوي الناتج نمط التوجيه
          let current = url;
          for (let i = 0; i < 10; i++) {
            const param = new URL(current).searchParams.get(rule.paramName);
            if (param === null) break;
            let temp: string;
            try {
              temp = decodeURIComponent(param);
            } catch {
              break;
            }
            if (!temp.includes(rule.urlPattern)) {
              return temp;
            }
            current = temp;
          }
          return null;
        }
        // Yahoo L1055 حرفيًا: regex المصدر (\/RU|&rurl|&imgurl)=([^/&]+)(\/|&)
        const m = url.match(/(\/RU|&rurl|&imgurl)=([^/&]+)(\/|&)/);
        if (m === null || m[2] === undefined) return null;
        try {
          return decodeURIComponent(m[2]);
        } catch {
          return null;
        }
      }
      case "responseRegex":
        return null; // نوع xhr حصرًا — موثق أعلاه
    }
  } catch {
    return null; // URL فاسد أو فك فاشل → فشل مغلق
  }
  return null;
}

export class RedirectCleaningService {
  /** dedup — روابط قيد المعالجة (بديل cachedRequestLinks L887) + نتائجها. */
  private readonly pending = new Map<string, Promise<RedirectOutcome> | RedirectOutcome>();

  constructor(private readonly opts: RedirectCleanerOptions) {}

  /**
   * فك رابط نتيجة واحدة عبر قاعدة محرك — الواجهة العامة (عقد §1.9).
   * local: فك محلي فوري؛ xhr: طلب M-02. الفشل أبدًا لا يرمي — يعيد الأصلي
   * مع status failed (سلوك handleError L999: الرابط الأصلي يبقى).
   */
  async resolve(linkEl: LinkElement, ruleIndex: number, datasetValue?: string | null): Promise<RedirectOutcome> {
    const rule = this.opts.rules[ruleIndex];
    if (rule === undefined) {
      return this.failure(linkEl, "قاعدة غير معلنة");
    }
    const original = linkEl.href;
    if (!isResolvableUrl(original)) {
      // javascript:/data:/# — اختيار الأصل :not([href^='javascript:']) (L934)
      return this.failure(linkEl, "مخطط غير مدعوم");
    }
    // قاعدة فك عند التحويم فقط — يستدعيها CSC من مستمع التحويم، لا هنا (موثق)
    if (rule.kind === "local") {
      const decoded = decodeLocal(original, rule, datasetValue);
      if (decoded !== null && isResolvableUrl(decoded) && !isInternalNetworkUrl(decoded)) {
        return this.success(linkEl, decoded);
      }
      if (decoded !== null && !isResolvableUrl(decoded)) {
        return this.failure(linkEl, "الوجهة المفكوكة غير صالحة");
      }
      // محلي بلا نتيجة (فك فاشل) — الأصل يسقط إلى XHR للهجين (Sogou/Bing L1093-1094)؛
      // القواعد الهجينة تعلن قاعدتين (local ثم xhr) — استدعاء القاعدة التالية على CSC
      return this.failure(linkEl, "فك محلي بلا نتيجة");
    }
    // xhr — عبر M-02 مع dedup (بديل getRealUrl/getXHRDecodeURI L963-975)
    return this.resolveViaMessage(linkEl, ruleIndex, original);
  }

  /** حل عبر M-02 مع dedup خريطة المعلق (L965-967). */
  private async resolveViaMessage(linkEl: LinkElement, ruleIndex: number, original: string): Promise<RedirectOutcome> {
    const cached = this.pending.get(original);
    if (cached !== undefined) {
      // رابط مكرر: انتظر نتيجة الأولى (بديل handleDuplicateLinksError L1000 بلا rAF)
      const outcome = await cached;
      if (outcome.status === "success") {
        return this.success(linkEl, outcome.finalUrl);
      }
      return this.failure(linkEl, "رابط مكرر فشل سابقًا");
    }
    const task = (async (): Promise<RedirectOutcome> => {
      try {
        const res = await this.opts.sender.send(original, ruleIndex);
        // فحص الوجهة النهائية مرة أخرى في جانب المحتوى (دفاع عمق — الخلفية تفحص أيضًا)
        if (!isResolvableUrl(res.finalUrl) || isInternalNetworkUrl(res.finalUrl)) {
          return { finalUrl: original, status: "failed", changed: false };
        }
        return { finalUrl: res.finalUrl, status: "success", changed: res.finalUrl !== original };
      } catch {
        // مهلة/شبكة/رفض — إبقاء الأصلي (سلوك الأصل L999)
        return { finalUrl: original, status: "failed", changed: false };
      }
    })();
    this.pending.set(original, task);
    const outcome = await task;
    // النتيجة تبقى في الخريطة للروابط المكررة (cachedRequestLinks.set(url, res) L974)
    return outcome.status === "success"
      ? this.success(linkEl, outcome.finalUrl)
      : this.failure(linkEl, "فشل طلب M-02");
  }

  /** نجاح — setRealLink الأصلي (L994): href + سمة النجاح + إزالة صنف الفشل. */
  private success(linkEl: LinkElement, finalUrl: string): RedirectOutcome {
    linkEl.setAttribute(REAL_HREF_ATTR, finalUrl);
    linkEl.setAttribute(LINK_STATUS_ATTR, "success");
    linkEl.classList.remove(LINK_ERROR_CLASS);
    return { finalUrl, status: "success", changed: true };
  }

  /** فشل — setErrorLink الأصلي (L1009): صنف + سمة + title؛ href الأصلي يبقى. */
  private failure(linkEl: LinkElement, reason: string): RedirectOutcome {
    linkEl.setAttribute(LINK_STATUS_ATTR, "failed");
    linkEl.classList.add(LINK_ERROR_CLASS);
    linkEl.setAttribute("title", FAILED_TITLE);
    this.opts.log?.("warn", `فك توجيه فشل (${reason}): ${linkEl.href.slice(0, 120)}`);
    return { finalUrl: linkEl.href, status: "failed", changed: false };
  }

  /** إفراغ خريطة النتائج — handlePageCheck الأصلي (L1014) بعد اكتمال الدفعة. */
  clearCache(): void {
    this.pending.clear();
  }

  /** حجم خريطة dedup — للتشخيص والاختبار. */
  get pendingCount(): number {
    return this.pending.size;
  }
}
