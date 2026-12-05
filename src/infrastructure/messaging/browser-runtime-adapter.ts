/**
 * محول المراسلة — BrowserRuntimeAdapter (infrastructure).
 * المرجع: p03-module-contracts §1.14 + messaging-security §3.A.
 *
 * يغلف واجهة runtime (تُحقن من Composition Root — T006) ويستنتج سياق المرسل
 * من بنية المتصفح حصرًا: sender.tab → content script، صفحات الإضافة المعروفة
 * → popup/options، غير ذلك → null (المستقبِل يرفض المجهول).
 * أسماء الصفحات من خطة manifest (P04U-T002): popup.html / options.html.
 */

import type { RuntimePort, RuntimeSenderInfo } from "../../application/ports/runtime-port.ts";

/** السطح الدنيا لواجهة runtime — بلا أي مرجع عالمي (قابلية الاختبار في Node). */
export interface RuntimeNamespaceLike {
  sendMessage(message: unknown): Promise<unknown>;
  onMessage: {
    addListener(cb: (message: unknown, sender: RawRuntimeSender) => unknown): void;
    removeListener(cb: (message: unknown, sender: RawRuntimeSender) => unknown): void;
  };
}

/** مرسل خام كما يوفره المتصفح — security §3.A: ما يوفره المتصفح فقط. */
export interface RawRuntimeSender {
  readonly tab?: { readonly id?: number } | undefined;
  readonly url?: string | undefined;
}

export interface BrowserRuntimeAdapterOptions {
  readonly runtime: RuntimeNamespaceLike;
}

/**
 * استنتاج سياق المرسل من البنية — الترتيب حاسم:
 * content script يملك sender.tab دائمًا؛ صفحات الإضافة (popup/options) لا تملكه.
 */
export function inferSenderContext(sender: RawRuntimeSender): RuntimeSenderInfo["context"] {
  if (typeof sender.tab?.id === "number") return "content-script";
  const url = sender.url ?? "";
  if (url.endsWith("/popup.html")) return "popup";
  if (url.endsWith("/options.html")) return "options";
  return null;
}

export class BrowserRuntimeAdapter implements RuntimePort {
  private readonly runtime: RuntimeNamespaceLike;

  constructor(opts: BrowserRuntimeAdapterOptions) {
    this.runtime = opts.runtime;
  }

  async sendMessage(message: unknown): Promise<unknown> {
    // رفض "لا مستقبِل" ينتشر كما هو — المُرسل يلفه في E_INTERNAL
    return await this.runtime.sendMessage(message);
  }

  onMessage(listener: (msg: unknown, sender: RuntimeSenderInfo) => Promise<unknown>): () => void {
    const wrapped = (message: unknown, sender: RawRuntimeSender): Promise<unknown> => {
      const info: RuntimeSenderInfo = {
        context: inferSenderContext(sender),
        tabId: typeof sender.tab?.id === "number" ? sender.tab.id : null,
        url: sender.url ?? null,
      };
      return Promise.resolve(listener(message, info));
    };
    this.runtime.onMessage.addListener(wrapped);
    return () => this.runtime.onMessage.removeListener(wrapped);
  }
}
