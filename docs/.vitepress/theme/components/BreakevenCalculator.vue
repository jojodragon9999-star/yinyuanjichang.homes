<script setup lang="ts">
import { computed, ref } from 'vue';
import { calculateMonthlyVsYearlyBreakeven } from '../../../../scripts/calculator-core.mjs';

const monthlyPrice = ref(20);
const monthlyQuota = ref(150);
const yearlyPrice = ref(96);
const yearlyQuota = ref(60);
const userPeakGb = ref(50);

const presets = [
  { label: '可信云（¥20/150G vs ¥96年/60G）', mp: 20, mq: 150, yp: 96, yq: 60, peak: 55 },
  { label: '微风网络（¥27/200G vs ¥137年/100G）', mp: 27, mq: 200, yp: 137, yq: 100, peak: 80 },
  { label: '神行基础包（¥24.88月 vs ¥238.88年·同150G）', mp: 24.88, mq: 150, yp: 238.88, yq: 150, peak: 120 },
  { label: '飞猫云（¥25/150G vs ¥84年/50G）', mp: 25, mq: 150, yp: 84, yq: 50, peak: 45 }
];

function apply(p: any) {
  monthlyPrice.value = p.mp;
  monthlyQuota.value = p.mq;
  yearlyPrice.value = p.yp;
  yearlyQuota.value = p.yq;
  userPeakGb.value = p.peak;
}

const res = computed(() =>
  calculateMonthlyVsYearlyBreakeven({
    monthlyPrice: monthlyPrice.value,
    monthlyQuotaGb: monthlyQuota.value,
    yearlyPrice: yearlyPrice.value,
    yearlyMonthlyQuotaGb: yearlyQuota.value,
    userPeakMonthlyGb: userPeakGb.value
  })
);
</script>

<template>
  <div class="yy-be-shell">
    <div class="yy-presets">
      <button v-for="p in presets" :key="p.label" type="button" class="yy-chip" @click="apply(p)">{{ p.label }}</button>
    </div>

    <div class="yy-be-grid">
      <div class="yy-field">
        <label>月付单价（元/月）</label>
        <input v-model.number="monthlyPrice" type="number" min="1" step="0.5" />
      </div>
      <div class="yy-field">
        <label>月付每月流量（GB）</label>
        <input v-model.number="monthlyQuota" type="number" min="1" step="10" />
      </div>
      <div class="yy-field">
        <label>年付总价（元/年）</label>
        <input v-model.number="yearlyPrice" type="number" min="1" step="1" />
      </div>
      <div class="yy-field">
        <label>年付每月流量（GB）</label>
        <input v-model.number="yearlyQuota" type="number" min="1" step="5" />
      </div>
      <div class="yy-field">
        <label>你的峰值单月流量需求（GB）</label>
        <input v-model.number="userPeakGb" type="number" min="1" step="5" />
      </div>
    </div>

    <div class="yy-answer-box" style="margin-top:16px;">
      <strong>临界点测算结论：</strong>{{ res.verdict }}
      <div style="margin-top:8px;font-size:13px;color:var(--yy-slate);">
        数学临界点：<strong>{{ res.exactBreakevenMonths }} 个月</strong> · 年付折合月均：<strong>¥{{ res.yearlyEffectiveMonthlyPrice }}/月</strong> · 流量校验：月付 {{ res.monthlyMeetsDemand ? '满足' : '不足' }} / 年付 {{ res.yearlyMeetsDemand ? '满足' : '不足' }}
      </div>
    </div>

    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>实际使用月份</th>
            <th>按需月付累计支出</th>
            <th>年付一次性支出</th>
            <th>年付相对差额（正值=年付更省）</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in res.curve" :key="row.months">
            <td>使用 {{ row.months }} 个月</td>
            <td>¥{{ row.monthlyTotal }}</td>
            <td>¥{{ row.yearlyTotal }}</td>
            <td :style="{ color: row.savingsIfYearly > 0 ? 'var(--yy-green)' : 'var(--yy-orange)', fontWeight: 700 }">
              {{ row.savingsIfYearly >= 0 ? `省 ¥${row.savingsIfYearly}` : `多花 ¥${Math.abs(row.savingsIfYearly)}` }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.yy-be-shell {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  margin: 16px 0 24px;
}
.yy-presets { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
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
.yy-be-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
}
.yy-field label { display: block; font-size: 12.5px; font-weight: 700; color: var(--yy-navy); margin-bottom: 4px; }
.yy-field input {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
  color: var(--yy-navy);
}
</style>
