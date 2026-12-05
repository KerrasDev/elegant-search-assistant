// general-tree.js — شجرة المهام العامة لكل المراحل (P04U → P07)
// General task tree for all project phases.
//
// ⚠️ وسم الاستخراج (Extraction annotation):
// هذا استخراج مرجعي من السجلات الحاكمة — ليس سجلًا بديلًا ولا يُنشئ ترقيمًا.
// عند أي اختلاف يُقرأ السجل الأصلي:
//   - P06-G → docs/implementation/p06-g/P06-G-TASK-REGISTRY.md (T000–T010 حصرًا)
//   - P07   → docs/implementation/p07/P07-TASK-REGISTRY.md   (T000–T007 حصرًا)
//
// المصادر (Sources): السجلان الحاكمان أعلاه + ملفات المهام الموجودة فعليًا في docs/.
// حالات المهام في المراحل غير المسجلة بسجل (P04U/P05/P06) = "DOCUMENTED"
// (الملف موجود) — اكتمال المرحلة موثق في تقاريرها لا في صفوف المهام فردًا.

export const TEST_BASELINE =
  '429 PASS / 0 FAIL — 15 suites — 2026-12-03 — commit 365a224 — after rebuilding dist/.';

export const TASK_TREE = {
  project: 'elegant-search-assistant',
  baseline: TEST_BASELINE,
  extracted: '2026-12-05',
  annotation:
    'Reference extraction from the governing registries — NOT an alternative registry. On any difference, the source registry governs (ح-1).',

  // ─── مراحل ما قبل الترقيم (وثائق فقط — لا مهام مرقمة) ───
  documentationPhases: [
    { id: 'P01', dir: 'docs/analysis', docs: ['dependency-analysis.md', 'source-inventory.md', 'original-functionality.md'] },
    { id: 'P02', dir: 'docs/architecture', docs: ['architecture-proposal.md', 'security-analysis.md', 'performance-analysis.md', 'compatibility-matrix.md'] },
    { id: 'P03', dir: 'docs/design/p03', docs: ['p03-engine-def-spec.md', 'p03-module-contracts.md', 'p03-messaging-spec.md', 'p03-storage-spec.md', 'p03-security-requirements.md', 'p03-performance-budget.md', 'p03-browser-compatibility.md', 'p03-open-decisions.md', 'p03-adr-review.md', 'p03-execution-report.md'] },
    { id: 'P04', dir: 'docs/design', docs: ['design-system.md', 'settings-wireframe.md', 'popup-wireframe.md', 'arabic-ui-specification.md'] },
  ],

  // ─── مراحل المهام المرقمة (Numbered task phases) ───
  taskPhases: [
    {
      id: 'P04U',
      title: 'تحديث واجهة P04 (UI update)',
      dir: 'docs/design/p04u',
      phaseStatus: 'COMPLETED — per P04-UPDATE-execution-report.md',
      tasks: [
        { id: 'P04U-T001', label: 'baseline-audit', status: 'DOCUMENTED', file: 'P04U-T001-baseline-audit.md' },
        { id: 'P04U-T002', label: 'icon-system-update', status: 'DOCUMENTED', file: 'P04U-T002-icon-system-update.md' },
        { id: 'P04U-T003', label: 'store-update-decision', status: 'DOCUMENTED', file: 'P04U-T003-store-update-decision.md' },
        { id: 'P04U-T004', label: 'favorites-specification', status: 'DOCUMENTED', file: 'P04U-T004-favorites-specification.md' },
        { id: 'P04U-T005', label: 'keyboard-shortcuts', status: 'DOCUMENTED', file: 'P04U-T005-keyboard-shortcuts.md' },
        { id: 'P04U-T006', label: 'storage-theme-update', status: 'DOCUMENTED', file: 'P04U-T006-storage-theme-update.md' },
        { id: 'P04U-T007', label: 'allowlist-review', status: 'DOCUMENTED', file: 'P04U-T007-allowlist-review.md' },
        { id: 'P04U-T008', label: 'ui-documents-consistency', status: 'DOCUMENTED', file: 'P04U-T008-ui-documents-consistency.md' },
        { id: 'P04U-T009', label: 'acceptance-review', status: 'DOCUMENTED', file: 'P04U-T009-acceptance-review.md' },
      ],
    },
    {
      id: 'P05',
      title: 'نواة الامتداد TypeScript (Extension core)',
      dir: 'docs/implementation/p05',
      phaseStatus: 'COMPLETED — per P05-T009-test-report.md',
      tasks: [
        { id: 'P05-T001', label: 'typescript-setup', status: 'DOCUMENTED', file: 'P05-T001-typescript-setup.md' },
        { id: 'P05-T002', label: 'architecture-skeleton', status: 'DOCUMENTED', file: 'P05-T002-architecture-skeleton.md' },
        { id: 'P05-T003', label: 'core-contracts', status: 'DOCUMENTED', file: 'P05-T003-core-contracts.md' },
        { id: 'P05-T004', label: 'storage-system', status: 'DOCUMENTED', file: 'P05-T004-storage-system.md' },
        { id: 'P05-T005', label: 'messaging-layer', status: 'DOCUMENTED', file: 'P05-T005-messaging-layer.md' },
        { id: 'P05-T006', label: 'browser-adapter', status: 'DOCUMENTED', file: 'P05-T006-browser-adapter.md' },
        { id: 'P05-T007', label: 'engine-registry', status: 'DOCUMENTED', file: 'P05-T007-engine-registry.md' },
        { id: 'P05-T008', label: 'settings-services', status: 'DOCUMENTED', file: 'P05-T008-settings-services.md' },
        { id: 'P05-T009', label: 'test-report', status: 'DOCUMENTED', file: 'P05-T009-test-report.md' },
      ],
    },
    {
      id: 'P06',
      title: 'تنفيذ الوظائف الأصلية (Original-functionality implementation)',
      dir: 'docs/implementation/p06',
      phaseStatus: 'COMPLETED — per GATE-PLAN §10 (baseline 429 after rebuilding dist/)',
      tasks: [
        { id: 'P06-T001', label: 'dom-shim', status: 'DOCUMENTED', file: 'P06-T001-dom-shim.md' },
        { id: 'P06-T002', label: 'engine-data-completion', status: 'DOCUMENTED', file: 'P06-T002-engine-data-completion.md' },
        { id: 'P06-T003', label: 'redirect-cleaning', status: 'DOCUMENTED', file: 'P06-T003-redirect-cleaning.md' },
        { id: 'P06-T004', label: 'ad-filtering', status: 'DOCUMENTED', file: 'P06-T004-ad-filtering.md' },
        { id: 'P06-T005', label: 'keyword-filtering', status: 'DOCUMENTED', file: 'P06-T005-keyword-filtering.md' },
        { id: 'P06-T006', label: 'highlighting', status: 'DOCUMENTED', file: 'P06-T006-highlighting.md' },
        { id: 'P06-T007', label: 'result-processing', status: 'DOCUMENTED', file: 'P06-T007-result-processing.md' },
        { id: 'P06-T008', label: 'content-controller', status: 'DOCUMENTED', file: 'P06-T008-content-controller.md' },
        { id: 'P06-T009', label: 'manifest-content', status: 'DOCUMENTED', file: 'P06-T009-manifest-content.md' },
        { id: 'P06-T010', label: 'live-settings', status: 'DOCUMENTED', file: 'P06-T010-live-settings.md' },
      ],
    },
    {
      id: 'P06-G',
      title: 'بوابات التحقق (Governance gates) — سجل حاكم T000–T010 حصرًا',
      dir: 'docs/implementation/p06-g',
      registry: 'P06-G-TASK-REGISTRY.md',
      phaseStatus: 'ACTIVE — T006=READY-ON-A03, T007–T010 محجوبة',
      tasks: [
        { id: 'T000', title: 'تسجيل الاعتمادات وتحديث خطة البوابة (D-04…D-09 + §6 مخاطر + §9 ملكية)', owner: 'منفّذ البوابة', status: 'COMPLETED', statusNote: '2026-12-02' },
        { id: 'T001', title: 'بيانات اختبار ثابتة — إغلاق G-01', owner: 'منفّذ البوابة', status: 'COMPLETED', statusNote: '2026-12-02' },
        { id: 'T002', title: 'مصفوفة القرار لكل محرك — إغلاق G-02', owner: 'منفّذ البوابة', status: 'COMPLETED', statusNote: '2026-12-02' },
        { id: 'T003', title: 'Timeouts صريحة — إغلاق G-03', owner: 'منفّذ البوابة', status: 'COMPLETED', statusNote: '2026-12-02 (تحسينان أُضيفا 2026-12-03 ضمن EXEC-01/E-08)' },
        { id: 'T004', title: 'الميزانية والسياسة — إغلاق G-04/G-05', owner: 'منفّذ البوابة', status: 'COMPLETED', statusNote: '2026-12-02' },
        { id: 'T005', title: 'بنية E2E والتحميل (المجموعة 2)', owner: 'منفّذ الفرع أ', status: 'COMPLETED', statusNote: '2026-12-02 — commit ef4fc5e' },
        { id: 'T006', title: 'تشغيل GATE-FAST وتقريره (E1) — 15 خلية (Google/Bing/DDG × S1–S5) + تحديث GATE-FAST إلى PASS + طلب اعتماد E1', owner: 'منفّذ الفرع أ', status: 'READY-ON-A03', statusNote: 'GATE-FAST ما زال PLANNED — لا جدول نتائج بعد (D-12 حاكم)' },
        { id: 'T007', title: 'B1: E2E موسّع (E2) — 5 محركات × متصفحان + S6/S7', owner: 'منفّذ الفرع ب', status: 'NOT-STARTED', statusNote: 'محجوب بتسلسل ح-5' },
        { id: 'T008', title: 'B2: مراجعة أمان (E3) — تدقيق 213 نمط @match على سياسة D-07', owner: 'منفّذ الفرع ب', status: 'NOT-STARTED', statusNote: 'محجوب بتسلسل ح-5' },
        { id: 'T009', title: 'B3: اختبار أداء (E4) — عتبات D-05 (100/200/50ms)', owner: 'منفّذ الفرع ب', status: 'NOT-STARTED', statusNote: 'محجوب بتسلسل ح-5' },
        { id: 'T010', title: 'B4+B5+الإغلاق (E5–E7) — انحدار + ديون + طلب VERIFIED', owner: 'منفّذ الفرع ب', status: 'NOT-STARTED', statusNote: '' },
      ],
    },
    {
      id: 'P07',
      title: 'التخطيط والحوكمة النهائية (Planning & governance) — سجل حاكم T000–T007 حصرًا',
      dir: 'docs/implementation/p07',
      registry: 'P07-TASK-REGISTRY.md',
      phaseStatus: 'ACTIVE — قرارات البطاقات بانتظار مالك المنتج (PD-05)',
      tasks: [
        { id: 'T000', title: 'إنشاء سجل P07 + بنية المرحلة (المطابقة مع خطة P07-PLAN-01)', owner: 'وكيل التنفيذ', status: 'COMPLETED', statusNote: '2026-12-04 (ضمن P07-T001)' },
        { id: 'T001', title: 'تسوية انحراف الترقيم واستعادة تعريفات EXEC-01 (E-01…E-08 + ح-1…ح-5)', owner: 'وكيل التنفيذ', status: 'COMPLETED', statusNote: '2026-12-04 — P06-G-EXEC-01-R.md + P07-HANDOVER-REMEDIATION.md' },
        { id: 'T002', title: 'استعادة «سجل T000–T016» (خطة P07-PLAN-01 — كانت محجوبة)', owner: 'وكيل التنفيذ', status: 'CLOSED-BY-REPLACEMENT', statusNote: 'مُغلقة بقرار إحلال 2026-12-04 — الفرضية كانت وهمية؛ السجل الحقيقي P06-G موجود سليمًا' },
        { id: 'T003', title: 'جرد حالة تنفيذ E-01…E-08', owner: 'وكيل التنفيذ', status: 'COMPLETED', statusNote: '2026-12-04 — P07-T003-INVENTORY-REPORT.md' },
        { id: 'T004', title: 'حكم إغلاق P06-G وما يُرحَّل إلى P07', owner: 'مالك المنتج', status: 'READY-ON-REVIEW', statusNote: 'حزمة الحكم حُقِّقت 2026-12-04 — البطاقات الست كلها PENDING، البت للمالك حصرًا (ح-2)' },
        { id: 'T005', title: 'إعادة تعريف المهام الجوهرية للمرحلة P07 (الفروعان A/B)', owner: 'وكيل التنفيذ', status: 'READY', statusNote: 'بانتظار اعتماد الخطة (A-P07-01) — المادة DRAFT' },
        { id: 'T006', title: 'تفعيل بوابة الفرع A', owner: 'مالك المنتج', status: 'BLOCKED-ON-E1', statusNote: 'شرط الفتح: E1 = PASS + اعتماد D-13 وA-03 (PD-03)' },
        { id: 'T007', title: 'تفعيل بوابة الفرع B', owner: 'مالك المنتج', status: 'BLOCKED-ON-VERIFIED', statusNote: 'شرط الفتح: P06 = VERIFIED (E1–E7) + اعتماد A-P07-03' },
      ],
    },
  ],

  // ─── قرارات P07 (من السجل §3) ───
  p07Decisions: [
    { id: 'PD-01', summary: 'إنشاء سجل P07 بنطاق T000–T007 وإلغاء فرضية «سجل T000–T016»', status: '✅ نُفِّذ 2026-12-04' },
    { id: 'PD-02', summary: 'الفجوات E-04/E-07/ح-4 تبقى معلنة — تسدها نسخة أصلية أو قرار إغلاق رسمي', status: '⏳ بانتظار المالك' },
    { id: 'PD-03', summary: 'فتح بوابة الفرع A مشروط حصريًا بـ: E1=PASS + D-13 + A-03 + A-P07-01 + A-P07-02', status: '⏳ مفعّل كشرط' },
    { id: 'PD-04', summary: 'حسم تبعية T006/A-03 بالدليل — READY-ON-A03 تبعية حقيقية (الخيار ب مرفوض بالدليل)', status: '✅ محسوم تحقيقيًا — التشغيل بانتظار المالك' },
    { id: 'PD-05', summary: 'بطاقات قرار غير موقعة (D-13 · A-P07-01 · تبعية تشغيل T006 · حسم الفجوات) — إصدار 2 مفصول', status: '⏳ بانتظار المالك' },
    { id: 'PD-06', summary: 'تصحيح إحالة D-13 غير الصالحة (T012/T013 → T008/T009) + قائمة فحص E1 ببوابة تأذين', status: '✅ توثيق منجز — القرار للمالك' },
    { id: 'PD-07', summary: 'جرد T003: E-07 قابلة لاستعادة جزئية (scripts/t006_report_v11.js :3) — الإغلاق الرسمي للمالك', status: '✅ جرد منجز — قرار E-07/E-04 للمالك' },
  ],

  // ─── جداول مطابقة الترقيم البديل (من السجلين §2 — لا يُحذف صامتًا) ───
  numberingMaps: {
    'P06-G (سجل §2)': [
      { asRecorded: '«T003» = بنية E2E/Playwright', mapsTo: 'T005 (بنية E2E والتحميل)' },
      { asRecorded: '«T005» = تشغيل GATE-FAST/E1', mapsTo: 'T006 (تشغيل GATE-FAST وتقريره)' },
      { asRecorded: '«T006 = 正式运行/E1/P07-A»', mapsTo: 'T006 = تشغيل GATE-FAST وتقريره — إذن P07-A نتيجة E1 — ملغى بموجب D-12' },
      { asRecorded: '«T006 = G-06 مالكو البنود»', mapsTo: 'ملغى بموجب D-12 — G-06 سدَّها T000' },
      { asRecorded: '«T006» = إبراز/تلوين النتائج', mapsTo: 'P06-T006-highlighting (نطاق P06 الأصلي لا P06-G)' },
      { asRecorded: 'T011–T016 ضمن سجل P06-G', mapsTo: 'لا وجود لها في سجل P06-G — T011/T012 من تسلسل P06 الأصلي' },
    ],
    'P07 (سجل §2)': [
      { asRecorded: '«P07-T000…T007» (خطة P07-PLAN-01)', mapsTo: 'التسلسل الحاكم لسجل P07 §1 — بانتظار الاعتماد الصريح A-P07-01' },
      { asRecorded: '«P07-T000…T014» (خطة الفرعين — DRAFT)', mapsTo: 'تصادم محتمل غير محسوم — يُعاد الترقيم بالإحلال الموثق عند اعتماد الخطة' },
      { asRecorded: '«P07-A» / «P07-B»', mapsTo: 'اسما الفرعين (A = توسيع المحركات، B = الواجهات) — T006/T007 بوابتهما' },
      { asRecorded: '«P07» في قرارات P03 (V-5 وFV-04)', mapsTo: 'ديون مرحَّلة تُستهلك عند فتح الفرعين' },
    ],
  },
};

