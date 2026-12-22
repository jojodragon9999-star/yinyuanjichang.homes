<script setup lang="ts">
import { computed } from 'vue';
import { brands, offers } from '../data-loader';

const props = withDefaults(
  defineProps<{
    chart?: 'monthly_dist' | 'yearly_dist' | 'per_gb_top' | 'client_mode' | 'intermittent_cost';
  }>(),
  { chart: 'monthly_dist' }
);

// 1. 常规可比较月付套餐价格分布（排除定制与以官网为准）
const monthlyBuckets = computed(() => {
  const std = offers.filter((o) => o.billing_cycle === 'monthly' && !o.is_custom && o.verification_status !== 'needs_verification' && typeof o.price_cny === 'number');
  const defs = [
    { label: '¥15以下', min: 0, max: 14.99, color: '#049E88' },
    { label: '¥15 - ¥25', min: 15, max: 25, color: '#235FEB' },
    { label: '¥26 - ¥50', min: 25.01, max: 50, color: '#4E7FF2' },
    { label: '¥51 - ¥100', min: 50.01, max: 100, color: '#8153ED' },
    { label: '¥100以上', min: 100.01, max: 9999, color: '#EC8622' }
  ];
  const rows = defs.map((d) => ({
    ...d,
    count: std.filter((o) => o.price_cny >= d.min && o.price_cny <= d.max).length
  }));
  return { total: std.length, max: Math.max(1, ...rows.map((r) => r.count)), rows };
});

// 2. 年付小包价格区间分布
const yearlyBuckets = computed(() => {
  const std = offers.filter((o) => o.billing_cycle === 'yearly' && !o.is_custom && o.verification_status !== 'needs_verification' && typeof o.price_cny === 'number');
  const defs = [
    { label: '¥79 - ¥90/年', min: 0, max: 90, color: '#049E88' },
    { label: '¥91 - ¥100/年', min: 90.01, max: 100, color: '#235FEB' },
    { label: '¥101 - ¥150/年', min: 100.01, max: 150, color: '#8153ED' },
    { label: '¥150以上/年', min: 150.01, max: 9999, color: '#EC8622' }
  ];
  const rows = defs.map((d) => ({
    ...d,
    count: std.filter((o) => o.price_cny >= d.min && o.price_cny <= d.max).length
  }));
  return { total: std.length, max: Math.max(1, ...rows.map((r) => r.count)), rows };
});

// 3. 入门月付（≤¥27，100GB以上）满额每GB成本横向对照（前10名）
const perGbEntryTop = computed(() => {
  const list = offers
    .filter((o) => o.billing_cycle === 'monthly' && !o.is_custom && o.verification_status !== 'needs_verification' && o.price_cny <= 27 && o.monthly_gb >= 100)
    .map((o) => ({
      label: `${o.brand_name}·${o.plan_name}`,
      price: o.price_cny,
      gb: o.monthly_gb,
      perGb: Number((o.price_cny / o.monthly_gb).toFixed(3))
    }))
    .sort((a, b) => a.perGb - b.perGb)
    .slice(0, 10);
  const max = Math.max(0.25, ...list.map((x) => x.perGb));
  return { total: list.length, max, rows: list };
});

// 4. 33家品牌客户端接入方式统计
const clientStats = computed(() => {
  const excl = brands.filter((b) => b.client_mode === 'exclusive_only').length;
  const prim = brands.filter((b) => b.client_mode === 'exclusive_primary').length;
  const unv = brands.filter((b) => b.client_mode === 'unverified').length;
  const rows = [
    { label: '明确仅专属客户端（无通用订阅）', count: excl, color: '#EC8622' },
    { label: '主打定制/专属客户端', count: prim, color: '#8153ED' },
    { label: '标准/官网客户端方式', count: unv, color: '#235FEB' }
  ];
  return { total: brands.length, max: Math.max(1, ...rows.map((r) => r.count)), rows };
});

// 5. 间歇使用12个月总支出对比（真实可信云算例：基础版¥20/150G vs 年付小礼包¥96/60G）
const intermittentRows = [
  { label: '仅用3个月（≤60GB/月）', monthlyCost: 60, yearlyCost: 96, winner: '按需月付省 ¥36' },
  { label: '用4个月（≤60GB/月）', monthlyCost: 80, yearlyCost: 96, winner: '按需月付省 ¥16' },
  { label: '用5个月（≤60GB/月）', monthlyCost: 100, yearlyCost: 96, winner: '年付小包省 ¥4' },
  { label: '学生9个月（寒暑假停3月）', monthlyCost: 180, yearlyCost: 96, winner: '年付小包省 ¥84' },
  { label: '全年12个月（≤60GB/月）', monthlyCost: 240, yearlyCost: 96, winner: '年付小包省 ¥144' }
];
</script>

