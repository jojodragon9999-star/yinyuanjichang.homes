/**
 * 一元机场 — 消费决策工具核心计算引擎（纯函数、无隐蔽商业加权）
 * 统一 TB 口径：1 TB = 1000 GB（十进制标准，与样本中 1000GB/1TB 档位一致）
 */

export const BILLING_CYCLE_ORDER = ['monthly', 'quarterly', 'semiannual', 'yearly', 'onetime'];

export const BILLING_CYCLE_LABELS = {
  monthly: '月付',
  quarterly: '季付',
  semiannual: '半年付',
  yearly: '年付',
  onetime: '一次性'
};

export const CYCLE_MONTHS = {
  monthly: 1,
  quarterly: 3,
  semiannual: 6,
  yearly: 12,
  onetime: null
};

/**
 * 1. 十二个月实际预算计算器
 * 规则：
 * - 月付：仅在月需求 > 0 的月份购买（按需购买次数）
 * - 季付：按连续3个月覆盖（使用贪心最小覆盖窗口，中间停用月仍计入已购连续3个月窗口）
 * - 半年付：按连续6个月覆盖（中间停用月仍计入已购连续6个月窗口）
 * - 年付：覆盖连续12个月（只要总需求 > 0 即购买 1 次）
 * - 所有周期套餐每月额度必须 >= 需求最高的单月流量
 * - 一次性流量包：仅在单包总量 >= 12个月总需求时判定单包可覆盖；未确认叠加规则时不假定可重复叠加
 */
