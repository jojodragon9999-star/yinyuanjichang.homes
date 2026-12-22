<script setup lang="ts">
import { computed, ref } from 'vue';
import { calculatePerGbCost } from '../../../../scripts/calculator-core.mjs';

const billingCycle = ref<'monthly' | 'yearly' | 'onetime'>('monthly');
const priceCny = ref(20);
const monthlyQuotaGb = ref(150);
const totalQuotaGb = ref(100);
const actualMonthlyUseGb = ref(45);
const actualUseMonths = ref(1);
const multiplier = ref(1);

const res = computed(() =>
  calculatePerGbCost({
    priceCny: priceCny.value,
    billingCycle: billingCycle.value,
    monthlyQuotaGb: monthlyQuotaGb.value,
    totalQuotaGb: totalQuotaGb.value,
    actualMonthlyUseGb: actualMonthlyUseGb.value,
    actualUseMonths: billingCycle.value === 'monthly' ? 1 : actualUseMonths.value,
    multiplier: multiplier.value
  })
);
</script>

<template>
  <div class="yy-pgb">
    <div class="yy-pgb-grid">
      <div>
        <label>套餐类型</label>
        <select v-model="billingCycle">
          <option value="monthly">月付套餐</option>
          <option value="yearly">年付套餐（12个月）</option>
          <option value="onetime">一次性流量包</option>
        </select>
      </div>
      <div>
        <label>套餐标价（元）</label>
        <input v-model.number="priceCny" type="number" min="1" step="1" />
      </div>
      <div v-if="billingCycle !== 'onetime'">
        <label>每月额定流量（GB）</label>
        <input v-model.number="monthlyQuotaGb" type="number" min="1" step="10" />
      </div>
      <div v-else>
        <label>一次性总流量（GB）</label>
        <input v-model.number="totalQuotaGb" type="number" min="1" step="10" />
      </div>
      <div>
        <label>你每月实际消耗（GB）</label>
        <input v-model.number="actualMonthlyUseGb" type="number" min="1" step="5" />
      </div>
      <div v-if="billingCycle !== 'monthly'">
        <label>周期内实际使用月份数</label>
        <input v-model.number="actualUseMonths" type="number" min="1" max="36" />
      </div>
      <div>
        <label>常用节点流量倍率</label>
        <input v-model.number="multiplier" type="number" min="0.5" max="5" step="0.5" />
      </div>
    </div>

    <div class="yy-pgb-out">
      <div class="yy-pgb-card">
        <span>理论满额单价（宣传口径）</span>
        <strong>{{ res.theoreticalPerGb !== null ? `¥${res.theoreticalPerGb}/GB` : '—' }}</strong>
      </div>
      <div class="yy-pgb-card">
        <span>真实有效单价（实际消耗口径）</span>
        <strong style="color:var(--yy-primary);">{{ res.actualPerGb !== null ? `¥${res.actualPerGb}/GB` : '—' }}</strong>
      </div>
      <div class="yy-pgb-card">
        <span>流量利用率</span>
        <strong style="color:var(--yy-green);">{{ res.utilizationRate }}%</strong>
      </div>
      <div class="yy-pgb-card">
        <span>周期清零浪费额度 / 折合浪费金额</span>
        <strong style="color:var(--yy-orange);">{{ res.wastedQuotaGb }} GB / ¥{{ res.wastedValueCny }}</strong>
      </div>
    </div>
  </div>
</template>

<style scoped>
.yy-pgb {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  margin: 16px 0 24px;
}
.yy-pgb-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
}
.yy-pgb-grid label { display: block; font-size: 12.5px; font-weight: 700; color: var(--yy-navy); margin-bottom: 4px; }
.yy-pgb-grid input, .yy-pgb-grid select {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
  color: var(--yy-navy);
}
.yy-pgb-out {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
  margin-top: 16px;
}
.yy-pgb-card {
  padding: 14px;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
  border: 1px solid var(--yy-border);
}
.yy-pgb-card span { display: block; font-size: 12px; color: var(--yy-slate); margin-bottom: 4px; }
.yy-pgb-card strong { font-size: 18px; color: var(--yy-navy); }
</style>