<template>
  <figure class="yy-chart-card">
    <template v-if="chart === 'monthly_dist'">
      <figcaption class="yy-chart-title">常规月付套餐价格区间分布（样本 n = {{ monthlyBuckets.total }}）</figcaption>
      <svg class="yy-svg" viewBox="0 0 640 215" role="img" aria-label="常规月付套餐价格分布柱状图">
        <g v-for="(r, i) in monthlyBuckets.rows" :key="r.label" :transform="`translate(0, ${18 + i * 38})`">
          <text x="0" y="18" class="yy-svg-lbl">{{ r.label }}</text>
          <rect x="112" y="4" :width="Math.max(8, (r.count / monthlyBuckets.max) * 430)" height="22" rx="6" :fill="r.color" />
          <text :x="120 + Math.max(8, (r.count / monthlyBuckets.max) * 430)" y="19" class="yy-svg-val">{{ r.count }} 款 ({{ Math.round((r.count / monthlyBuckets.total) * 100) }}%)</text>
        </g>
      </svg>
      <p class="yy-chart-note">
        <strong>结论：</strong>样本中无经过核实的“¥1/月”常规月付套餐，入门月付高度集中在 <strong>¥15–¥25/月</strong> 区间。
        统计日期：2026-12-21；口径：排除企业定制档位；来源：<code>data/offers.json</code>。
      </p>
      <details class="yy-chart-table-det">
        <summary>查看对应静态数据表</summary>
        <div class="yy-table-wrap">
          <table class="yy-table">
            <thead><tr><th>价格区间</th><th>套餐数量</th><th>占比</th></tr></thead>
            <tbody>
              <tr v-for="r in monthlyBuckets.rows" :key="r.label">
                <td>{{ r.label }}</td><td>{{ r.count }}</td><td>{{ ((r.count / monthlyBuckets.total) * 100).toFixed(1) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>

    <template v-else-if="chart === 'yearly_dist'">
      <figcaption class="yy-chart-title">年付套餐价格区间分布（样本 n = {{ yearlyBuckets.total }}）</figcaption>
      <svg class="yy-svg" viewBox="0 0 640 175" role="img" aria-label="年付套餐价格分布柱状图">
        <g v-for="(r, i) in yearlyBuckets.rows" :key="r.label" :transform="`translate(0, ${16 + i * 38})`">
          <text x="0" y="18" class="yy-svg-lbl">{{ r.label }}</text>
          <rect x="128" y="4" :width="Math.max(8, (r.count / yearlyBuckets.max) * 410)" height="22" rx="6" :fill="r.color" />
          <text :x="136 + Math.max(8, (r.count / yearlyBuckets.max) * 410)" y="19" class="yy-svg-val">{{ r.count }} 款</text>
        </g>
      </svg>
      <p class="yy-chart-note">
        <strong>结论：</strong>绝大多数轻度年付小包定价集中在 <strong>¥79–¥100/年</strong>（折合 ¥6.58–¥8.33/月），每月额度通常为 40GB–70GB。统计日期：2026-12-21。
      </p>
      <details class="yy-chart-table-det">
        <summary>查看对应静态数据表</summary>
        <div class="yy-table-wrap">
          <table class="yy-table">
            <thead><tr><th>年付区间</th><th>套餐数量</th></tr></thead>
            <tbody>
              <tr v-for="r in yearlyBuckets.rows" :key="r.label"><td>{{ r.label }}</td><td>{{ r.count }}</td></tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>

    <template v-else-if="chart === 'per_gb_top'">
      <figcaption class="yy-chart-title">入门月付（≤¥27且≥100GB）满额单GB成本对比（前10款）</figcaption>
      <svg class="yy-svg" viewBox="0 0 660 350" role="img" aria-label="入门月付每GB成本横向柱状图">
        <g v-for="(r, i) in perGbEntryTop.rows" :key="r.label" :transform="`translate(0, ${14 + i * 33})`">
          <text x="0" y="17" class="yy-svg-lbl">{{ r.label.slice(0, 14) }}</text>
          <rect x="178" y="4" :width="Math.max(12, (r.perGb / perGbEntryTop.max) * 320)" height="20" rx="5" :fill="i < 3 ? '#049E88' : '#235FEB'" />
          <text :x="186 + Math.max(12, (r.perGb / perGbEntryTop.max) * 320)" y="18" class="yy-svg-val">¥{{ r.perGb }}/GB (¥{{ r.price }}/{{ r.gb }}G)</text>
        </g>
      </svg>
      <p class="yy-chart-note">
        <strong>结论：</strong>入门月付理论满额单价区间为 ¥0.133–¥0.180/GB；但若实际月用量仅 40GB，实际单GB成本会升至 ¥0.37–¥0.63/GB。统计日期：2026-12-21，排除企业定制档。
      </p>
      <details class="yy-chart-table-det">
        <summary>查看对应静态数据表</summary>
        <div class="yy-table-wrap">
          <table class="yy-table">
            <thead><tr><th>品牌与套餐</th><th>月价</th><th>月流量</th><th>理论满额单价</th></tr></thead>
            <tbody>
              <tr v-for="r in perGbEntryTop.rows" :key="r.label">
                <td>{{ r.label }}</td><td>¥{{ r.price }}</td><td>{{ r.gb }} GB</td><td>¥{{ r.perGb }}/GB</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>

    <template v-else-if="chart === 'client_mode'">
      <figcaption class="yy-chart-title">33家样本品牌客户端接入方式分布（样本 n = {{ clientStats.total }}）</figcaption>
      <svg class="yy-svg" viewBox="0 0 640 140" role="img" aria-label="33家品牌客户端接入方式统计">
        <g v-for="(r, i) in clientStats.rows" :key="r.label" :transform="`translate(0, ${16 + i * 38})`">
          <text x="0" y="18" class="yy-svg-lbl">{{ r.label }}</text>
          <rect x="235" y="4" :width="Math.max(8, (r.count / clientStats.max) * 310)" height="22" rx="6" :fill="r.color" />
          <text :x="243 + Math.max(8, (r.count / clientStats.max) * 310)" y="19" class="yy-svg-val">{{ r.count }} 家 ({{ Math.round((r.count / clientStats.total) * 100) }}%)</text>
        </g>
      </svg>
      <p class="yy-chart-note">
        <strong>结论：</strong>近半数样本品牌在原始资料中明确采用封闭专属客户端且不提供第三方订阅链接，Clash/小火箭/软路由用户下单前必须先查 <a href="/learn/clients/">客户端兼容性表</a>。
      </p>
    </template>

    <template v-else>
      <figcaption class="yy-chart-title">间歇使用成本对比示例：可信云月付 ¥20 vs 年付小礼包 ¥96（月需 ≤ 60GB）</figcaption>
      <div class="yy-table-wrap" style="margin-top:10px;">
        <table class="yy-table">
          <thead><tr><th>全年使用场景</th><th>按需月付累计</th><th>年付小礼包</th><th>成本差额结论</th></tr></thead>
          <tbody>
            <tr v-for="r in intermittentRows" :key="r.label">
              <td><strong>{{ r.label }}</strong></td>
              <td>¥{{ r.monthlyCost }}</td>
              <td>¥{{ r.yearlyCost }}</td>
              <td style="color:var(--yy-primary);font-weight:700;">{{ r.winner }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="yy-chart-note">
        <strong>口径说明：</strong>以可信云基础版（¥20/月·150GB）与年费小礼包（¥96/年·60GB/月）数学核算，临界点为 4.80 个月；若单月需求超 60GB，则不能套用年费小礼包。
      </p>
    </template>
  </figure>
</template>

<style scoped>
.yy-chart-card {
  margin: 18px 0 24px;
  padding: 18px 20px;
  border-radius: 18px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
  box-shadow: var(--yy-shadow-sm);
}
.yy-chart-title {
  font-size: 15.5px;
  font-weight: 800;
  color: var(--yy-navy);
  margin-bottom: 10px;
}
.yy-svg {
  width: 100%;
  height: auto;
  display: block;
}
.yy-svg-lbl {
  font-size: 12.5px;
  fill: var(--yy-navy);
  font-weight: 600;
}
.yy-svg-val {
  font-size: 12px;
  fill: var(--yy-slate);
  font-weight: 600;
}
.yy-chart-note {
  margin: 10px 0 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: var(--yy-slate);
}
.yy-chart-table-det {
  margin-top: 10px;
  font-size: 13px;
}
.yy-chart-table-det summary {
  cursor: pointer;
  color: var(--yy-primary);
  font-weight: 600;
}
</style>