export function calculateTwelveMonthBudget({
  offers,
  monthlyDemandsGb, // length 12 array of numbers >= 0
  maxSinglePayment = null,
  brandId = 'all',
  billingCycle = 'all',
  includeUnverified = false
}) {
  const demands = Array.from({ length: 12 }, (_, i) => Math.max(0, Number(monthlyDemandsGb[i] || 0)));
  const activeMonths = demands.map((v, idx) => (v > 0 ? idx : -1)).filter((idx) => idx >= 0);
  const activeMonthCount = activeMonths.length;
  const totalDemandGb = demands.reduce((a, b) => a + b, 0);
  const peakMonthGb = Math.max(0, ...demands);

  const results = [];

  for (const offer of offers) {
    if (offer.is_custom) continue;
    if (!includeUnverified && offer.verification_status === 'needs_verification') continue;
    if (brandId !== 'all' && offer.brand_id !== brandId) continue;
    if (billingCycle !== 'all' && offer.billing_cycle !== billingCycle) continue;
    if (typeof offer.price_cny !== 'number' || offer.price_cny <= 0) continue;
    if (maxSinglePayment !== null && maxSinglePayment > 0 && offer.price_cny > maxSinglePayment) continue;

    if (totalDemandGb === 0) {
      results.push({
        offer,
        eligible: true,
        totalSpend: 0,
        purchaseCount: 0,
        singlePayment: offer.price_cny,
        monthlyQuotaGb: offer.monthly_gb,
        coveredQuotaGb: 0,
        unusedQuotaGb: 0,
        effectivePerGb: null,
        effectiveMonthlyAvg: 0,
        conditions: offer.conditions || '',
        riskWarning: buildRiskWarning(offer)
      });
      continue;
    }

    if (offer.billing_cycle === 'onetime') {
      const totalQuota = offer.total_gb;
      if (typeof totalQuota !== 'number' || totalQuota <= 0) continue;
      // 无法确认叠加规则时不假定可以重复叠加
      if (totalQuota < totalDemandGb) continue;
      const purchaseCount = 1;
      const totalSpend = round2(offer.price_cny);
      const unusedQuotaGb = round2(totalQuota - totalDemandGb);
      results.push({
        offer,
        eligible: true,
        totalSpend,
        purchaseCount,
        singlePayment: offer.price_cny,
        monthlyQuotaGb: null,
        totalQuotaGb: totalQuota,
        coveredQuotaGb: totalQuota,
        unusedQuotaGb,
        utilizationRate: round2((totalDemandGb / totalQuota) * 100),
        effectivePerGb: round3(totalSpend / totalDemandGb),
        effectiveMonthlyAvg: activeMonthCount > 0 ? round2(totalSpend / activeMonthCount) : totalSpend,
        conditions: offer.conditions || '一次性购买，未核实叠加规则时按单包独立使用测算',
        riskWarning: buildRiskWarning(offer)
      });
    } else {
      const monthlyQuota = offer.monthly_gb;
      if (typeof monthlyQuota !== 'number' || monthlyQuota < peakMonthGb) continue;

      const windowLen = CYCLE_MONTHS[offer.billing_cycle] || 1;
      let purchaseCount = 0;
      if (windowLen === 1) {
        purchaseCount = activeMonthCount;
      } else if (windowLen === 12) {
        purchaseCount = activeMonthCount > 0 ? 1 : 0;
      } else {
        // 连续窗口最小覆盖（贪心法：从第一个有需求的月份起覆盖 windowLen 个连续月份）
        let cursor = 0;
        while (cursor < 12) {
          if (demands[cursor] > 0) {
            purchaseCount += 1;
            cursor += windowLen;
          } else {
            cursor += 1;
          }
        }
      }

      const coveredMonths = purchaseCount * windowLen;
      const coveredQuotaGb = round2(coveredMonths * monthlyQuota);
      const totalSpend = round2(purchaseCount * offer.price_cny);
      const unusedQuotaGb = round2(Math.max(0, coveredQuotaGb - totalDemandGb));

      results.push({
        offer,
        eligible: true,
        totalSpend,
        purchaseCount,
        singlePayment: offer.price_cny,
        monthlyQuotaGb: monthlyQuota,
        totalQuotaGb: coveredQuotaGb,
        coveredMonths,
        coveredQuotaGb,
        unusedQuotaGb,
        utilizationRate: coveredQuotaGb > 0 ? round2((totalDemandGb / coveredQuotaGb) * 100) : 0,
        effectivePerGb: totalDemandGb > 0 ? round3(totalSpend / totalDemandGb) : null,
        effectiveMonthlyAvg: activeMonthCount > 0 ? round2(totalSpend / activeMonthCount) : 0,
        conditions: offer.conditions || `${BILLING_CYCLE_LABELS[offer.billing_cycle]}连续覆盖${windowLen}个月`,
        riskWarning: buildRiskWarning(offer)
      });
    }
  }

  // 纯客观排序：按预计12个月总支出升序，同价按单次付款升序，再按流量降序（绝无商业权重）
  results.sort((a, b) => {
    if (a.totalSpend !== b.totalSpend) return a.totalSpend - b.totalSpend;
    if (a.singlePayment !== b.singlePayment) return a.singlePayment - b.singlePayment;
    return (b.coveredQuotaGb || 0) - (a.coveredQuotaGb || 0);
  });

  return {
    summary: {
      activeMonthCount,
      totalDemandGb: round2(totalDemandGb),
      peakMonthGb: round2(peakMonthGb),
      matchedCount: results.length
    },
    results
  };
}

function buildRiskWarning(offer) {
  const warnings = [];
  if (offer.billing_cycle === 'yearly') warnings.push('年付需一次性预付全年费用，存在服务变动或中途停用沉没成本');
  if (offer.billing_cycle === 'onetime') warnings.push('一次性流量包虽标称长期有效，但受限于运营周期与手动重置规则');
  if (offer.is_limited) warnings.push('资料标注为限时或限量套餐，库存与续费口径可能变化');
  if (offer.client_mode === 'exclusive_only') warnings.push('资料标注仅支持专属客户端，不提供第三方订阅链接');
  return warnings.length ? warnings.join('；') : '购买前请核对实时价格、刷新周期与客户端支持';
}

