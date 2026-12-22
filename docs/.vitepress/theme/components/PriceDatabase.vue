<script setup lang="ts">
import { computed, ref } from 'vue';
import { offers, brands, CYCLE_LABELS } from '../data-loader';

const props = withDefaults(
  defineProps<{
    initialCycle?: string;
    hideCycleFilter?: boolean;
  }>(),
  {
    initialCycle: 'all',
    hideCycleFilter: false
  }
);

const cycle = ref(props.initialCycle);
const brandId = ref('all');
const maxPrice = ref<number | null>(null);
const minMonthlyGb = ref<number | null>(null);
const includeCustom = ref(false);
const includeUnverified = ref(true);
const sortBy = ref<'brand_rank' | 'price_asc' | 'monthly_eq_asc' | 'per_gb_asc' | 'gb_desc'>('brand_rank');

function monthlyEq(o: any): number {
  if (o.price_cny === null) return 999999;
  if (o.billing_cycle === 'monthly') return o.price_cny;
  if (o.billing_cycle === 'quarterly') return o.price_cny / 3;
  if (o.billing_cycle === 'semiannual') return o.price_cny / 6;
  if (o.billing_cycle === 'yearly') return o.price_cny / 12;
  return o.price_cny;
}

function perGb(o: any): number {
  if (!o.price_cny || !o.total_gb) return 999999;
  return o.price_cny / o.total_gb;
}

const filtered = computed(() => {
  const list = offers.filter((o) => {
    if (!includeCustom.value && o.is_custom) return false;
    if (!includeUnverified.value && o.verification_status === 'needs_verification') return false;
    if (cycle.value !== 'all' && o.billing_cycle !== cycle.value) return false;
    if (brandId.value !== 'all' && o.brand_id !== brandId.value) return false;
    if (maxPrice.value && maxPrice.value > 0 && (o.price_cny === null || o.price_cny > maxPrice.value)) return false;
    if (minMonthlyGb.value && minMonthlyGb.value > 0) {
      const gb = o.billing_cycle === 'onetime' ? o.total_gb : o.monthly_gb;
      if (!gb || gb < minMonthlyGb.value) return false;
    }
    return true;
  });

  return [...list].sort((a, b) => {
    if (sortBy.value === 'brand_rank') {
      const ra = a.brand_rank ?? 999;
      const rb = b.brand_rank ?? 999;
      if (ra !== rb) return ra - rb;
      return (a.price_cny ?? 999999) - (b.price_cny ?? 999999);
    }
    if (sortBy.value === 'price_asc') return (a.price_cny ?? 999999) - (b.price_cny ?? 999999);
    if (sortBy.value === 'monthly_eq_asc') return monthlyEq(a) - monthlyEq(b);
    if (sortBy.value === 'per_gb_asc') return perGb(a) - perGb(b);
    return (b.monthly_gb ?? b.total_gb ?? 0) - (a.monthly_gb ?? a.total_gb ?? 0);
  });
});
</script>

<template>
  <div class="yy-pdb">
    <div class="yy-pdb-filters">
      <select v-if="!hideCycleFilter" v-model="cycle" aria-label="计费周期">
        <option value="all">全部周期</option>
        <option value="monthly">月付</option>
        <option value="quarterly">季付</option>
        <option value="semiannual">半年付</option>
        <option value="yearly">年付</option>
        <option value="onetime">一次性流量包</option>
      </select>
      <select v-model="brandId" aria-label="按品牌筛选">
        <option value="all">全部33家品牌</option>
        <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
      </select>
      <input v-model.number="maxPrice" type="number" min="1" placeholder="最高单次付款(元)" />
      <input v-model.number="minMonthlyGb" type="number" min="10" placeholder="最低流量(GB)" />
      <select v-model="sortBy" aria-label="排序方式">
        <option value="brand_rank">按推荐排名（可信云/暮光/微风/飞猫/大佬优先）</option>
        <option value="price_asc">按标价从低到高（纯客观）</option>
        <option value="monthly_eq_asc">按折合月价从低到高（纯客观）</option>
        <option value="per_gb_asc">按满额每GB成本从低到高（纯客观）</option>
        <option value="gb_desc">按流量额度从高到低</option>
      </select>
    </div>

    <div class="yy-pdb-toggles">
      <label><input v-model="includeCustom" type="checkbox" /> 显示企业/独享定制档位</label>
      <span class="yy-pdb-stat">匹配 <strong>{{ filtered.length }}</strong> 条记录（当前：{{ sortBy === 'brand_rank' ? '推荐品牌顺序优先，可一键切纯价格排序' : '纯客观价格/流量排序，无商业加权' }}；1 TB = 1000 GB）</span>
    </div>

    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>品牌</th>
            <th>套餐名称</th>
            <th>周期</th>
            <th>标价</th>
            <th>折合月均</th>
            <th>流量额度</th>
            <th>满额单价</th>
            <th>核验与客户端</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in filtered" :key="o.plan_id">
            <td><a :href="`/brands/${o.brand_id}/`" class="yy-link"><strong>{{ o.brand_name }}</strong></a></td>
            <td>{{ o.plan_name }}</td>
            <td>{{ CYCLE_LABELS[o.billing_cycle] }}</td>
            <td><strong style="color:var(--yy-primary);">{{ o.price_cny !== null ? `¥${o.price_cny}` : '官网查看' }}</strong></td>
            <td>
              <span v-if="o.billing_cycle === 'onetime'">一次性</span>
              <span v-else-if="o.price_cny !== null">¥{{ monthlyEq(o).toFixed(2) }}/月</span>
              <span v-else>官网查看</span>
            </td>
            <td>
              <span v-if="o.billing_cycle === 'onetime'">{{ o.total_gb ? `${o.total_gb} GB` : '官网查看' }}</span>
              <span v-else>{{ o.monthly_gb ? `${o.monthly_gb} GB/月` : '官网查看' }}</span>
            </td>
            <td>{{ o.price_cny && o.total_gb ? `¥${(o.price_cny / o.total_gb).toFixed(3)}/GB` : '官网查看' }}</td>
            <td>
              <span v-if="o.is_limited" class="yy-badge yy-badge-orange">限时/限量</span>
              <span v-else-if="o.is_custom" class="yy-badge yy-badge-purple">定制</span>
              <span v-else class="yy-badge yy-badge-green">已收录</span>
              <span v-if="o.client_mode === 'exclusive_only'" class="yy-mini-tag">专属端</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.yy-pdb-filters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
  margin: 16px 0 10px;
}
.yy-pdb-filters select,
.yy-pdb-filters input {
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--yy-border);
  border-radius: 10px;
  background: var(--yy-white);
  color: var(--yy-navy);
  font-size: 13.5px;
}
.yy-pdb-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  font-size: 13px;
  color: var(--yy-slate);
  margin-bottom: 12px;
}
.yy-pdb-toggles label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--yy-navy);
}
.yy-link {
  color: var(--yy-primary);
  text-decoration: none;
}
.yy-link:hover { text-decoration: underline; }
.yy-mini-tag {
  display: inline-block;
  margin-left: 5px;
  font-size: 11px;
  color: var(--yy-orange);
}
</style>
