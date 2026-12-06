/**
 * خدمة تصفية الكلمات المفتاحية — KeywordFilteringService (application، L2).
 * المرجع الحاكم: p03-module-contracts §1.11 (عقد KFS) + تلقينة P06 §T005
 * + سلوك الأصل matchFilters/processMatchedItem/showEmptyNotice (L2347-2423)
 * + قرار K4=OPT-1 (allowlist: البنية تبقى، العرض مؤجل لما بعد v1).
 *
 * المسؤولية: قرار إخفاء نتيجة بقواعد regex من الإعدادات — **لا DOM**:
 * تُرجع قرارًا (hide/allow + القاعدة المطابقة)، والتطبيق (صنف .disappear
 * القابل للعكس + تنبيه حجب الكل) مسؤولية Result Processing (T007).
 *
 * سلوك الأصل الحرفي:
 * - المطابقة حالة-غير-حساسة (new RegExp(filter, "i")) — matchCase:false.
 * - محتوى المطابقة: نص النتيجة أو الرابط المفكوك (تداخل getDecodeURI —
 *   الرابط المفكوك يمرره RPS بعد نداء RCS؛ KFS لا تعتمد على RCS داخليًا،
 *   النداء يوجه عبر RPS وفق مصفوفة الاعتماديات: KFS→RCS ○ عبر RPS فقط).
 * - فاسد واحد لا يوقف الباقي (تحسين موثق على الأصل الذي يلف try الحلقة كلها).
 */

import type { FilterRule, ResultFilterSettings } from "../../domain/settings.ts";

/** قرار الفلترة لعقدة واحدة — يطبقه RPS. */
export interface FilterDecision {
  /** "hide" → صنف الإخفاء القابل للعكس؛ "allow" → لا شيء. */
  readonly action: "hide" | "allow";
  /** القاعدة المطابقة عند الإخفاء — للتشخيص وتنبيه حجب الكل. */
  readonly matchedRule: FilterRule | null;
  /** القواعد الفاسدة التي عُطلت هذه الدفعة (خطأ صريح — تحسين موثق). */
  readonly disabledRules: readonly DisabledRuleError[];
}

/** خطأ قاعدة فاسدة — للعرض الصريح في Options (تحسين على التجاهل الصامت). */
export interface DisabledRuleError {
  readonly ruleId: string;
  readonly pattern: string;
  readonly reason: string;
}

/** نتيجة دفعة كاملة — تشمل كشف حجب الكل (تنبيه الأصل showEmptyNotice). */
export interface FilterBatchResult {
  /** عدد النتائج المخفاة. */
  readonly hidden: number;
  /** عدد النتائج المسموحة. */
  readonly allowed: number;
  /** القواعد المعطلة بسبب فساد regex (خطأ صريح). */
  readonly disabledRules: readonly DisabledRuleError[];
  /** كل النتائج حُجبت — RPS يعرض تنبيه «تحقق من الفلاتر» (سلوك الأصل). */
  readonly allHidden: boolean;
  /** الكلمات المستعملة للفلترة — لعرضها في التنبيه (usedFilterWords الأصلي). */
  readonly usedPatterns: readonly string[];
}

/** قاعدة مجمعة مسبقًا — بناء RegExp مرة (الأداء: "مطابقة على نص مخبأ"). */
interface CompiledRule {
  readonly rule: FilterRule;
  readonly regex: RegExp | null;
}

export class KeywordFilteringService {
  /** مخبأ القواعد المجمعة — يبطل عند تغير مرجع القواعد. */
  private cache: { rules: readonly FilterRule[]; compiled: readonly CompiledRule[] } | null = null;

