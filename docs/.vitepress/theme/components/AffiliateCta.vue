<script setup lang="ts">
import { computed, ref } from 'vue';
import { getBrandById, getCouponByBrand, getLinkByBrand } from '../data-loader';
import { trackEvent } from '../analytics';

const props = withDefaults(
  defineProps<{
    brandId: string;
    context?: string;
    ctaLabel?: string;
    showCompare?: boolean;
  }>(),
  {
    context: 'inline',
    ctaLabel: '',
    showCompare: true
  }
);

const brand = computed(() => getBrandById(props.brandId));
const link = computed(() => getLinkByBrand(props.brandId));
const coupon = computed(() => getCouponByBrand(props.brandId));
const copied = ref(false);

const buttonText = computed(() => {
  if (props.ctaLabel) return props.ctaLabel;
  if (!brand.value) return '了解套餐详情';
  return brand.value.is_primary_partner ? '前往可信云注册' : `前往${brand.value.name}官网核对套餐`;
});

async function copyCoupon() {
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

function onClickAffiliate() {
  trackEvent('affiliate_click', { brand_id: props.brandId, context: props.context });
}
</script>

<template>
  <div v-if="brand && link" class="yy-cta-box" :class="{ 'is-partner': brand.is_primary_partner }">
    <div class="yy-cta-top">
      <div>
        <div class="yy-cta-badges">
          <span v-if="brand.is_primary_partner" class="yy-badge yy-badge-blue">本站商业主推</span>
          <span v-else class="yy-badge yy-badge-purple">独立品牌档案入口</span>
          <span class="yy-badge yy-badge-green">{{ brand.line_type }}</span>
        </div>
        <h3 class="yy-cta-title">{{ brand.name }} 官方注册与套餐核对</h3>
        <p class="yy-cta-meta">
          <span v-if="brand.min_monthly_price">月付参考起步：¥{{ brand.min_monthly_price }}/月</span>
          <span v-if="brand.min_yearly_price"> · 年付参考起步：¥{{ brand.min_yearly_price }}/年</span>
          <span> · 客户端：{{ brand.client_mode === 'exclusive_only' ? '专属客户端（无通用订阅）' : brand.client_support }}</span>
        </p>
      </div>
      <div v-if="coupon && coupon.code" class="yy-cta-coupon">
        <span class="yy-coupon-lbl">优惠码</span>
        <code>{{ coupon.code }}</code>
        <button type="button" class="yy-copy-btn" @click="copyCoupon">
          {{ copied ? '已复制' : '复制' }}
        </button>
      </div>
    </div>

    <div class="yy-cta-actions">
      <a
        v-if="link.is_valid_https"
        :href="link.raw_url"
        target="_blank"
        rel="nofollow sponsored noopener"
        class="yy-btn yy-btn-primary"
        @click="onClickAffiliate"
      >{{ buttonText }}</a>
      <span v-else class="yy-badge yy-badge-danger">原始链接缺少HTTPS协议，暂不开放直接跳转</span>
      <a :href="brand.url" class="yy-btn yy-btn-secondary">查看完整档案</a>
      <a v-if="showCompare" :href="`/tools/compare/?b=${brand.brand_id},kexinyun`" class="yy-btn yy-btn-ghost">对比其他品牌</a>
    </div>

    <p class="yy-cta-disclosure">
      含推广链接，通过链接注册可能为本站带来佣金。价格与优惠码以品牌官方结账页实时显示为准，本站不做官方客服代表或长期解锁承诺。
    </p>
  </div>
</template>

<style scoped>
.yy-cta-box {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-bg-subtle);
  margin: 20px 0;
}
.yy-cta-box.is-partner {
  border-color: rgba(35, 95, 235, 0.35);
  background: linear-gradient(135deg, var(--yy-primary-soft) 0%, var(--yy-white) 100%);
}
.yy-cta-top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}
.yy-cta-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 8px;
}
.yy-cta-title {
  margin: 0 0 6px;
  font-size: 18px;
  font-weight: 800;
  color: var(--yy-navy);
}
.yy-cta-meta {
  margin: 0;
  font-size: 13.5px;
  color: var(--yy-slate);
  line-height: 1.6;
}
.yy-cta-coupon {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 12px;
  background: var(--yy-white);
  border: 1px dashed var(--yy-primary);
}
.yy-coupon-lbl {
  font-size: 12px;
  color: var(--yy-slate);
}
.yy-cta-coupon code {
  font-size: 14px;
  font-weight: 700;
  color: var(--yy-primary);
  background: transparent;
  padding: 0;
}
.yy-copy-btn {
  border: none;
  background: var(--yy-primary);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 8px;
  cursor: pointer;
}
.yy-cta-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}
.yy-cta-disclosure {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--yy-slate);
}
</style>
