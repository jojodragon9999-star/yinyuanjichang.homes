<script setup lang="ts">
import { computed, ref } from 'vue';
import { brands, clients } from '../data-loader';

const selectedOs = ref('all');
const selectedBrand = ref('all');

const osOptions = ['Windows', 'macOS', 'iOS', 'Android', 'Linux', 'OpenWrt'];

const filteredClients = computed(() => {
  if (selectedOs.value === 'all') return clients;
  return clients.filter((c) => c.os.some((x: string) => x.includes(selectedOs.value)));
});

const brandMatrix = computed(() => {
  if (selectedBrand.value === 'all') return brands;
  return brands.filter((b) => b.brand_id === selectedBrand.value);
});
</script>

<template>
  <div class="yy-cc">
    <div class="yy-cc-bar">
      <div>
        <label>按操作系统筛选客户端</label>
        <select v-model="selectedOs">
          <option value="all">全部操作系统</option>
          <option v-for="os in osOptions" :key="os" :value="os">{{ os }}</option>
        </select>
      </div>
      <div>
        <label>按品牌核对接入方式</label>
        <select v-model="selectedBrand">
          <option value="all">全部33家品牌</option>
          <option v-for="b in brands" :key="b.brand_id" :value="b.brand_id">{{ b.name }}</option>
        </select>
      </div>
    </div>

    <div class="yy-disclosure" style="border-left-color:var(--yy-orange);">
      <strong>关键前提：</strong>某款软件（例如 Clash Verge Rev、Shadowrocket、OpenClash）支持 VLESS 或 Trojan 协议，<strong>并不代表</strong>标注该协议的机场一定提供通用订阅链接。本样本33家品牌中，有 <strong>{{ brands.filter((b) => b.client_mode === 'exclusive_only').length }}</strong> 家在资料中明确注明“仅专属客户端 / 不提供订阅链接”，购买前必须先核对接入方式。
    </div>

    <h3 style="margin-top:18px;">一、主流客户端协议与系统支持</h3>
    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>客户端</th>
            <th>支持系统</th>
            <th>支持协议</th>
            <th>是否需要通用订阅链接</th>
            <th>适用说明</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in filteredClients" :key="c.client_id">
            <td><strong>{{ c.name }}</strong></td>
            <td>{{ c.os.join(' / ') }}</td>
            <td>{{ c.protocols.join('、') }}</td>
            <td>
              <span v-if="c.requires_sub_url" class="yy-badge yy-badge-blue">需要订阅链接</span>
              <span v-else class="yy-badge yy-badge-orange">账号直接登录</span>
            </td>
            <td>{{ c.notes }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h3 style="margin-top:24px;">二、33家品牌客户端与协议资料核对</h3>
    <div class="yy-table-wrap">
      <table class="yy-table">
        <thead>
          <tr>
            <th>品牌</th>
            <th>资料标注协议</th>
            <th>客户端模式</th>
            <th>第三方客户端（Clash/小火箭等）</th>
            <th>设备限制</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="b in brandMatrix" :key="b.brand_id">
            <td><a :href="b.url" class="yy-link"><strong>{{ b.name }}</strong></a></td>
            <td>{{ b.protocol_raw }}</td>
            <td>{{ b.client_support }}</td>
            <td>
              <span v-if="b.client_mode === 'exclusive_only'" class="yy-badge yy-badge-danger">不支持（无订阅链接）</span>
              <span v-else-if="b.client_mode === 'exclusive_primary'" class="yy-badge yy-badge-orange">以定制端为主</span>
              <span v-else class="yy-badge yy-badge-blue">以官网说明为准</span>
            </td>
            <td>{{ b.device_limit }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.yy-cc-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin: 14px 0;
}
.yy-cc-bar label { display: block; font-size: 12.5px; font-weight: 700; color: var(--yy-navy); margin-bottom: 4px; }
.yy-cc-bar select {
  width: 100%;
  height: 40px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
  color: var(--yy-navy);
}
.yy-link { color: var(--yy-primary); text-decoration: none; }
</style>
