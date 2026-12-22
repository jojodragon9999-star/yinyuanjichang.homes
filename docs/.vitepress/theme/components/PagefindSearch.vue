<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { brands } from '../data-loader';
import { trackEvent } from '../analytics';

const open = ref(false);
const query = ref('');
const results = ref<Array<{ url: string; title: string; excerpt: string; source: string }>>([]);
const loading = ref(false);
let pagefindMod: any = null;

async function ensurePagefind() {
  if (pagefindMod) return pagefindMod;
  try {
    const pfUrl = '/pagefind/pagefind.js';
    pagefindMod = await import(/* @vite-ignore */ pfUrl);
    if (pagefindMod.init) await pagefindMod.init();
    return pagefindMod;
  } catch {
    return null;
  }
}

async function runSearch() {
  const q = query.value.trim();
  if (!q) {
    results.value = [];
    return;
  }
  loading.value = true;
  const pf = await ensurePagefind();
  if (pf) {
    try {
      const search = await pf.search(q);
      const top = await Promise.all(search.results.slice(0, 12).map((r: any) => r.data()));
      results.value = top.map((item: any) => ({
        url: item.url,
        title: item.meta?.title || item.url,
        excerpt: item.excerpt || '',
        source: 'Pagefind 全文索引'
      }));
      loading.value = false;
      if (results.value.length === 0) trackEvent('search_no_results', { query: q });
      return;
    } catch {
      // fallback below
    }
  }

  // Dev preview fallback (when pagefind index isn't built yet)
  const lower = q.toLowerCase();
  const quickPages = [
    { url: '/prices/', title: '机场套餐价格数据库（248条）', excerpt: '33家机场月付、年付、一次性流量包价格与单GB成本对比' },
    { url: '/tools/', title: '12个月实际预算计算器', excerpt: '按实际使用月份与单月峰值流量核算全年真实订阅支出' },
    { url: '/tools/compare/', title: '机场品牌横向比较工具', excerpt: '任意选择2至3家机场对比价格、线路、客户端与补充说明项' },
    { url: '/guide/one/', title: '一元机场真的只要一元吗？', excerpt: '基于33家样本拆解年付小包折算月价与月付起步价真相' },
    { url: '/guide/student/', title: '学生党低预算机场选购指南', excerpt: '寒暑假间歇使用场景下的9个月与12个月订阅成本模型' },
    { url: '/learn/clients/', title: '客户端兼容性查询', excerpt: '区分软件协议支持与机场是否提供通用订阅链接' },
    { url: '/learn/multiplier/', title: '机场流量倍率原理', excerpt: '全节点1倍倍率是高还是低？高倍率节点如何缩水流量' },
    { url: '/learn/timeout/', title: '节点超时与宽带排障指南', excerpt: '手机热点可用但家庭宽带超时排查清单' },
    ...brands.map((b) => ({
      url: b.url,
      title: `${b.name} 品牌档案与套餐价格`,
      excerpt: `${b.line_type} · ${b.client_support} · 优惠码：${b.coupon_code || '无'}`
    }))
  ];
  results.value = quickPages
    .filter((p) => (p.title + p.excerpt).toLowerCase().includes(lower))
    .slice(0, 10)
    .map((p) => ({ ...p, source: '站内目录索引' }));
  loading.value = false;
  if (results.value.length === 0) trackEvent('search_no_results', { query: q });
}

function onKeydown(e: KeyboardEvent) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    open.value = !open.value;
  } else if (e.key === 'Escape') {
    open.value = false;
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div class="yy-search-wrap">
    <button type="button" class="yy-search-trigger" @click="open = true" aria-label="站内搜索">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" stroke-linecap="round" />
      </svg>
      <span class="yy-search-label">搜索品牌、套餐、教程...</span>
      <kbd>Ctrl K</kbd>
    </button>

    <Teleport to="body">
      <div v-if="open" class="yy-search-backdrop" @click.self="open = false">
        <div class="yy-search-modal" role="dialog" aria-modal="true" aria-label="一元机场站内搜索">
          <div class="yy-search-head">
            <input
              v-model="query"
              type="search"
              placeholder="输入品牌名（如可信云、暮光加速）、套餐或问题（如流量倍率、优惠码）..."
              autofocus
              @input="runSearch"
            />
            <button type="button" class="yy-search-close" @click="open = false">关闭</button>
          </div>
          <div class="yy-search-body">
            <p v-if="!query" class="yy-search-hint">
              热门检索：
              <button type="button" @click="query = '可信云'; runSearch()">可信云</button>
              <button type="button" @click="query = '年付'; runSearch()">年付</button>
              <button type="button" @click="query = '优惠码'; runSearch()">优惠码</button>
              <button type="button" @click="query = '客户端'; runSearch()">客户端</button>
              <button type="button" @click="query = '超时'; runSearch()">节点超时</button>
            </p>
            <p v-else-if="loading" class="yy-search-hint">正在检索全站索引...</p>
            <p v-else-if="results.length === 0" class="yy-search-hint">
              未找到与“{{ query }}”匹配的页面。你可以前往 <a href="/prices/" @click="open = false">套餐价格库</a> 或 <a href="/brands/" @click="open = false">33家品牌档案</a> 浏览。
            </p>
            <ul v-else class="yy-search-list">
              <li v-for="item in results" :key="item.url">
                <a :href="item.url" @click="open = false">
                  <div class="yy-sr-title">{{ item.title }}</div>
                  <div class="yy-sr-excerpt" v-html="item.excerpt"></div>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.yy-search-wrap {
  display: flex;
  align-items: center;
  margin-right: 12px;
}
.yy-search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
  color: var(--yy-slate);
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.2s, color 0.2s;
}
.yy-search-trigger:hover {
  border-color: var(--yy-primary);
  color: var(--yy-primary);
}
.yy-search-trigger kbd {
  font-size: 11px;
  padding: 1px 5px;
  border-radius: 5px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
}
@media (max-width: 960px) {
  .yy-search-label, .yy-search-trigger kbd { display: none; }
  .yy-search-trigger { padding: 0 9px; }
}
.yy-search-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: rgba(16, 30, 56, 0.52);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 72px 14px 20px;
}
.yy-search-modal {
  width: 100%;
  max-width: 640px;
  background: var(--yy-white);
  border: 1px solid var(--yy-border);
  border-radius: 18px;
  box-shadow: var(--yy-shadow-lg);
  overflow: hidden;
}
.yy-search-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--yy-border);
}
.yy-search-head input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
  color: var(--yy-navy);
}
.yy-search-close {
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
  color: var(--yy-slate);
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12.5px;
  cursor: pointer;
}
.yy-search-body {
  max-height: 62vh;
  overflow-y: auto;
  padding: 14px 16px;
}
.yy-search-hint {
  font-size: 13.5px;
  color: var(--yy-slate);
  margin: 4px 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.yy-search-hint button {
  border: 1px solid var(--yy-border);
  background: var(--yy-primary-soft);
  color: var(--yy-primary);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 12.5px;
  cursor: pointer;
}
.yy-search-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.yy-search-list a {
  display: block;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--yy-border);
  text-decoration: none;
  transition: border-color 0.15s, background 0.15s;
}
.yy-search-list a:hover {
  border-color: var(--yy-primary);
  background: var(--yy-primary-soft);
}
.yy-sr-title {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--yy-navy);
  margin-bottom: 4px;
}
.yy-sr-excerpt {
  font-size: 12.5px;
  color: var(--yy-slate);
  line-height: 1.5;
}
</style>