/**
 * 2. 实际流量计算器（明确单位与估算基准）
 * 估算基准：
 * - 1080P 流媒体（YouTube/Netflix 等）：约 1.5 GB / 小时
 * - 4K 超清流媒体：约 5.5 GB / 小时
 * - 网页浏览 / 文档 / AI 对话（ChatGPT/Claude）：约 0.12 GB / 小时
 * - 社交短视频（TikTok / Instagram）：约 0.85 GB / 小时
 * - 软件更新 / 云同步 / 下载冗余：按用户输入的 GB/月直接计入
 */
export function calculateTrafficDemand({
  hdVideoHoursPerDay = 1,
  uhdVideoHoursPerDay = 0,
  webAiHoursPerDay = 2,
  shortVideoHoursPerDay = 0.5,
  extraDownloadGbPerMonth = 10,
  deviceCount = 1,
  multiplier = 1,
  daysPerMonth = 30
}) {
  const hdGb = hdVideoHoursPerDay * 1.5 * daysPerMonth;
  const uhdGb = uhdVideoHoursPerDay * 5.5 * daysPerMonth;
  const webAiGb = webAiHoursPerDay * 0.12 * daysPerMonth;
  const shortVideoGb = shortVideoHoursPerDay * 0.85 * daysPerMonth;
  const baseSingleDeviceGb = hdGb + uhdGb + webAiGb + shortVideoGb + extraDownloadGbPerMonth;
  // 多设备并发系数：第1台100%，每增加1台按 0.35 系数叠加共享背景与交替流量，避免机械线性翻倍
  const deviceFactor = 1 + Math.max(0, deviceCount - 1) * 0.35;
  const rawTrafficGb = baseSingleDeviceGb * deviceFactor;
  const billedTrafficGb = rawTrafficGb * Math.max(0.1, multiplier);
  const recommendedQuotaGb = Math.ceil((billedTrafficGb * 1.2) / 10) * 10; // 预留20%冗余

  return {
    breakdown: {
      hdVideoGb: round2(hdGb),
      uhdVideoGb: round2(uhdGb),
      webAiGb: round2(webAiGb),
      shortVideoGb: round2(shortVideoGb),
      extraDownloadGb: round2(extraDownloadGbPerMonth)
    },
    deviceFactor: round2(deviceFactor),
    rawTrafficGb: round2(rawTrafficGb),
    billedTrafficGb: round2(billedTrafficGb),
    recommendedQuotaGb,
    assumptions: [
      '1080P流媒体按 1.5 GB/小时估算（约 3.4 Mbps 码率）',
      '4K流媒体按 5.5 GB/小时估算（约 12.5 Mbps 码率）',
      '网页浏览与AI对话按 0.12 GB/小时估算',
      '短视频按 0.85 GB/小时估算',
      '多设备按第1台100%、每增1台额外+35%估算共享使用场景，实际视并发时长而定',
      '建议选购额度预留20%峰值缓冲'
    ]
  };
}

/**
 * 3. 月付与年付临界点计算器（同时校验月流量是否满足）
 */
