<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { getBrandById, getOffersByBrand, getCouponByBrand, getLinkByBrand, CYCLE_ORDER, CYCLE_LABELS } from '../data-loader';
import { trackEvent } from '../analytics';

const props = defineProps<{ brandId: string }>();

const brand = computed(() => getBrandById(props.brandId));
const allOffers = computed(() => getOffersByBrand(props.brandId));
const coupon = computed(() => getCouponByBrand(props.brandId));
const link = computed(() => getLinkByBrand(props.brandId));

// 严格按 月付 → 季付 → 半年付 → 年付 → 一次性 分组，无对应套餐时隐藏类别
const availableCycles = computed(() => {
  return CYCLE_ORDER.filter((c) => allOffers.value.some((o) => o.billing_cycle === c));
});

const selectedCycle = ref<string>('all');
const copied = ref(false);

const visibleOffers = computed(() => {
  if (selectedCycle.value === 'all') return allOffers.value;
  return allOffers.value.filter((o) => o.billing_cycle === selectedCycle.value);
});

function formatPerGb(o: any) {
  if (!o.price_cny || !o.total_gb) return '以官网为准';
  return `¥${(o.price_cny / o.total_gb).toFixed(3)}/GB`;
}

function formatMonthlyEq(o: any) {
  if (!o.price_cny) return '以官网为准';
  if (o.billing_cycle === 'monthly') return `¥${o.price_cny}/月`;
  if (o.billing_cycle === 'quarterly') return `折合 ¥${(o.price_cny / 3).toFixed(2)}/月`;
  if (o.billing_cycle === 'semiannual') return `折合 ¥${(o.price_cny / 6).toFixed(2)}/月`;
  if (o.billing_cycle === 'yearly') return `折合 ¥${(o.price_cny / 12).toFixed(2)}/月`;
  return '一次性买断';
}

async function copyCode() {
  if (!coupon.value?.code) return;
  try {
    await navigator.clipboard.writeText(coupon.value.code);
    copied.value = true;
    trackEvent('coupon_copy', { brand_id: props.brandId, code: coupon.value.code });
    setTimeout(() => (copied.value = false), 2000);
  } catch {
    copied.value = false;
  }
}

onMounted(() => {
  trackEvent('brand_profile_view', { brand_id: props.brandId });
});
</script>