// ─── عَدّ الحالات (Status counters) ───
export function countStatuses(tree = TASK_TREE) {
  const counts = {};
  for (const phase of tree.taskPhases) {
    for (const task of phase.tasks) {
      counts[task.status] = (counts[task.status] ?? 0) + 1;
    }
  }
  return counts;
}

// ─── رسم الشجرة (Tree printer) ───
export function renderTree(tree = TASK_TREE) {
  const lines = [];
  lines.push(`${tree.project} — شجرة المهام العامة (استخراج مرجعي ${tree.extracted})`);
  lines.push(`خط الأساس: ${tree.baseline}`);
  lines.push('');
  for (const phase of tree.taskPhases) {
    lines.push(`${phase.id} — ${phase.title}`);
    lines.push(`  الحالة: ${phase.phaseStatus}`);
    if (phase.registry) lines.push(`  السجل الحاكم: ${phase.dir}/${phase.registry}`);
    else if (phase.dir) lines.push(`  المجلد: ${phase.dir}/`);
    phase.tasks.forEach((task, i) => {
      const branch = i === phase.tasks.length - 1 ? '└── ' : '├── ';
      const note = task.statusNote ? ` — ${task.statusNote}` : '';
      const file = task.file ? ` (${task.file})` : '';
      const owner = task.owner ? ` [${task.owner}]` : '';
      lines.push(`  ${branch}${task.id}: ${task.title || task.label}${file}${owner} → ${task.status}${note}`);
    });
    lines.push('');
  }
  lines.push('قرارات P07 (السجل §3):');
  for (const d of tree.p07Decisions) lines.push(`  • ${d.id}: ${d.summary} → ${d.status}`);
  lines.push('');
  lines.push('العَدّ:' + ' ' + JSON.stringify(countStatuses(tree)));
  lines.push('');
  lines.push(tree.annotation);
  return lines.join('\n');
}

// CLI: node scripts/general-tree.js  →  يطبع الشجرة
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(renderTree());
}
