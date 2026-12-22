<script setup lang="ts">
import DefaultTheme from 'vitepress/theme';
import { computed } from 'vue';
import { useData, useRoute } from 'vitepress';
import PagefindSearch from './components/PagefindSearch.vue';
import AffiliateCta from './components/AffiliateCta.vue';

const { Layout } = DefaultTheme;
const { frontmatter, page } = useData();
const route = useRoute();

const isHome = computed(() => route.path === '/' || frontmatter.value.layout === 'page');

const breadcrumbs = computed(() => {
  const segMap: Record<string, string> = {
    prices: '套餐比价',
    brands: '品牌档案',
    guide: '选购指南',
    learn: '使用教程',
    tools: '实用工具',
    about: '关于与政策',
    map: '网站地图'
  };
  const parts = route.path.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
  const items: Array<{ label: string; href?: string }> = [{ label: '首页', href: '/' }];
  if (parts.length >= 1 && segMap[parts[0]]) {
    items.push({
      label: segMap[parts[0]],
      href: parts.length > 1 ? `/${parts[0]}/` : undefined
    });
  }
  if (parts.length > 1) {
    items.push({ label: page.value.title || parts[parts.length - 1] });
  }
  return items;
});

const updatedAt = computed(() => frontmatter.value.updatedAt || '2026-12-21');
const reviewBadge = computed(() => {
  const st = frontmatter.value.reviewStatus || 'needs_editor_review';
  if (st === 'approved') return '人工已审';
  if (st === 'needs_evidence') return '待补实测证据';
  return '开发预览·待人工复核';
});
</script>

<template>
  <Layout>
    <template #nav-bar-content-before>
      <PagefindSearch />
    </template>

    <template #doc-before>
      <div v-if="!isHome" class="yy-doc-top" data-pagefind-ignore>
        <nav class="yy-breadcrumb" aria-label="面包屑导航">
          <template v-for="(item, idx) in breadcrumbs" :key="item.label">
            <span v-if="idx > 0" aria-hidden="true">/</span>
            <a v-if="item.href" :href="item.href">{{ item.label }}</a>
            <span v-else>{{ item.label }}</span>
          </template>
        </nav>
        <div class="yy-meta-bar">
          <span>资料更新：{{ updatedAt }}</span>
          <span>口径：1 TB = 1000 GB</span>
          <span class="yy-badge yy-badge-blue">{{ reviewBadge }}</span>
        </div>
      </div>
    </template>

    <template #aside-outline-after>
      <div v-if="!isHome" class="yy-aside-card" data-pagefind-ignore>
        <h4>快捷价格与决策工具</h4>
        <div class="yy-aside-links">
          <a href="/prices/"><span>全部248条套餐比价</span><span>→</span></a>
          <a href="/tools/"><span>12个月预算计算器</span><span>→</span></a>
          <a href="/tools/compare/"><span>2-3家品牌横向对比</span><span>→</span></a>
          <a href="/tools/breakeven/"><span>月付年付临界点</span><span>→</span></a>
          <a href="/learn/clients/"><span>客户端兼容性查询</span><span>→</span></a>
        </div>
        <div class="yy-aside-partner">
          <span class="yy-aside-partner-tag">商业推荐 · 独立披露</span>
          <strong style="display:block;font-size:14px;color:var(--yy-navy);">可信云（基础版 ¥20/月）</strong>
          <p>资料标注全 IEPL 专线、1倍倍率、不限设备；优惠码 <code>keyun888</code>。</p>
          <a
            class="yy-btn yy-btn-primary"
            href="https://work.kosingaff.com/#/?code=rjPHiANt"
            target="_blank"
            rel="nofollow sponsored noopener"
          >前往可信云注册</a>
          <p style="margin:6px 0 0;font-size:11px;">含推广链接，通过链接注册可能为本站带来佣金。客观排行不受影响。</p>
        </div>
      </div>
    </template>

    <template #doc-after>
      <div v-if="!isHome && frontmatter.brandId" style="margin-top:28px;" data-pagefind-ignore>
        <AffiliateCta :brand-id="frontmatter.brandId" context="article_bottom" />
      </div>
    </template>
  </Layout>
</template>
