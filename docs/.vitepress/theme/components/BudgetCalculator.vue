<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { brands, offers, CYCLE_LABELS } from '../data-loader';
import { calculateTwelveMonthBudget } from '../../../../scripts/calculator-core.mjs';
import { trackEvent } from '../analytics';

const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false });

const monthlyDemands = ref<number[]>([50, 0, 80, 80, 80, 80, 0, 0, 80, 80, 80, 80]);
const maxSinglePayment = ref<number | null>(150);
const selectedBrand = ref<string>('all');
const selectedCycle = ref<string>('all');
const includeUnverified = ref<boolean>(false);

const presets = [
  { label: '学生党（寒暑假停3个月）', vals: [50, 0, 80, 80, 80, 80, 0, 0, 80, 80, 80, 80] },
  { label: '全年轻度（每月50GB）', vals: Array(12).fill(50) },
  { label: '全年常规（每月140GB）', vals: Array(12).fill(140) },
  { label: '仅用3个月（短期项目）', vals: [120, 120, 120, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { label: '零星备用（全年共80GB）', vals: [10, 0, 10, 0, 15, 0, 15, 0, 10, 0, 10, 10] }
];

function applyPreset(vals: number[]) {
  monthlyDemands.value = [...vals];
  trackEvent('budget_tool_use', { preset: 'applied', total_gb: vals.reduce((a, b) => a + b, 0) });
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const b = params.get('brand');
    if (b && brands.some((x) => x.brand_id === b)) {
      selectedBrand.value = b;
    }
  }
});

const calc = computed(() =>
  calculateTwelveMonthBudget({
    offers,
    monthlyDemandsGb: monthlyDemands.value,
    maxSinglePayment: maxSinglePayment.value,
    brandId: selectedBrand.value,
    billingCycle: selectedCycle.value,
    includeUnverified: includeUnverified.value
  })
);

const displayedResults = computed(() => calc.value.results.slice(0, props.compact ? 6 : 25));
</script>

<template>
  <div class="yy-tool-shell">
    <div class="yy-presets">
      <span class="yy-preset-lbl">典型场景一键填入：</span>
      <button
        v-for="p in presets"
        :key="p.label"
        type="button"
        class="yy-chip"
        @click="applyPreset(p.vals)"
      >{{ p.label }}</button>
    </div>

    <div class="yy-months-grid">
      <div v-for="(val, idx) in monthlyDemands" :key="idx" class="yy-month-cell">
        <label :for="`m-${idx}`">{{ idx + 1 }}月 (GB)</label>
        <input
          :id="`m-${idx}`"
          v-model.number="monthlyDemands[idx]"
          type="number"
          min="0"
          max="2000"
          step="10"
        />
      </div>
    </div>

    <div class="yy-tool-filters">
      <div>
        <label>单次付款上限（元）</label>
        <input v-model.number="maxSinglePayment" type="number" min="0" placeholder="留空表示不限" />
      </div>
      <div>
        <label>指定品牌</label>
        <select v-model="selectedBrand">
          <option value="all">全部33家品牌</option>
          <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
        </select>
      </div>
      <div>
        <label>付款周期</label>
        <select v-model="selectedCycle">
          <option value="all">全部周期自动比选</option>
          <option value="monthly">仅月付（按需月买）</option>
          <option value="quarterly">仅季付（连续3月）</option>
          <option value="semiannual">仅半年付（连续6月）</option>
          <option value="yearly">仅年付（连续12月）</option>
          <option value="onetime">仅一次性流量包</option>
        </select>
      </div>
    </div>

    <div class="yy-summary-strip">
      <div class="yy-stat-box">
        <span>实际使用月份</span>
        <strong>{{ calc.summary.activeMonthCount }} 个月</strong>
      </div>
      <div class="yy-stat-box">
        <span>12个月总流量需求</span>
        <strong>{{ calc.summary.totalDemandGb }} GB</strong>
      </div>
      <div class="yy-stat-box">
        <span>最高单月峰值</span>
        <strong>{{ calc.summary.peakMonthGb }} GB</strong>
      </div>
      <div class="yy-stat-box">
        <span>客观匹配方案数</span>
        <strong>{{ calc.summary.matchedCount }} 款</strong>
      </div>
    </div>

    <p v-if="displayedResults.length === 0" class="yy-empty">
      当前条件（单次付款上限 ¥{{ maxSinglePayment || '不限' }} / 峰值 {{ calc.summary.peakMonthGb }} GB）下暂无匹配套餐。建议适当放宽单次付款上限或勾选“全部周期”。
    </p>

    <div v-else class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>客观排名</th>
            <th>品牌与套餐</th>
            <th>周期</th>
            <th>预计12月总支出</th>
            <th>购买次数 / 单次付款</th>
            <th>可覆盖额度 / 闲置</th>
            <th>实际每GB成本</th>
            <th>适用条件与风险提示</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, idx) in displayedResults" :key="item.offer.plan_id">
            <td><span class="yy-rank">{{ idx + 1 }}</span></td>
            <td>
              <a :href="`/brands/${item.offer.brand_id}/`" class="yy-link"><strong>{{ item.offer.brand_name }}</strong></a>
              <div class="yy-sub">{{ item.offer.plan_name }}</div>
            </td>
            <td>{{ CYCLE_LABELS[item.offer.billing_cycle] }}</td>
            <td><strong style="color:var(--yy-primary);font-size:15px;">¥{{ item.totalSpend }}</strong></td>
            <td>{{ item.purchaseCount }} 次 × ¥{{ item.singlePayment }}</td>
            <td>
              {{ item.coveredQuotaGb }} GB
              <div class="yy-sub">闲置 {{ item.unusedQuotaGb }} GB（利用率 {{ item.utilizationRate }}%）</div>
            </td>
            <td>{{ item.effectivePerGb !== null ? `¥${item.effectivePerGb}/GB` : '—' }}</td>
            <td>
              <div class="yy-sub">{{ item.riskWarning }}</div>
              <a :href="`/brands/${item.offer.brand_id}/`" class="yy-link" style="font-size:12px;">核对品牌详情 →</a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="yy-disclosure">
      <strong>计算口径透明声明：</strong>月付按实际需求＞0的月份购买；季付/半年付按连续3/6个月窗口覆盖（窗口内停用月份仍计入已购周期）；周期套餐每月额度须 ≥ 你的最高单月峰值；一次性包按单包独立覆盖全年总需求测算（未确认叠加规则时不假定可叠加）。结果严格按预计12个月总支出升序排列，<strong>不含任何隐蔽商业排序权重</strong>。
    </div>
  </div>
