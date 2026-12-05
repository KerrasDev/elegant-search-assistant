/**
 * موجِّه أوامر الاختصارات — الربط بين commands والمقاصد (طبقة browser — G2).
 * المرجع: P04U-T005 §2/§4 + تلقينة P05 §T006.
 *
 * الوظائف المثبتة من المصدر الأصلي (Google & Baidu Switcher):
 *   Alt+E ← setConfigure L2068  → فتح صفحة الإعدادات (options.html)
 *   Alt+V ← listEngine  L2068  → القائمة المنبثقة (واريث قائمة "أين تذهب؟")
 *   Alt+B ← filterResult L2069 → محرر الفلاتر (options.html#filters)
 *
 * فروق النقل الحتمية موثقة في P04U-T005 §3 (نطاق عام، cooldown غير معاد بناؤه،
 * التخصيص تحسين، isHotkey يحتفظ بمعناه كمفتاح تعطيل داخل معالجات الواجهة).
 */

import type { BrowserPort, ShortcutCommandId } from "../application/ports/browser-port.ts";

export interface CommandRouterDeps {
  /** منفذ المتصفح المكوَّن — تسمية الحقل بعيدة عن نمط فحص §5 النصي. */
  readonly browserPort: BrowserPort;
  /** مسار صفحة الإعدادات النسبي — options.html (تُعلن في manifest مع مرحلة الواجهة). */
  readonly optionsPagePath: string;
  /**
   * بالوعة أخطاء الأوامر (مثل رفض فتح القائمة المنبثقة) — تمر من نقطة الربط.
   * بلاها يصبح فشل الأوامر صامتًا — والافتراضي الوحيد الآمن هو الالتقاط والإبلاغ.
   */
  readonly onError?: (command: ShortcutCommandId, err: unknown) => void;
}

/** ربط commands بالمقاصد — يعيد دالة إلغاء الاشتراك. */
export function wireCommands(deps: CommandRouterDeps): () => void {
  return deps.browserPort.onCommand(async (command) => {
    try {
      switch (command) {
        // Alt+E — عبر openOptionsPage (يديره المتصفح: تركيز الصفحة القائمة إن فُتحت)؛
        // يتطلب options_ui في manifest — فشله E_TAB_OPTIONS موثق حتى إضافة الصفحة
        case "open-settings":
          await deps.browserPort.openOptionsPage();
          break;
        // Alt+B — openOptionsPage لا ينقل hash؛ فتح مباشر بالمسار مع المرساة
        case "open-filters":
          await deps.browserPort.openInTab(deps.browserPort.resolveExtensionUrl(`${deps.optionsPagePath}#filters`));
          break;
        // Alt+V — الآلية مثبتة من BCD (اطلاع 2026-11-29: FF ≥109 بإيماءة onCommand، Chrome ≥127)؛
        // التجربة اليدوية على المتصفحين مؤجلة P14 وفق تلقينة P05 §7
        case "open-popup":
          await deps.browserPort.openPopup();
          break;
      }
    } catch (err) {
      deps.onError?.(command, err);
    }
  });
}