  /**
   * مطابقة نص/رابط نتيجة واحدة — الواجهة العامة (عقد §1.11).
   * @param text نص النتيجة (textContent — كما محتوى الأصل processANodeURL).
   * @param url الرابط المفكوك عند توفره (يتقدم على النص — تداخل الأصل:
   *            handleSuccess يفلتر على res المفكوك L971-973).
   * @param rules قواعد الفلترة من Settings (تُجمَّع وتُخبَّأ).
   */
  match(text: string, url: string, rules: readonly FilterRule[]): FilterDecision {
    const compiled = this.compile(rules);
    const disabled: DisabledRuleError[] = [];
    // محتوى المطابقة: الرابط المفكوك إن وُجد وإلا النص (سلوك الأصل)
    const contents = url !== "" ? [url, text] : [text];

    // الكتلة الفعالة: قواعد block مفعلة — allow وفق K4=OPT-1: البنية
    // محفوظة في النموذج لكن v1 لا يطبق قناع allow (عرضه مؤجل للقرار)
    for (const cr of compiled) {
      if (cr.rule.type !== "block" || cr.rule.enabled !== true) continue;
      if (cr.regex === null) {
        // regex فاسد → تعطيل القاعدة + خطأ صريح (تحسين على التجاهل الصامت
        // في الأصل الذي يوقف الحلقة كلها بtry واحد L2416)
        disabled.push({ ruleId: cr.rule.id, pattern: cr.rule.pattern, reason: "بنية regex غير صالحة" });
        continue;
      }
      for (const content of contents) {
        if (content !== "" && cr.regex.test(content)) {
          return { action: "hide", matchedRule: cr.rule, disabledRules: disabled };
        }
      }
    }
    return { action: "allow", matchedRule: null, disabledRules: disabled };
  }

  /**
   * فلترة دفعة — كشف حجب الكل (تنبيه الأصل عند بقاء ≤3 نتائج: L2421-2423).
   * @param items عناصر { text, url } لكل نتيجة.
   * @returns إحصاء الدفعة + allHidden لكشف التنبيه.
   */
  filterBatch(
    items: readonly { text: string; url: string }[],
    rules: readonly FilterRule[],
  ): FilterBatchResult {
    const disabled = new Map<string, DisabledRuleError>();
    const used = new Set<string>();
    let hidden = 0, allowed = 0;

    for (const item of items) {
      const d = this.match(item.text, item.url, rules);
      for (const err of d.disabledRules) disabled.set(err.ruleId, err);
      if (d.action === "hide") {
        hidden++;
        if (d.matchedRule !== null) used.add(d.matchedRule.pattern);
      } else {
        allowed++;
      }
    }

    return {
      hidden,
      allowed,
      disabledRules: [...disabled.values()],
      // الأصل: تنبيه فقط عند بقاء 0 نتيجة (remainingResults === 0 → showEmptyNotice)
      allHidden: items.length > 0 && hidden === items.length,
      usedPatterns: [...used],
    };
  }

  /**
   * تسوية القواعد من Settings — تحترم enabled الرئيسي وتبلّغ المعطلة.
   * (الأصل: trigger=antiResultsFilter يوقف الفلترة كاملة — نفس الدلالة.)
   */
  rulesFromSettings(settings: ResultFilterSettings): readonly FilterRule[] {
    if (settings.enabled !== true) return [];
    return settings.rules;
  }

  /** تجميع القواعد مع مخبأ — فاسد → regex:null ولا يوقف الباقي. */
  private compile(rules: readonly FilterRule[]): readonly CompiledRule[] {
    if (this.cache !== null && this.cache.rules === rules) return this.cache.compiled;
    const compiled: CompiledRule[] = [];
    for (const rule of rules) {
      let regex: RegExp | null = null;
      try {
        // حالة-غير-حساسة كما الأصل (matchCase:false → علم i)
        regex = new RegExp(rule.pattern, rule.matchCase ? "" : "i");
      } catch {
        regex = null; // قاعدة فاسدة → تعطيل + خطأ صريح في match()
      }
      compiled.push({ rule, regex });
    }
    this.cache = { rules, compiled };
    return compiled;
  }
}
