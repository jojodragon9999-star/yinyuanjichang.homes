/**
 * 匿名交互转化事件记录器（仅本地事件队列与可选外部采集钩子，绝不生成虚假统计）
 */
export type EventName =
  | 'brand_profile_view'
  | 'brand_compare'
  | 'coupon_copy'
  | 'budget_tool_use'
  | 'affiliate_click'
  | 'search_no_results';

export function trackEvent(name: EventName, payload: Record<string, string | number | boolean | null> = {}) {
  if (typeof window === 'undefined') return;
  try {
    const entry = {
      event: name,
      ts: new Date().toISOString(),
      path: window.location.pathname,
      ...payload
    };
    const w = window as any;
    w.__yyEvents = w.__yyEvents || [];
    if (w.__yyEvents.length < 200) {
      w.__yyEvents.push(entry);
    }
    if (typeof w.gtag === 'function') {
      w.gtag('event', name, payload);
    }
  } catch {
    // ignore storage errors
  }
}