</template>

<style scoped>
.yy-tool-shell {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  box-shadow: var(--yy-shadow-sm);
  margin: 16px 0 24px;
}
.yy-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 14px;
}
.yy-preset-lbl { font-size: 13px; font-weight: 700; color: var(--yy-navy); }
.yy-chip {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--yy-border);
  background: var(--yy-primary-soft);
  color: var(--yy-primary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}
.yy-chip:hover { background: var(--yy-primary); color: #fff; }
.yy-months-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}
@media (max-width: 768px) { .yy-months-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 400px) { .yy-months-grid { grid-template-columns: repeat(2, 1fr); } }
.yy-month-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px;
  border-radius: 10px;
  background: var(--yy-bg-subtle);
  border: 1px solid var(--yy-border);
}
.yy-month-cell label { font-size: 11.5px; color: var(--yy-slate); font-weight: 600; }
.yy-month-cell input {
  width: 100%;
  border: 1px solid var(--yy-border);
  border-radius: 7px;
  padding: 5px 7px;
  background: var(--yy-white);
  color: var(--yy-navy);
  font-size: 13.5px;
  font-weight: 600;
}
.yy-tool-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  gap: 12px;
  align-items: end;
  margin-bottom: 16px;
}
.yy-tool-filters label {
  display: block;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--yy-navy);
  margin-bottom: 4px;
}
.yy-tool-filters input[type="number"],
.yy-tool-filters select {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
  color: var(--yy-navy);
  font-size: 13.5px;
}
.yy-inline-check {
  display: inline-flex !important;
  align-items: center;
  gap: 6px;
  height: 40px;
  margin-bottom: 0 !important;
}
.yy-summary-strip {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 16px;
}
@media (max-width: 640px) { .yy-summary-strip { grid-template-columns: repeat(2, 1fr); } }
.yy-stat-box {
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--yy-primary-soft);
  border: 1px solid rgba(35, 95, 235, 0.16);
}
.yy-stat-box span { display: block; font-size: 12px; color: var(--yy-slate); }
.yy-stat-box strong { font-size: 18px; color: var(--yy-navy); }
.yy-rank {
  display: inline-flex;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--yy-primary-soft);
  color: var(--yy-primary);
  font-weight: 700;
  font-size: 12.5px;
}
.yy-sub { font-size: 12px; color: var(--yy-slate); line-height: 1.45; margin-top: 2px; }
.yy-link { color: var(--yy-primary); text-decoration: none; }
.yy-link:hover { text-decoration: underline; }
.yy-empty {
  padding: 20px;
  text-align: center;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
  color: var(--yy-slate);
}
</style>
