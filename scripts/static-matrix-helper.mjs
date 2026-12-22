import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateTwelveMonthBudget } from './calculator-core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

export const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/brands.json'), 'utf8'));
export const offers = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/offers.json'), 'utf8'));
export const coupons = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/coupons.json'), 'utf8'));
export const regions = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/regions.json'), 'utf8'));
export const clients = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/clients.json'), 'utf8'));

const CYCLE_CN = { monthly: '月付', quarterly: '季付', semiannual: '半年付', yearly: '年付', onetime: '一次性' };

export function fmtPrice(v) {
  return typeof v === 'number' ? `¥${v}` : '官网查看';
}

export function fmtPerGb(price, gb) {
  if (typeof price !== 'number' || typeof gb !== 'number' || gb <= 0) return '以官网为准';
  return `¥${(price / gb).toFixed(3)}/GB`;
}

export function renderTop33BrandsTable() {
  const header = '| 排名 | 品牌 | 线路类型（资料） | 月付起步 | 年付起步 | 一次性起步 | 流量倍率 | 客户端方式 | 优惠码 |\n|---:|---|---|---:|---:|---:|---|---|---|';
  const rows = brands.map((b) => {
    const tag = b.is_primary_partner ? '（主推）' : b.home_priority ? `（TOP ${b.home_priority}）` : '';
    const clientLbl = b.client_mode === 'exclusive_only' ? '专属客户端（无订阅）' : b.client_mode === 'exclusive_primary' ? '定制客户端' : '以官网说明为准';
    return `| #${b.display_rank} | [${b.name}](${b.url})${tag} | ${b.line_type} | ${fmtPrice(b.min_monthly_price)} | ${fmtPrice(b.min_yearly_price)} | ${fmtPrice(b.min_onetime_price)} | ${b.traffic_multiplier === 1 ? '全 1x' : b.traffic_multiplier_raw} | ${clientLbl} | ${b.coupon_code ? `\`${b.coupon_code}\`` : '—'} |`;
  });
  return [header, ...rows].join('\n');
}

export function renderCyclePlansTable(cycle, { includeCustom = false } = {}) {
  const list = offers
    .filter((o) => o.billing_cycle === cycle && (includeCustom || !o.is_custom) && typeof o.price_cny === 'number')
    .sort((a, b) => {
      if ((a.brand_rank ?? 999) !== (b.brand_rank ?? 999)) return (a.brand_rank ?? 999) - (b.brand_rank ?? 999);
      return a.price_cny - b.price_cny;
    });

  const header = cycle === 'onetime'
    ? '| 品牌排名 | 品牌 | 套餐名称 | 一次性标价 | 总流量 | 理论满额单价 | 2年分摊月均 | 接入与属性 |\n|---:|---|---|---:|---:|---:|---:|---|'
    : '| 品牌排名 | 品牌 | 套餐名称 | 标价 | 折合月均 | 每月流量 | 理论满额单价 | 客户端与属性 |\n|---:|---|---|---:|---:|---:|---:|---|';

  const rows = list.map((o) => {
    const clientTag = o.client_mode === 'exclusive_only' ? '专属端' : '常规/官网端';
    const lim = o.is_limited ? '·限时/限量' : o.is_custom ? '·定制' : '';
    if (cycle === 'onetime') {
      return `| #${o.brand_rank} | [${o.brand_name}](/brands/${o.brand_id}/) | ${o.plan_name} | **¥${o.price_cny}** | ${o.total_gb ? `${o.total_gb} GB` : '以官网为准'} | ${fmtPerGb(o.price_cny, o.total_gb)} | ¥${(o.price_cny / 24).toFixed(2)}/月 | ${clientTag}${lim} |`;
    }
    const div = cycle === 'yearly' ? 12 : cycle === 'semiannual' ? 6 : cycle === 'quarterly' ? 3 : 1;
    return `| #${o.brand_rank} | [${o.brand_name}](/brands/${o.brand_id}/) | ${o.plan_name} | **¥${o.price_cny}** | ¥${(o.price_cny / div).toFixed(2)}/月 | ${o.monthly_gb ? `${o.monthly_gb} GB/月` : '以官网为准'} | ${fmtPerGb(o.price_cny, o.total_gb)} | ${clientTag}${lim} |`;
  });
  return { count: list.length, markdown: [header, ...rows].join('\n') };
}

