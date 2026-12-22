<script setup lang="ts">
import { priceHistory } from '../data-loader';
</script>

<template>
  <div class="yy-ph">
    <div class="yy-disclosure">
      <strong>历史价格记录原则：</strong>本站以追加方式维护价格日志。当前处于 2026-12-21 首期基线导入阶段，尚未积累跨月多期调价样本，因此<strong>不绘制虚假的历史涨跌折线图</strong>；可信云基础版现行价格已按站长确认同步为 <strong>¥20/月（150GB/月）</strong>。
    </div>

    <h3>已确认基线与价格更新日志</h3>
    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>记录日期</th>
            <th>记录类型</th>
            <th>涉及品牌</th>
            <th>字段</th>
            <th>原记录值</th>
            <th>核定值</th>
            <th>说明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="rec in priceHistory" :key="rec.record_id">
            <td>{{ rec.date }}</td>
            <td>
              <span v-if="rec.record_type === 'owner_data_correction'" class="yy-badge yy-badge-blue">站长确认</span>
              <span v-else-if="rec.record_type === 'data_discrepancy_logged'" class="yy-badge yy-badge-orange">口径记录</span>
              <span v-else class="yy-badge yy-badge-green">基线入库</span>
            </td>
            <td><strong>{{ rec.brand_name }}</strong></td>
            <td><code>{{ rec.field }}</code></td>
            <td>{{ rec.old_value ?? '—' }}</td>
            <td><strong>{{ rec.new_value }}</strong></td>
            <td>{{ rec.reason }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
