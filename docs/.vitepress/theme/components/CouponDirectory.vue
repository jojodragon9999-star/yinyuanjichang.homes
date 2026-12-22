<script setup lang="ts">
import { ref } from 'vue';
import { coupons, getLinkByBrand } from '../data-loader';
import { trackEvent } from '../analytics';

const copiedId = ref<string | null>(null);

async function copy(brandId: string, code: string | null) {
  if (!code) return;
  try {
    await navigator.clipboard.writeText(code);
    copiedId.value = brandId;
    trackEvent('coupon_copy', { brand_id: brandId, code });
    setTimeout(() => (copiedId.value = null), 2000);
  } catch {
    copiedId.value = null;
  }
}
</script>

<template>
  <div class="yy-cp">
    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>品牌</th>
            <th>优惠码</th>
            <th>资料标注折扣</th>
            <th>适用限制与排除条件</th>
            <th>核验状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in coupons" :key="c.brand_id">
            <td><a :href="`/brands/${c.brand_id}/`" style="color:var(--yy-primary);font-weight:700;">{{ c.brand_name }}</a></td>
            <td>
              <code v-if="c.code" style="font-weight:700;color:var(--yy-primary);">{{ c.code }}</code>
              <span v-else class="yy-badge yy-badge-orange">以结账页为准</span>
            </td>
            <td>{{ c.discount_text }}</td>
            <td>{{ c.exclusions }}</td>
            <td>
              <span class="yy-badge yy-badge-green">已收录</span>
            </td>
            <td>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <button
                  v-if="c.code"
                  type="button"
                  class="yy-mini-btn"
                  @click="copy(c.brand_id, c.code)"
                >{{ copiedId === c.brand_id ? '已复制' : '复制码' }}</button>
                <a
                  v-if="getLinkByBrand(c.brand_id)?.is_valid_https"
                  :href="getLinkByBrand(c.brand_id)?.raw_url"
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  style="font-size:12.5px;color:var(--yy-primary);"
                >官网核对</a>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="yy-disclosure">
      含推广链接，通过链接注册可能为本站带来佣金。优惠码多针对首单月付或常规周期有效，年付特惠小包通常不叠加折扣；续费是否保持折扣请以结账页实时提示为准。
    </p>
  </div>
</template>

<style scoped>
.yy-mini-btn {
  border: 1px solid var(--yy-primary);
  background: var(--yy-primary-soft);
  color: var(--yy-primary);
  border-radius: 7px;
  padding: 4px 9px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
</style>
