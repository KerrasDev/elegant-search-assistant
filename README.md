# Elegant Search Assistant

**Elegant Search Assistant** — a Chromium (Manifest V3) browser extension for fast switching between search engines, with redirect unwrapping and result filtering. It is the functional successor to the *Google & Baidu Switcher* userscript.

- **Language:** TypeScript (strict mode, zero runtime dependencies)
- **Build:** esbuild (`npm run build`) · Tests: unified smoke runner (`npm test`) + Playwright E2E (`npm run test:e2e`)

## Status

| Item | Value |
|---|---|
| Current phase | **P07 — planning & governance** (branch implementation not yet authorized) |
| Test baseline | `429 PASS / 0 FAIL — 15 suites — 2026-12-03 — commit 365a224 — after rebuilding dist/.` |
| Governance | Phase registries and decision cards under `docs/implementation/` |

## Repository layout

```
src/        TypeScript source (application / browser / domain / infrastructure / shared)
docs/       Phase documentation: analysis, architecture, design, implementation, prompts
scripts/    Build, smoke tests, E2E scenarios, report generators
reference/  Original userscript and wiki references
```

## Governance highlights (P07)

- `docs/implementation/p07/P07-TASK-REGISTRY.md` — governing task registry (P07-T000–T007)
- `docs/implementation/p07/P07-DECISION-CARDS.md` — product-owner decision cards (all unsigned, PENDING)
- `docs/implementation/p07/P07-E1-EXECUTION-CHECKLIST.md` — controlled E1 evidence-collection path
- `docs/implementation/p07/P07-FINAL-GOVERNANCE-REPORT.md` — final governance report
- `docs/implementation/p06-g/P06-G-TASK-REGISTRY.md` — P06-G registry (T000–T010, authoritative)

> Evidence collection does not constitute approval, and approval of evidence does not automatically authorize implementation unless every required branch-opening condition is satisfied.

---

# المساعد الأنيق للبحث (نسخة عربية موجزة)

امتداد متصفح Chromium (Manifest V3) لتبديل سريع بين محركات البحث مع فك التوجيه وفلاتر النتائج — وريث وظائف «Google & Baidu Switcher».

| البند | القيمة |
|---|---|
| اللغة | TypeScript (وضع صارم — بلا اعتماديات تشغيل) |
| البناء | esbuild · فحوص دخان موحدة + E2E عبر Playwright |
| خط الأساس المعتمد | `429 ✓ / 0 ✗ — 15 جناحًا — 2026-12-03 — commit 365a224 — بعد إعادة بناء dist/` |
| المرحلة الحالية | **P07 — تخطيط وحوكمة** (لا تنفيذ فروع مصرح به بعد) |

الوثائق الحوكمية (سجلات المراحل وبطاقات القرارات) في `docs/implementation/`.
