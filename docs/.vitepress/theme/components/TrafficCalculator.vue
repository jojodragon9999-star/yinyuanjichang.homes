<script setup lang="ts">
import { computed, ref } from 'vue';
import { calculateTrafficDemand } from '../../../../scripts/calculator-core.mjs';

const hdHours = ref(1.0);
const uhdHours = ref(0);
const webAiHours = ref(2.5);
const shortVideoHours = ref(0.5);
const extraDownload = ref(15);
const devices = ref(2);
const multiplier = ref(1);

const res = computed(() =>
  calculateTrafficDemand({
    hdVideoHoursPerDay: hdHours.value,
    uhdVideoHoursPerDay: uhdHours.value,
    webAiHoursPerDay: webAiHours.value,
    shortVideoHoursPerDay: shortVideoHours.value,
    extraDownloadGbPerMonth: extraDownload.value,
    deviceCount: devices.value,
    multiplier: multiplier.value
  })
);
</script>

<template>
  <div class="yy-calc-box">
    <div class="yy-calc-grid">
      <div class="yy-field">
        <label>每天 1080P 流媒体（小时）<span>1.5 GB/小时</span></label>
        <input v-model.number="hdHours" type="number" min="0" max="16" step="0.5" />
      </div>
      <div class="yy-field">
        <label>每天 4K 超清流媒体（小时）<span>5.5 GB/小时</span></label>
        <input v-model.number="uhdHours" type="number" min="0" max="12" step="0.5" />
      </div>
      <div class="yy-field">
        <label>每天网页/AI对话/查资料（小时）<span>0.12 GB/小时</span></label>
        <input v-model.number="webAiHours" type="number" min="0" max="18" step="0.5" />
      </div>
      <div class="yy-field">
        <label>每天短视频（TikTok 等，小时）<span>0.85 GB/小时</span></label>
        <input v-model.number="shortVideoHours" type="number" min="0" max="12" step="0.5" />
      </div>
      <div class="yy-field">
        <label>每月软件更新/云同步/下载（GB）</label>
        <input v-model.number="extraDownload" type="number" min="0" max="1000" step="5" />
      </div>
      <div class="yy-field">
        <label>同时共享设备数（台）</label>
        <input v-model.number="devices" type="number" min="1" max="10" step="1" />
      </div>
      <div class="yy-field">
        <label>所选节点平均流量倍率（x）</label>
        <select v-model.number="multiplier">
          <option :value="1">1.0x（全节点1倍标准）</option>
          <option :value="1.5">1.5x（部分优化线路）</option>
          <option :value="2">2.0x（常见双倍节点）</option>
          <option :value="3">3.0x（高倍率冷门/家宽节点）</option>
        </select>
      </div>
    </div>

    <div class="yy-res-cards">
      <div class="yy-res-item">
        <span>原始消耗流量</span>
        <strong>{{ res.rawTrafficGb }} GB/月</strong>
      </div>
      <div class="yy-res-item">
        <span>乘以 {{ multiplier }}x 倍率后计费消耗</span>
        <strong style="color:var(--yy-primary);">{{ res.billedTrafficGb }} GB/月</strong>
      </div>
      <div class="yy-res-item">
        <span>建议选购月套餐额度（含20%冗余）</span>
        <strong style="color:var(--yy-green);">{{ res.recommendedQuotaGb }} GB/月</strong>
      </div>
    </div>

    <ul class="yy-assump">
      <li v-for="a in res.assumptions" :key="a">{{ a }}</li>
    </ul>

    <div style="margin-top:12px;">
      <a href="/tools/" class="yy-btn yy-btn-primary">带入12个月预算计算器筛选套餐 →</a>
    </div>
  </div>
</template>

<style scoped>
.yy-calc-box {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  margin: 16px 0 24px;
}
.yy-calc-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
}
.yy-field label {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--yy-navy);
  margin-bottom: 5px;
}
.yy-field label span { color: var(--yy-slate); font-weight: 500; }
.yy-field input, .yy-field select {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
  color: var(--yy-navy);
  font-size: 14px;
}
.yy-res-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 18px 0 14px;
}
@media (max-width: 640px) { .yy-res-cards { grid-template-columns: 1fr; } }
.yy-res-item {
  padding: 14px;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
  border: 1px solid var(--yy-border);
}
.yy-res-item span { display: block; font-size: 12px; color: var(--yy-slate); margin-bottom: 4px; }
.yy-res-item strong { font-size: 20px; color: var(--yy-navy); }
.yy-assump {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  color: var(--yy-slate);
  line-height: 1.7;
}
</style>