export function calculateMonthlyVsYearlyBreakeven({
  monthlyPrice,
  monthlyQuotaGb,
  yearlyPrice,
  yearlyMonthlyQuotaGb,
  userPeakMonthlyGb
}) {
  const monthlyMeetsDemand = monthlyQuotaGb >= userPeakMonthlyGb;
  const yearlyMeetsDemand = yearlyMonthlyQuotaGb >= userPeakMonthlyGb;
  const exactBreakevenMonths = monthlyPrice > 0 ? yearlyPrice / monthlyPrice : null;
  const minMonthsYearlyCheaper = exactBreakevenMonths !== null ? Math.floor(exactBreakevenMonths) + 1 : null;

  const curve = Array.from({ length: 12 }, (_, idx) => {
    const months = idx + 1;
    return {
      months,
      monthlyTotal: round2(months * monthlyPrice),
      yearlyTotal: round2(yearlyPrice),
      savingsIfYearly: round2(months * monthlyPrice - yearlyPrice)
    };
  });

  let verdict = '';
  if (!yearlyMeetsDemand && monthlyMeetsDemand) {
    verdict = `年付每月额度（${yearlyMonthlyQuotaGb}GB）低于你的峰值月需求（${userPeakMonthlyGb}GB），即便年付标价更低也不满足使用条件，建议选择月付或更高档位。`;
  } else if (!yearlyMeetsDemand && !monthlyMeetsDemand) {
    verdict = `两款套餐每月额度均低于你的峰值月需求（${userPeakMonthlyGb}GB），请先上调套餐档位再比较。`;
  } else if (exactBreakevenMonths !== null) {
    if (minMonthsYearlyCheaper > 12) {
      verdict = `即使全年12个月都购买月付（¥${round2(12 * monthlyPrice)}），仍不高于年付总价（¥${yearlyPrice}），按月付更划算且无预付风险。`;
    } else {
      verdict = `在双方月流量均满足的前提下，临界点为 ${round2(exactBreakevenMonths)} 个月。全年实际使用 ≥ ${minMonthsYearlyCheaper} 个月时年付总支出更低；若仅使用 ≤ ${Math.floor(exactBreakevenMonths)} 个月，按需月付更省钱。`;
    }
  }

  return {
    monthlyMeetsDemand,
    yearlyMeetsDemand,
    exactBreakevenMonths: exactBreakevenMonths !== null ? round2(exactBreakevenMonths) : null,
    minMonthsYearlyCheaper,
    yearlyEffectiveMonthlyPrice: round2(yearlyPrice / 12),
    curve,
    verdict
  };
}

/**
 * 4. 每GB成本计算器（同时提供理论满额单价与实际用量单价）
 */
export function calculatePerGbCost({
  priceCny,
  billingCycle,
  monthlyQuotaGb,
  totalQuotaGb,
  actualMonthlyUseGb,
  actualUseMonths = 12,
  multiplier = 1
}) {
  const effectiveMultiplier = Math.max(0.1, Number(multiplier) || 1);
  let theoreticalTotalGb = 0;
  let actualConsumedGb = 0;
  let totalPeriodCost = Number(priceCny) || 0;

  if (billingCycle === 'onetime') {
    theoreticalTotalGb = Number(totalQuotaGb) || 0;
    const rawTotalNeed = (Number(actualMonthlyUseGb) || 0) * Math.max(1, Number(actualUseMonths) || 1);
    actualConsumedGb = Math.min(theoreticalTotalGb, rawTotalNeed * effectiveMultiplier);
  } else {
    const months = CYCLE_MONTHS[billingCycle] || 1;
    theoreticalTotalGb = (Number(monthlyQuotaGb) || 0) * months;
    const activeMonthsInCycle = Math.min(months, Math.max(0, Number(actualUseMonths) || months));
    const cappedMonthlyUse = Math.min(Number(monthlyQuotaGb) || 0, (Number(actualMonthlyUseGb) || 0) * effectiveMultiplier);
    actualConsumedGb = cappedMonthlyUse * activeMonthsInCycle;
  }

  const theoreticalPerGb = theoreticalTotalGb > 0 ? round3(totalPeriodCost / theoreticalTotalGb) : null;
  const actualPerGb = actualConsumedGb > 0 ? round3(totalPeriodCost / actualConsumedGb) : null;
  const utilizationRate = theoreticalTotalGb > 0 ? round2((actualConsumedGb / theoreticalTotalGb) * 100) : 0;
  const wastedQuotaGb = round2(Math.max(0, theoreticalTotalGb - actualConsumedGb));
  const wastedValueCny = theoreticalTotalGb > 0 ? round2((wastedQuotaGb / theoreticalTotalGb) * totalPeriodCost) : 0;

  return {
    totalPeriodCost: round2(totalPeriodCost),
    theoreticalTotalGb: round2(theoreticalTotalGb),
    actualConsumedGb: round2(actualConsumedGb),
    theoreticalPerGb,
    actualPerGb,
    utilizationRate,
    wastedQuotaGb,
    wastedValueCny
  };
}

export function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function round3(n) {
  return Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
}