<template>
  <div v-if="brand" class="yy-brand-card">
    <div class="yy-bc-head">
      <div>
        <div class="yy-bc-tags">
          <span v-if="brand.is_primary_partner" class="yy-badge yy-badge-blue">本站第一商业主推</span>
          <span v-else-if="brand.home_priority" class="yy-badge yy-badge-purple">首页优先关注 #{{ brand.home_priority }}</span>
          <span class="yy-badge yy-badge-green">品牌ID：{{ brand.brand_id }}</span>
          <span class="yy-badge yy-badge-orange">收录套餐 {{ brand.offer_count }} 条</span>
        </div>
        <div class="yy-bc-summary">
          <span><strong>线路资料：</strong>{{ brand.line_type }}</span>
          <span><strong>流量倍率：</strong>{{ brand.traffic_multiplier_raw }}</span>
          <span><strong>协议：</strong>{{ brand.protocol_raw }}</span>
          <span><strong>设备限制：</strong>{{ brand.device_limit }}</span>
          <span><strong>客户端：</strong>{{ brand.client_support }}</span>
          <span><strong>退款政策：</strong>{{ brand.refund_policy }}</span>
          <span><strong>IP类型：</strong>{{ brand.ip_type }}</span>
          <span><strong>标称速度/带宽：</strong>{{ brand.speed_claim }}</span>
        </div>
      </div>
    </div>

    <div v-if="brand.node_discrepancy" class="yy-disclosure" style="border-left-color:var(--yy-orange);">
      <strong>口径差异核实记录：</strong>{{ brand.node_discrepancy }}
    </div>

    <div class="yy-bc-bar">
      <div class="yy-cycle-tabs" role="tablist" aria-label="按计费周期筛选套餐">
        <button
          type="button"
          class="yy-tab-btn"
          :class="{ active: selectedCycle === 'all' }"
          @click="selectedCycle = 'all'"
        >全部 ({{ allOffers.length }})</button>
        <button
          v-for="cycle in availableCycles"
          :key="cycle"
          type="button"
          class="yy-tab-btn"
          :class="{ active: selectedCycle === cycle }"
          @click="selectedCycle = cycle"
        >{{ CYCLE_LABELS[cycle] }} ({{ allOffers.filter((o) => o.billing_cycle === cycle).length }})</button>
      </div>

      <div v-if="coupon && coupon.code" class="yy-inline-coupon">
        <span>优惠码：<code>{{ coupon.code }}</code>（{{ coupon.discount_text }}）</span>
        <button type="button" @click="copyCode">{{ copied ? '已复制' : '复制' }}</button>
      </div>
    </div>

    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>套餐名称</th>
            <th>周期</th>
            <th>标价（人民币）</th>
            <th>折合月价</th>
            <th>流量额度（1TB=1000GB）</th>
            <th>满额理论单价</th>
            <th>状态与条件</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in visibleOffers" :key="o.plan_id">
            <td>
              <strong>{{ o.plan_name }}</strong>
              <div v-if="o.editor_notes" class="yy-note-mini">{{ o.editor_notes }}</div>
            </td>
            <td>{{ CYCLE_LABELS[o.billing_cycle] }}</td>
            <td>
              <strong style="color:var(--yy-primary);">{{ o.price_cny !== null ? `¥${o.price_cny}` : '以官网为准' }}</strong>
              <span v-if="o.original_price_value && o.original_price_value !== o.price_cny" class="yy-old-price">
                原件¥{{ o.original_price_value }}
              </span>
            </td>
            <td>{{ formatMonthlyEq(o) }}</td>
            <td>
              <span v-if="o.billing_cycle === 'onetime'">{{ o.total_gb ? `${o.total_gb} GB（一次性）` : '以官网为准' }}</span>
              <span v-else>{{ o.monthly_gb ? `${o.monthly_gb} GB/月` : '以官网为准' }}</span>
            </td>
            <td>{{ formatPerGb(o) }}</td>
            <td>
              <span v-if="o.is_custom" class="yy-badge yy-badge-purple">定制方案</span>
              <span v-else-if="o.is_limited" class="yy-badge yy-badge-orange">限时/限量</span>
              <span v-else class="yy-badge yy-badge-green">常规收录</span>
              <div class="yy-note-mini">{{ o.conditions }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="link" class="yy-bc-foot">
      <div class="yy-bc-foot-actions">
        <a
          v-if="link.is_valid_https"
          :href="link.raw_url"
          target="_blank"
          rel="nofollow sponsored noopener"
          class="yy-btn yy-btn-primary"
          @click="trackEvent('affiliate_click', { brand_id: brand.brand_id, context: 'brand_profile_header' })"
        >{{ brand.is_primary_partner ? '前往可信云注册' : `前往${brand.name}官网核对` }}</a>
        <a :href="`/tools/?brand=${brand.brand_id}`" class="yy-btn yy-btn-secondary">用12个月计算器测算</a>
        <a :href="`/tools/compare/?b=${brand.brand_id},kexinyun`" class="yy-btn yy-btn-ghost">与同价位品牌对比</a>
      </div>
      <p class="yy-bc-disc">含推广链接，通过链接注册可能为本站带来佣金。标称带宽、原生IP与流媒体支持均源自品牌公开/截图资料（{{ brand.observed_at }}），非本站长期实测承诺。</p>
    </div>
  </div>
</template>

<style scoped>
.yy-brand-card {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  margin: 16px 0 24px;
  box-shadow: var(--yy-shadow-sm);
}
.yy-bc-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.yy-bc-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px 16px;
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--yy-slate);
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
  border: 1px solid var(--yy-border);
}
.yy-bc-summary strong { color: var(--yy-navy); }
.yy-bc-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}
.yy-cycle-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.yy-tab-btn {
  padding: 6px 12px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
  color: var(--yy-slate);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.yy-tab-btn.active {
  background: var(--yy-primary);
  color: #fff;
  border-color: var(--yy-primary);
}
.yy-inline-coupon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 5px 10px;
  border-radius: 10px;
  background: var(--yy-primary-soft);
  color: var(--yy-navy);
}
.yy-inline-coupon button {
  border: none;
  background: var(--yy-primary);
  color: #fff;
  border-radius: 6px;
  padding: 3px 8px;
  font-size: 12px;
  cursor: pointer;
}
.yy-note-mini {
  font-size: 11.5px;
  color: var(--yy-slate);
  margin-top: 3px;
  line-height: 1.45;
}
.yy-old-price {
  display: inline-block;
  margin-left: 6px;
  font-size: 11.5px;
  text-decoration: line-through;
  color: var(--yy-slate);
}
.yy-bc-foot {
  margin-top: 14px;
}
.yy-bc-foot-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.yy-bc-disc {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--yy-slate);
  line-height: 1.55;
}
</style>
