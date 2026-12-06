/**
 * خدمة تبديل المحرك — SwitchingService (application — G3).
 * المراجع الحاكمة: p03-module-contracts (المُبدِّل) + p03-engine-def-spec §2 (حقل search)
 * + تلقينة P05 §T008 + P01 §8 (آلية الأصل: أول محركين مفضلين غير الحالي).
 *
 * نطاق "التنفيذ الأساسي" (موثق):
 * - بناء رابط البحث من قوالب Registry الحرفية ({query} ← encodeURIComponent(query)) —
 *   الويب والصور من webUrlTemplate/imageUrlTemplate كما في المصدر.
 * - الوجهة: newTab ← openInTab، وإلا navigateInTab على تبويب المرسل (sender.tabId).
 * - المؤجل P06 (موثق في التقرير): دمج imageType/splitTypeName بالقوالب، حل ديناميكية
 *   yandex/startpage من مدخل وقت تشغيل، ومنطق "أول محركين مفضلين" — الذي يقرأ
 *   selectedSite ويعرض الخيارات (واجهة) ويحسم الهدف قبل الوصول هنا.
 */

import type { EngineDef } from "../../domain/engine.ts";
import { getEngine } from "../../domain/engine-registry.ts";
import type { EngineSwitchPayload } from "../../domain/messages.ts";
import type { BrowserPort } from "../ports/browser-port.ts";
import { MessageFailure } from "../messaging/messaging-dispatcher.ts";

export interface SwitchingServiceDeps {
  /** منفذ المتصفح — tabs وحدها هنا (عقد §1.1: القاع المعماري). */
  readonly browserPort: BrowserPort;
}

export class SwitchingService {
  constructor(private readonly deps: SwitchingServiceDeps) {}

  /**
   * بناء رابط البحث — القالب من Registry (بيانات المصدر الحرفية) مع ترميز الاستعلام.
   * null = المحرك بلا بحث صور (kaifa) — ميزة غير مدعومة له فقط (مواصفة §1.5).
   */
  buildSearchUrl(engine: EngineDef, query: string, searchType: "web" | "image"): string | null {
    const template = searchType === "web" ? engine.search.webUrlTemplate : engine.search.imageUrlTemplate;
    if (template === null) return null;
    return template.replace("{query}", encodeURIComponent(query));
  }

  /** تنفيذ التبديل — رفض موحد بMessageFailure برموز التعداد المغلق. */
  async switch(payload: EngineSwitchPayload, senderTabId: number | null): Promise<void> {
    const engine = getEngine(payload.targetEngineId);
    if (engine === null) {
      // بوابة T007 — نفس رمز بوابة M-02 (التعداد المغلق لا يقبل رموزًا جديدة)
      throw new MessageFailure("E_UNKNOWN_ENGINE", `محرك غير مسجل في Registry: ${payload.targetEngineId}`);
    }
    const url = this.buildSearchUrl(engine, payload.query, payload.searchType);
    if (url === null) {
      throw new MessageFailure("E_INVALID_PAYLOAD", `المحرك "${payload.targetEngineId}" بلا بحث صور — الميزة غير مدعومة له (مواصفة §1.5)`);
    }
    if (payload.newTab) {
      await this.deps.browserPort.openInTab(url, { active: true });
    } else {
      // بلا tabId معروف (رسالة من popup/options) — التبويب الحالي بلا معرف (عقد §1.1)
      await this.deps.browserPort.navigateInTab(url, senderTabId ?? undefined);
    }
  }
}
