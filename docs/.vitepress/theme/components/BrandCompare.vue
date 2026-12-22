<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { brands, getBrandById, getOffersByBrand, getCouponByBrand, getLinkByBrand, CYCLE_LABELS } from '../data-loader';
import { trackEvent } from '../analytics';

const slot1 = ref('kexinyun');
const slot2 = ref('muguang');
const slot3 = ref('weifeng');
const shareCopied = ref(false);

onMounted(() => {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  const bParam = params.get('b');
  if (bParam) {
    const parts = bParam.split(',').filter((id) => brands.some((x) => x.brand_id === id));
    if (parts[0]) slot1.value = parts[0];
    if (parts[1]) slot2.value = parts[1];
    slot3.value = parts[2] || '';
  }
});

const selectedBrands = computed(() => {
  const ids = [slot1.value, slot2.value, slot3.value].filter(Boolean);
  return ids.map((id) => ({
    brand: getBrandById(id),
    offers: getOffersByBrand(id),
    coupon: getCouponByBrand(id),
    link: getLinkByBrand(id)
  })).filter((x) => x.brand);
});

async function copyShareLink() {
  if (typeof window === 'undefined') return;
  const ids = [slot1.value, slot2.value, slot3.value].filter(Boolean).join(',');
  const url = `${window.location.origin}/tools/compare/?b=${ids}`;
  try {
    await navigator.clipboard.writeText(url);
    shareCopied.value = true;
    trackEvent('brand_compare', { brands: ids });
    setTimeout(() => (shareCopied.value = false), 2000);
  } catch {
    shareCopied.value = false;
  }
}

function summarizePlans(list: any[], cycle: string) {
  const matched = list.filter((o) => o.billing_cycle === cycle && !o.is_custom);
  if (!matched.length) return '无记录';
  return matched
    .slice(0, 3)
    .map((o) => `${o.price_cny !== null ? `¥${o.price_cny}` : '官网查看'}/${o.monthly_gb ?? o.total_gb ?? '?'}GB`)
    .join(' · ');
}
</script>

<template>
  <div class="yy-cmp-shell">
    <div class="yy-cmp-selectors">
      <div>
        <label>对比品牌 A</label>
        <select v-model="slot1">
          <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
        </select>
      </div>
      <div>
        <label>对比品牌 B</label>
        <select v-model="slot2">
          <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
        </select>
      </div>
      <div>
        <label>对比品牌 C（可选）</label>
        <select v-model="slot3">
          <option value="">不选第三家</option>
          <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
        </select>
      </div>
      <div class="yy-cmp-share">
        <button type="button" class="yy-btn yy-btn-secondary" @click="copyShareLink">
          {{ shareCopied ? '已复制分享链接' : '复制对比分享链接' }}
        </button>
      </div>
    </div>

    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th style="width:150px;">核对维度</th>
            <th v-for="col in selectedBrands" :key="col.brand.brand_id">
              <a :href="col.brand.url" class="yy-link">{{ col.brand.name }}</a>
              <span v-if="col.brand.is_primary_partner" class="yy-badge yy-badge-blue" style="margin-left:6px;">商业主推</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>月付档位参考</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ summarizePlans(col.offers, 'monthly') }}</td>
          </tr>
          <tr>
            <td><strong>年付档位参考</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ summarizePlans(col.offers, 'yearly') }}</td>
          </tr>
          <tr>
            <td><strong>一次性流量包</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ summarizePlans(col.offers, 'onetime') }}</td>
          </tr>
          <tr>
            <td><strong>线路类型（资料）</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.line_type }}</td>
          </tr>
          <tr>
            <td><strong>支持协议</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.protocol_raw }}</td>
          </tr>
          <tr>
            <td><strong>流量倍率</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.traffic_multiplier_raw }}</td>
          </tr>
          <tr>
            <td><strong>设备数量限制</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.device_limit }}</td>
          </tr>
          <tr>
            <td><strong>客户端与订阅</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.client_support }}</td>
          </tr>
          <tr>
            <td><strong>退款政策</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.refund_policy }}</td>
          </tr>
          <tr>
            <td><strong>优惠码与限制</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">
              <span v-if="col.coupon"><code>{{ col.coupon.code || '以官网为准' }}</code>（{{ col.coupon.discount_text }}；{{ col.coupon.exclusions }}）</span>
              <span v-else>当前资料无优惠码</span>
            </td>
          </tr>
          <tr>
            <td><strong>补充核对说明</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">{{ col.brand.verification_items || '以官网实时公告为准' }}</td>
          </tr>
          <tr>
            <td><strong>官方注册入口</strong></td>
            <td v-for="col in selectedBrands" :key="col.brand.brand_id">
              <a
                v-if="col.link && col.link.is_valid_https"
                :href="col.link.raw_url"
                target="_blank"
                rel="nofollow sponsored noopener"
                class="yy-btn yy-btn-ghost"
                style="padding:6px 12px;min-height:34px;font-size:12.5px;"
              >前往{{ col.brand.name }}注册</a>
              <div style="font-size:11px;color:var(--yy-slate);margin-top:4px;">含推广链接，可能带来佣金</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.yy-cmp-shell {
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  padding: 20px;
  background: var(--yy-white);
  margin: 16px 0 24px;
}
.yy-cmp-selectors {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px;
  align-items: end;
  margin-bottom: 16px;
}
.yy-cmp-selectors label {
  display: block;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--yy-navy);
  margin-bottom: 4px;
}
.yy-cmp-selectors select {
  width: 100%;
  height: 42px;
  padding: 0 10px;
  border: 1px solid var(--yy-border);
  border-radius: 10px;
  background: var(--yy-white);
  color: var(--yy-navy);
  font-size: 14px;
}
.yy-link { color: var(--yy-primary); text-decoration: none; font-weight: 700; }
</style>
