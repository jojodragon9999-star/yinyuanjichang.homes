<script setup lang="ts">
import { computed, ref } from 'vue';
import { brands } from '../data-loader';

const search = ref('');
const clientFilter = ref('all');
const lineFilter = ref('all');
const couponOnly = ref(false);
const sortMode = ref<'rank' | 'monthly_asc' | 'yearly_asc'>('rank');

const filteredBrands = computed(() => {
  const q = search.value.trim().toLowerCase();
  const list = brands.filter((b) => {
    if (q && !(b.name + (b.en_name || '') + b.line_type + b.node_regions_text).toLowerCase().includes(q)) return false;
    if (clientFilter.value === 'exclusive' && b.client_mode !== 'exclusive_only' && b.client_mode !== 'exclusive_primary') return false;
    if (clientFilter.value === 'unverified' && b.client_mode !== 'unverified') return false;
    if (lineFilter.value === 'iepl' && !/IEPL/i.test(b.line_type)) return false;
    if (lineFilter.value === 'iplc' && !/IPLC/i.test(b.line_type)) return false;
    if (lineFilter.value === 'bgp' && !/BGP|中转/i.test(b.line_type)) return false;
    if (couponOnly.value && !b.coupon_code) return false;
    return true;
  });
  return [...list].sort((a, b) => {
    if (sortMode.value === 'monthly_asc') return (a.min_monthly_price ?? 9999) - (b.min_monthly_price ?? 9999);
    if (sortMode.value === 'yearly_asc') return (a.min_yearly_price ?? 9999) - (b.min_yearly_price ?? 9999);
    return (a.display_rank ?? 999) - (b.display_rank ?? 999);
  });
});
</script>

<template>
  <div class="yy-dir">
    <div class="yy-dir-controls">
      <input v-model="search" type="search" placeholder="筛选品牌名、线路（IEPL/IPLC/BGP）或地区..." />
      <select v-model="sortMode" aria-label="排序方式">
        <option value="rank">推荐排名（可信云/暮光/微风/飞猫/大佬优先）</option>
        <option value="monthly_asc">按月付起步价从低到高</option>
        <option value="yearly_asc">按年付起步价从低到高</option>
      </select>
      <select v-model="lineFilter" aria-label="按线路筛选">
        <option value="all">全部线路类型</option>
        <option value="iepl">含 IEPL 专线</option>
        <option value="iplc">含 IPLC 专线</option>
        <option value="bgp">含 BGP / 中转优化</option>
      </select>
      <select v-model="clientFilter" aria-label="按客户端模式筛选">
        <option value="all">全部客户端模式</option>
        <option value="exclusive">仅/主打专属客户端</option>
        <option value="unverified">以官方说明为准</option>
      </select>
      <label class="yy-check">
        <input v-model="couponOnly" type="checkbox" /> 仅看有优惠码 ({{ brands.filter((b) => b.coupon_code).length }})
      </label>
    </div>

    <p class="yy-dir-count">当前匹配 <strong>{{ filteredBrands.length }}</strong> / {{ brands.length }} 家品牌（默认按主推及优先关注顺序排列：1.可信云、2.暮光加速、3.微风网络、4.飞猫云、5.大佬云，可切换纯价格排序）</p>

    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>排名</th>
            <th>品牌</th>
            <th>线路类型（资料）</th>
            <th>月付起步</th>
            <th>年付起步</th>
            <th>倍率</th>
            <th>客户端方式</th>
            <th>优惠码</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(b, idx) in filteredBrands" :key="b.brand_id">
            <td><strong style="color:var(--yy-primary);">#{{ sortMode === 'rank' ? b.display_rank : idx + 1 }}</strong></td>
            <td>
              <a :href="b.url" class="yy-brand-link"><strong>{{ b.name }}</strong></a>
              <span v-if="b.is_primary_partner" class="yy-badge yy-badge-blue" style="margin-left:6px;">主推 #1</span>
              <span v-else-if="b.home_priority" class="yy-badge yy-badge-purple" style="margin-left:6px;">TOP {{ b.home_priority }}</span>
            </td>
            <td>{{ b.line_type }}</td>
            <td><strong>{{ b.min_monthly_price ? `¥${b.min_monthly_price}` : '官网查看' }}</strong></td>
            <td>{{ b.min_yearly_price ? `¥${b.min_yearly_price}` : '官网查看' }}</td>
            <td>{{ b.traffic_multiplier === 1 ? '1x' : '以官网为准' }}</td>
            <td>
              <span v-if="b.client_mode === 'exclusive_only'" class="yy-badge yy-badge-orange">专属客户端</span>
              <span v-else-if="b.client_mode === 'exclusive_primary'" class="yy-badge yy-badge-purple">定制客户端</span>
              <span v-else class="yy-badge yy-badge-blue">标准/官网端</span>
            </td>
            <td><code>{{ b.coupon_code || '—' }}</code></td>
            <td>
              <a :href="b.url" class="yy-act-link">完整档案</a>
              ·
              <a :href="`/tools/compare/?b=${b.brand_id},kexinyun`" class="yy-act-link">对比</a>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.yy-dir-controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px;
  align-items: center;
  margin: 16px 0;
}
@media (max-width: 820px) {
  .yy-dir-controls { grid-template-columns: 1fr; }
}
.yy-dir-controls input,
.yy-dir-controls select {
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--yy-border);
  border-radius: 10px;
  background: var(--yy-white);
  color: var(--yy-navy);
  font-size: 13.5px;
}
.yy-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--yy-navy);
  white-space: nowrap;
}
.yy-dir-count {
  font-size: 13px;
  color: var(--yy-slate);
  margin: 6px 0 10px;
}
.yy-brand-link, .yy-act-link {
  color: var(--yy-primary);
  text-decoration: none;
}
.yy-brand-link:hover, .yy-act-link:hover {
  text-decoration: underline;
}
</style>