export function renderScenarioBudgetMatrix() {
  const scenarios = [
    { name: '极轻度查资料（30GB/月 × 12个月）', demands: Array(12).fill(30) },
    { name: '学生党在校（55GB/月 × 9个月，寒暑假停3月）', demands: [55, 0, 55, 55, 55, 55, 0, 0, 55, 55, 55, 55] },
    { name: '短期项目集中（100GB/月 × 3个月）', demands: [100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: '日常轻流媒体（100GB/月 × 12个月）', demands: Array(12).fill(100) },
    { name: '主流主力多设备（150GB/月 × 12个月）', demands: Array(12).fill(150) },
    { name: '中重度4K与AI办公（300GB/月 × 12个月）', demands: Array(12).fill(300) }
  ];

  const header = '| 消费场景（全年需求） | 客观最低总支出 Top 1 | 次优方案 Top 2 | 可信云（主推#1）同场景真实支出 | 差额与选型要点 |\n|---|---|---|---|---|';
  const rows = scenarios.map((sc) => {
    const all = calculateTwelveMonthBudget({ offers, monthlyDemandsGb: sc.demands });
    const kxy = calculateTwelveMonthBudget({ offers, monthlyDemandsGb: sc.demands, brandId: 'kexinyun' });
    const r1 = all.results[0];
    const r2 = all.results.find((x) => x.offer.brand_id !== r1?.offer.brand_id) || all.results[1];
    const rk = kxy.results[0];
    const f1 = r1 ? `${r1.offer.brand_name} ${r1.offer.plan_name}（**¥${r1.totalSpend}**）` : '—';
    const f2 = r2 ? `${r2.offer.brand_name} ${r2.offer.plan_name}（**¥${r2.totalSpend}**）` : '—';
    const fk = rk ? `${rk.offer.plan_name} × ${rk.purchaseCount}次 = **¥${rk.totalSpend}**` : '需选更高档';
    const diff = r1 && rk ? (rk.totalSpend <= r1.totalSpend ? '可信云已达同档最优区间' : `差额 ¥${(rk.totalSpend - r1.totalSpend).toFixed(2)}，换取全 IEPL + 1倍倍率 + 不限设备`) : '按峰值选档';
    return `| ${sc.name} | ${f1} | ${f2} | ${fk} | ${diff} |`;
  });
  return [header, ...rows].join('\n');
}

export function renderCouponsStaticTable() {
  const header = '| 排名 | 品牌 | 优惠码 | 折扣力度 | 适用限制与年付排除 | 入门月付折后首月估算 |\n|---:|---|---|---|---|---|';
  const rows = coupons.map((c) => {
    const b = brands.find((x) => x.brand_id === c.brand_id);
    const rank = b ? `#${b.display_rank}` : '—';
    let discRate = null;
    if (/7折/.test(c.discount_text)) discRate = 0.7;
    else if (/8折/.test(c.discount_text)) discRate = 0.8;
    else if (/9折/.test(c.discount_text)) discRate = 0.9;
    const est = b?.min_monthly_price && discRate
      ? `原 ¥${b.min_monthly_price} → 首月约 **¥${(b.min_monthly_price * discRate).toFixed(2)}**`
      : b?.min_monthly_price ? `原 ¥${b.min_monthly_price}（折扣以结账页为准）` : '以官网为准';
    return `| ${rank} | [${c.brand_name}](/brands/${c.brand_id}/) | ${c.code ? `\`${c.code}\`` : '官网查看'} | ${c.discount_text} | ${c.exclusions} | ${est} |`;
  });
  return [header, ...rows].join('\n');
}

export function renderTop5DeepComparisonTable() {
  const top5 = brands.slice(0, 5);
  const header = '| 核对维度 | ' + top5.map((b) => `#${b.display_rank} [${b.name}](${b.url})${b.is_primary_partner ? '（主推）' : ''}`).join(' | ') + ' |\n|---|' + top5.map(() => '---').join('|') + '|';
  const row = (label, fn) => `| **${label}** | ` + top5.map(fn).join(' | ') + ' |';
  return [
    header,
    row('月付起步（价/量）', (b) => {
      const m = offers.filter((o) => o.brand_id === b.brand_id && o.billing_cycle === 'monthly' && !o.is_custom).sort((x, y) => x.price_cny - y.price_cny)[0];
      return m ? `**¥${m.price_cny}** / ${m.monthly_gb}GB` : '官网查看';
    }),
    row('入门满额单价', (b) => {
      const m = offers.filter((o) => o.brand_id === b.brand_id && o.billing_cycle === 'monthly' && !o.is_custom).sort((x, y) => x.price_cny - y.price_cny)[0];
      return m ? fmtPerGb(m.price_cny, m.monthly_gb) : '以官网为准';
    }),
    row('轻度年付小包', (b) => {
      const y = offers.filter((o) => o.brand_id === b.brand_id && o.billing_cycle === 'yearly' && !o.is_custom).sort((x, y2) => x.price_cny - y2.price_cny)[0];
      return y ? `¥${y.price_cny} / ${y.monthly_gb || '约70'}GB·月` : '以官网商店页为准';
    }),
    row('一次性流量包起步', (b) => {
      const t = offers.filter((o) => o.brand_id === b.brand_id && o.billing_cycle === 'onetime' && !o.is_custom).sort((x, y) => x.price_cny - y.price_cny)[0];
      return t ? `¥${t.price_cny} / ${t.total_gb}GB` : '无/官网查看';
    }),
    row('线路类型', (b) => b.line_type),
    row('流量倍率', (b) => b.traffic_multiplier === 1 ? '全节点 1x' : b.traffic_multiplier_raw),
    row('客户端模式', (b) => b.client_mode === 'exclusive_only' ? '仅专属客户端' : b.client_support),
    row('优惠码', (b) => b.coupon_code ? `\`${b.coupon_code}\`（${b.coupon_summary || '结账核对'}）` : '—')
  ].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log('Top33 chars:', renderTop33BrandsTable().length);
  console.log('Monthly rows:', renderCyclePlansTable('monthly').count);
  console.log('Yearly rows:', renderCyclePlansTable('yearly').count);
  console.log('Onetime rows:', renderCyclePlansTable('onetime').count);
  console.log('Scenario matrix:\n', renderScenarioBudgetMatrix());
}
