<script setup lang="ts">
import { computed, ref } from 'vue';
import { brands, offers, coupons, CYCLE_LABELS } from '../data-loader';
import BudgetCalculator from './BudgetCalculator.vue';
import DataCharts from './DataCharts.vue';
import { trackEvent } from '../analytics';

const activeCycleTab = ref<'monthly' | 'yearly' | 'onetime'>('monthly');
const activeRankTab = ref<'recommend' | 'per_gb'>('recommend');
const copiedKxy = ref(false);

const priorityBrands = computed(() =>
  brands
    .filter((b) => b.home_priority)
    .sort((a, b) => a.home_priority - b.home_priority)
);

const topRankedBrands = computed(() => brands.slice(0, 10));

const cycleTabOffers = computed(() => {
  return offers
    .filter((o) => o.billing_cycle === activeCycleTab.value && !o.is_custom && typeof o.price_cny === 'number')
    .sort((a, b) => {
      const ra = a.brand_rank ?? 999;
      const rb = b.brand_rank ?? 999;
      if (ra <= 5 || rb <= 5) {
        if (ra !== rb) return ra - rb;
      }
      return a.price_cny - b.price_cny;
    })
    // 每个品牌在速览里取该周期最低档，确保前5名品牌依次清晰呈现
    .filter((o, idx, arr) => arr.findIndex((x) => x.brand_id === o.brand_id) === idx)
    .slice(0, 8);
});

const lowBudgetTopRanking = computed(() => {
  const stdMonthly = offers.filter(
    (o) => o.billing_cycle === 'monthly' && !o.is_custom && o.verification_status !== 'needs_verification' && o.monthly_gb >= 100
  );
  return [...stdMonthly]
    .sort((a, b) => a.price_cny / a.monthly_gb - b.price_cny / b.monthly_gb)
    .slice(0, 8);
});

async function copyKxyCoupon() {
  try {
    await navigator.clipboard.writeText('keyun888');
    copiedKxy.value = true;
    trackEvent('coupon_copy', { brand_id: 'kexinyun', code: 'keyun888' });
    setTimeout(() => (copiedKxy.value = false), 2000);
  } catch {
    copiedKxy.value = false;
  }
}

const faqs = [
  {
    q: '一元机场真的存在“一元/月”的常规月付套餐吗？',
    a: '在2026-12-21收录的33家品牌、248条真实套餐样本中，没有经过核实的“¥1/月”常规月付套餐。本站命名“一元机场”代表“每一元，都花得明明白白”的低预算决策定位；当前样本中常规月付入门区间为¥14.9–¥25/月，年付小包折合月均最低约¥6.58/月（¥79/年）。'
  },
  {
    q: '商业主推的可信云会影响站内价格排行榜和计算器结果吗？',
    a: '不会。商业主推展位与客观排序系统完全分离。价格数据库、满额单价排行与12个月预算计算器严格依据真实标价与数学公式排序，不加任何隐蔽商业权重。'
  },
  {
    q: '学生党只在寒暑假之外的9个月使用，买年付小包还是月付更省？',
    a: '取决于峰值月流量。如果每月用量不超过60GB，¥79–¥99的年付小包全年总支出显著低于按月支付9个月（通常需¥160–¥225）；但如果单月需要120GB以上，年付小包额度不足，仍应按需购买月付。'
  },
  {
    q: '看到不少品牌标注“仅提供专属客户端”，这对使用有什么影响？',
    a: '专属客户端适合新手下载登录即用，免去导入订阅步骤；但无法直接导入 Clash Verge Rev、Shadowrocket、OpenClash 等第三方客户端或软路由。购买前建议先查本站客户端兼容性表。'
  },
  {
    q: '本站资料里的带宽（如2.5Gbps）和流媒体解锁是实测结果吗？',
    a: '不是。品牌资料中标注的带宽峰值、原生IP与流媒体支持均明确注明来源于品牌原始资料或截图，并非本站长周期实测结果，本站也不承诺任何平台长期稳定解锁。'
  }
];

const featuredArticles = [
  { title: '一元机场真的只要一元吗？33家真实样本价格真相拆解', href: '/guide/one/', tag: '价格研究', desc: '拆解年付折算月价、限量试用品与常规月付起步价的结构差异。' },
  { title: '2026年便宜机场如何选择？从10元到30元档位避坑指南', href: '/guide/2026-budget-guide/', tag: '核心专题', desc: '用12个月真实总成本替代单月标价，核对倍率、客户端与退款条款。' },
  { title: '学生党一年需要多少机场预算？寒暑假停用成本模型', href: '/guide/student/', tag: '学生专题', desc: '对比9个月在校与12个月连续使用在年付小包、月付与一次性包下的真实花费。' },
  { title: '可信云20元150GB与96元年包深度分析', href: '/guide/kexinyun-basic-analysis/', tag: '品牌深研', desc: '完整拆解可信云全IEPL资料、4.80个月临界点与57/60+节点分布详情。' },
  { title: '一次性流量包适合长期使用吗？与周期清零套餐回本测算', href: '/guide/rollover/', tag: '流量策略', desc: '什么时候买永久不限时包更省，什么时候反而比年付贵一倍。' },
  { title: '手机热点可用但宽带超时？节点超时四层排查清单', href: '/learn/timeout/', tag: '排障教程', desc: '从系统时间、本地代理冲突、DNS污染到运营商UDP/宽带限速逐项定位。' }
];
</script>

<template>
  <div class="yy-home" data-pagefind-body>
    <!-- 首屏 Hero：左文右3D蓝白纸飞机主视觉 -->
    <section class="yy-hero">
      <div class="yy-container yy-hero-grid">
        <div class="yy-hero-copy">
          <div class="yy-hero-eyebrow">
            <span class="yy-badge yy-badge-blue">独立第三方价格研究平台</span>
            <span class="yy-eyebrow-note">收录 33 家品牌 · 248 条套餐记录 · 更新于 2026-12-21</span>
          </div>
          <h1 class="yy-hero-h1">
            <span class="yy-h1-navy">一元机场</span><span class="yy-h1-blue">选购指南</span>
          </h1>
          <p class="yy-hero-slogan">每一元，都花得明明白白。</p>
          <p class="yy-hero-lead">
            按<strong>真实使用月份、单月峰值流量与闲置损耗</strong>核算全年订阅成本，而不是只看宣传月均价。
            说明：本站为独立消费研究平台，当前33家真实样本中<strong>并无经核实的 ¥1/月 常规月付套餐</strong>，入门常规月付多在 ¥15–¥25/月，年付小包最低 ¥79/年（折合 ¥6.58/月）。
          </p>
          <div class="yy-hero-actions">
            <a href="/prices/" class="yy-btn yy-btn-primary">查看套餐价格</a>
            <a href="/tools/compare/" class="yy-btn yy-btn-secondary">对比品牌</a>
          </div>
        </div>

        <div class="yy-hero-visual">
          <div class="yy-hero-img-frame yy-float">
            <img
              src="/images/hero-plane.jpg"
              alt="一元机场蓝色立体折纸飞机与透明玻璃人民币硬币主视觉插画"
              width="800"
              height="600"
              fetchpriority="high"
              decoding="async"
            />
          </div>
        </div>
      </div>

      <!-- 首屏下方：横向悬浮白色四功能快捷入口栏（蓝、绿、紫、橙） -->
      <div class="yy-container">
        <nav class="yy-quick-dock" aria-label="核心功能快捷入口">
          <a href="/prices/" class="yy-qd-item">
            <span class="yy-qd-icon yy-ic-blue" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                <path d="M4 20h16M7 16V9M12 16V5M17 16v-4" stroke-linecap="round" />
              </svg>
            </span>
            <div>
              <strong>价格排行</strong>
              <span>248条真实套餐按单价排序</span>
            </div>
          </a>
          <a href="/tools/compare/" class="yy-qd-item">
            <span class="yy-qd-icon yy-ic-green" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                <rect x="3" y="4" width="8" height="16" rx="2" />
                <rect x="13" y="4" width="8" height="16" rx="2" />
              </svg>
            </span>
            <div>
              <strong>品牌对比</strong>
              <span>2-3家线路/客户端/退款对照</span>
            </div>
          </a>
          <a href="/tools/" class="yy-qd-item">
            <span class="yy-qd-icon yy-ic-purple" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                <rect x="4" y="3" width="16" height="18" rx="3" />
                <path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2" stroke-linecap="round" />
              </svg>
            </span>
            <div>
              <strong>预算计算器</strong>
              <span>12个月真实用量与停用月测算</span>
            </div>
          </a>
          <a href="/learn/" class="yy-qd-item">
            <span class="yy-qd-icon yy-ic-orange" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <div>
              <strong>新手指南</strong>
              <span>倍率、客户端兼容与排障教程</span>
            </div>
          </a>
        </nav>
      </div>
    </section>

    <!-- 模块 01 & 02：精选优先关注品牌 + 月付/年付/一次性切换 -->
    <section class="yy-section">
      <div class="yy-container">
        <div class="yy-sec-head">
          <div>
            <span class="yy-sec-kicker">01 · 优先关注品牌档案</span>
            <h2>精选机场套餐与五家优先观察品牌</h2>
          </div>
          <a href="/brands/" class="yy-more-link">查看全部33家品牌 →</a>
        </div>

        <div class="yy-priority-grid">
          <article v-for="b in priorityBrands" :key="b.brand_id" class="yy-card yy-pcard" :class="{ 'is-featured': b.is_primary_partner }">
            <div class="yy-pcard-top">
              <span v-if="b.is_primary_partner" class="yy-badge yy-badge-blue">TOP 1 · 主推</span>
              <span v-else class="yy-badge yy-badge-purple">TOP {{ b.home_priority }}</span>
              <span class="yy-pcard-line">{{ b.line_type.slice(0, 14) }}</span>
            </div>
            <h3><a :href="b.url">{{ b.name }}</a></h3>
            <div class="yy-pcard-prices">
              <div>
                <span>月付起步</span>
                <strong>{{ b.min_monthly_price ? `¥${b.min_monthly_price}` : '官网查看' }}</strong>
              </div>
              <div>
                <span>年付小包</span>
                <strong>{{ b.min_yearly_price ? `¥${b.min_yearly_price}` : '以官网为准' }}</strong>
              </div>
            </div>
            <ul class="yy-pcard-facts">
              <li>倍率：{{ b.traffic_multiplier_raw }}</li>
              <li>客户端：{{ b.client_mode === 'exclusive_only' ? '专属端（无订阅链接）' : b.client_support.slice(0, 18) }}</li>
              <li>优惠码：<code>{{ b.coupon_code || '暂无' }}</code></li>
            </ul>
            <div class="yy-pcard-acts">
              <a :href="b.url" class="yy-btn yy-btn-ghost yy-pcard-btn">查看档案</a>
              <a
                :href="b.affiliate_url"
                target="_blank"
                rel="nofollow sponsored noopener"
                class="yy-btn yy-btn-secondary yy-pcard-btn"
                @click="trackEvent('affiliate_click', { brand_id: b.brand_id, context: 'home_priority_card' })"
              >官网核对</a>
            </div>
          </article>
        </div>

        <!-- 02：月付 / 年付 / 一次性 客观切换表 -->
        <div class="yy-cycle-panel">
          <div class="yy-cp-head">
            <div>
              <span class="yy-sec-kicker">02 · 按付款周期即时比价</span>
              <h3>月付、年付、一次性流量包低价速览</h3>
            </div>
            <div class="yy-seg-tabs" role="tablist" aria-label="套餐周期切换">
              <button type="button" :class="{ active: activeCycleTab === 'monthly' }" @click="activeCycleTab = 'monthly'">月付套餐</button>
              <button type="button" :class="{ active: activeCycleTab === 'yearly' }" @click="activeCycleTab = 'yearly'">年付套餐</button>
              <button type="button" :class="{ active: activeCycleTab === 'onetime' }" @click="activeCycleTab = 'onetime'">一次性流量包</button>
            </div>
          </div>

          <div class="yy-table-wrap">
            <table class="yy-table">
              <thead>
                <tr>
                  <th>品牌</th>
                  <th>套餐名称</th>
                  <th>标价</th>
                  <th>流量额度</th>
                  <th>满额理论单价</th>
                  <th>接入与提示</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="o in cycleTabOffers" :key="o.plan_id">
                  <td><a :href="`/brands/${o.brand_id}/`" class="yy-tlink"><strong>{{ o.brand_name }}</strong></a></td>
                  <td>{{ o.plan_name }}</td>
                  <td><strong style="color:var(--yy-primary);">¥{{ o.price_cny }}</strong></td>
                  <td>{{ o.billing_cycle === 'onetime' ? `${o.total_gb} GB（一次性）` : `${o.monthly_gb} GB/月` }}</td>
                  <td>{{ o.total_gb ? `¥${(o.price_cny / o.total_gb).toFixed(3)}/GB` : '以官网为准' }}</td>
                  <td>
                    <span v-if="o.client_mode === 'exclusive_only'" class="yy-badge yy-badge-orange">专属客户端</span>
                    <span v-else class="yy-badge yy-badge-blue">核对订阅方式</span>
                    <span v-if="o.is_limited" class="yy-badge yy-badge-purple" style="margin-left:4px;">限时/限量</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="yy-cp-foot">
            <span>按主推与优先排名展示各品牌该周期起步档（1.可信云、2.暮光加速、3.微风网络、4.飞猫云、5.大佬云）· 1 TB = 1000 GB</span>
            <a :href="activeCycleTab === 'monthly' ? '/prices/monthly/' : activeCycleTab === 'yearly' ? '/prices/yearly/' : '/prices/lifetime/'" class="yy-more-link">
              查看全部{{ CYCLE_LABELS[activeCycleTab] }}套餐 →
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- 模块 03：可信云独立商业推荐区（明确披露，与客观排行分离） -->
    <section class="yy-section yy-section-tint">
      <div class="yy-container">
        <div class="yy-partner-spotlight">
          <div class="yy-ps-left">
            <div class="yy-ps-badges">
              <span class="yy-badge yy-badge-blue">独立商业主推展位</span>
              <span class="yy-badge yy-badge-green">基础版 ¥20/月 · 150GB</span>
            </div>
            <h2>可信云：全 IEPL 专线与 1 倍倍率核心档位详解</h2>
            <p class="yy-ps-desc">
              品牌资料标注为全 IEPL 专线、全节点 x1 流量倍率、多设备同时在线，覆盖香港/台湾/日本/新加坡/美国/马来西亚（明细57节点，官方概括称60+）。单节点标称峰值 2.5Gbps 及 Netflix/Disney+/ChatGPT/TikTok 支持均源自品牌资料，非本站长期实测保证。
            </p>
            <div class="yy-ps-plans">
              <div class="yy-ps-plan">
                <span>基础版 Basic</span>
                <strong>¥20 / 月</strong>
                <small>150GB/月 · 每30天刷新</small>
              </div>
              <div class="yy-ps-plan">
                <span>标准版 Standard</span>
                <strong>¥50 / 月</strong>
                <small>300GB/月 · 1倍倍率</small>
              </div>
              <div class="yy-ps-plan">
                <span>年费小礼包</span>
                <strong>¥96 / 年</strong>
                <small>60GB/月 · 折合¥8/月</small>
              </div>
              <div class="yy-ps-plan">
                <span>轻量不限时包</span>
                <strong>¥50 一次性</strong>
                <small>50GB · 以官网实时库存为准</small>
              </div>
            </div>
          </div>
          <div class="yy-ps-right">
            <div class="yy-ps-coupon-box">
              <span>可信云资料优惠码</span>
              <div class="yy-ps-code-row">
                <code>keyun888</code>
                <button type="button" @click="copyKxyCoupon">{{ copiedKxy ? '已复制' : '复制' }}</button>
              </div>
              <small>具体适用套餐与续费口径以结账页实时提示为准。</small>
            </div>
            <a
              href="https://work.kosingaff.com/#/?code=rjPHiANt"
              target="_blank"
              rel="nofollow sponsored noopener"
              class="yy-btn yy-btn-primary"
              style="width:100%;"
              @click="trackEvent('affiliate_click', { brand_id: 'kexinyun', context: 'home_spotlight' })"
            >前往可信云注册</a>
            <div class="yy-ps-sub-acts">
              <a href="/brands/kexinyun/" class="yy-btn yy-btn-secondary" style="flex:1;font-size:13px;padding:8px;">阅读深度档案</a>
              <a href="/guide/kexinyun-vs-guangsu/" class="yy-btn yy-btn-ghost" style="flex:1;font-size:13px;padding:8px;">对比光速云</a>
            </div>
            <p class="yy-ps-disc">含推广链接，通过链接注册可能为本站带来佣金。退款细则、协议与客户端支持以官方实时公告为准。</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 模块 04 / 05 / 11：低预算价格分布图表 + 客观性价比排行 -->
    <section class="yy-section">
      <div class="yy-container">
        <div class="yy-sec-head">
          <div>
            <span class="yy-sec-kicker">04 · 真实数据库统计与客观排行</span>
            <h2>低预算价格总览与入门月付每 GB 成本排行</h2>
          </div>
          <a href="/guide/price-ranking-methodology/" class="yy-more-link">排行榜口径说明 →</a>
        </div>

        <div class="yy-two-col">
          <DataCharts chart="monthly_dist" />
          <DataCharts chart="yearly_dist" />
        </div>

        <div class="yy-rank-panel">
          <div class="yy-cp-head" style="margin-bottom:10px;">
            <h3 style="margin:0;">{{ activeRankTab === 'recommend' ? '2026 机场品牌推荐排行榜（前10名）' : '入门月付（≥100GB/月）理论每 GB 成本纯客观排行（前8款）' }}</h3>
            <div class="yy-seg-tabs" role="tablist" aria-label="排行榜口径切换">
              <button type="button" :class="{ active: activeRankTab === 'recommend' }" @click="activeRankTab = 'recommend'">推荐排名（TOP 10）</button>
              <button type="button" :class="{ active: activeRankTab === 'per_gb' }" @click="activeRankTab = 'per_gb'">纯每GB单价排序</button>
            </div>
          </div>

          <div v-if="activeRankTab === 'recommend'" class="yy-table-wrap">
            <table class="yy-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>品牌</th>
                  <th>线路资料</th>
                  <th>月付起步</th>
                  <th>年付小包</th>
                  <th>优惠码</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="b in topRankedBrands" :key="b.brand_id">
                  <td>
                    <strong style="color:var(--yy-primary);">#{{ b.display_rank }}</strong>
                    <span v-if="b.is_primary_partner" class="yy-badge yy-badge-blue" style="margin-left:5px;">主推</span>
                  </td>
                  <td><a :href="b.url" class="yy-tlink"><strong>{{ b.name }}</strong></a></td>
                  <td>{{ b.line_type }}</td>
                  <td><strong>{{ b.min_monthly_price ? `¥${b.min_monthly_price}/月` : '官网查看' }}</strong></td>
                  <td>{{ b.min_yearly_price ? `¥${b.min_yearly_price}/年` : '以官网为准' }}</td>
                  <td><code>{{ b.coupon_code || '—' }}</code></td>
                  <td>
                    <a :href="b.url" class="yy-tlink">档案</a> ·
                    <a :href="b.affiliate_url" target="_blank" rel="nofollow sponsored noopener" class="yy-tlink">官网核对</a>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-else class="yy-table-wrap">
            <table class="yy-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>品牌与套餐</th>
                  <th>月价</th>
                  <th>月流量</th>
                  <th>理论满额单价</th>
                  <th>若每月只用40GB的实际单价</th>
                  <th>品牌核验</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(o, idx) in lowBudgetTopRanking" :key="o.plan_id">
                  <td><strong>#{{ idx + 1 }}</strong></td>
                  <td><a :href="`/brands/${o.brand_id}/`" class="yy-tlink"><strong>{{ o.brand_name }}</strong> · {{ o.plan_name }}</a></td>
                  <td>¥{{ o.price_cny }}</td>
                  <td>{{ o.monthly_gb }} GB</td>
                  <td><strong style="color:var(--yy-green);">¥{{ (o.price_cny / o.monthly_gb).toFixed(3) }}/GB</strong></td>
                  <td style="color:var(--yy-orange);">¥{{ (o.price_cny / 40).toFixed(3) }}/GB</td>
                  <td><a :href="`/brands/${o.brand_id}/`" class="yy-tlink">核对限制 →</a></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-if="activeRankTab === 'recommend'" style="margin:6px 0 0;font-size:12px;color:var(--yy-slate);">
            推荐排名顺序为：1.可信云（本站主推）→ 2.暮光加速 → 3.微风网络 → 4.飞猫云 → 5.大佬云 → 其余核验品牌；点击右上角可随时切换“纯每GB单价排序”。含推广链接，通过链接注册可能为本站带来佣金。
          </p>
        </div>
      </div>
    </section>

    <!-- 模块 07：嵌入式十二个月实际订阅成本计算器 -->
    <section class="yy-section yy-section-tint">
      <div class="yy-container">
        <div class="yy-sec-head">
          <div>
            <span class="yy-sec-kicker">05 · 核心消费决策工具</span>
            <h2>十二个月实际订阅成本计算器</h2>
          </div>
          <a href="/tools/" class="yy-more-link">打开完整工具页（支持全部248条）→</a>
        </div>
        <BudgetCalculator :compact="true" />
      </div>
    </section>

    <!-- 模块 08 / 10 / 13 / 15 / 17：专题矩阵（学生党、优惠码、客户端、排障、风控） -->
    <section class="yy-section">
      <div class="yy-container">
        <div class="yy-sec-head">
          <div>
            <span class="yy-sec-kicker">06 · 场景专题与知识百科</span>
            <h2>按预算、设备与使用习惯做决定</h2>
          </div>
          <a href="/guide/" class="yy-more-link">全部选购专题 →</a>
        </div>

        <div class="yy-topic-grid">
          <a href="/guide/student/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-blue">学生党与寒暑假</span>
            <h3>一年只用9个月，预算怎么压到¥100以内？</h3>
            <p>量化对比9个月按需月付、79-99元年付小包与一次性流量包在间歇期的资金损耗。</p>
          </a>
          <a href="/prices/coupon/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-green">优惠码与续费</span>
            <h3>20家品牌优惠码清单与首单/续费陷阱</h3>
            <p>汇总实录折扣码、年付排除条款与结账核验步骤，避免首单便宜续费翻倍。</p>
          </a>
          <a href="/learn/clients/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-purple">客户端与设备</span>
            <h3>专属客户端 vs Clash/小火箭兼容性速查</h3>
            <p>明确区分软件协议支持与机场是否下发订阅链接，避开软路由无法导入的坑。</p>
          </a>
          <a href="/learn/multiplier/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-orange">线路与流量倍率</span>
            <h3>全节点1倍倍率与IEPL专线成本解析</h3>
            <p>拆解2x/3x倍率如何让标称流量缩水，以及中转与专线在晚高峰的成本边界。</p>
          </a>
          <a href="/prices/history/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-blue">价格与资料日志</span>
            <h3>基线日志与价格更新记录</h3>
            <p>公开记录全站 33 家品牌基线价格、可信云 ¥20/月 现行确认及后续变动追踪。</p>
          </a>
          <a href="/guide/risk/" class="yy-card yy-tcard">
            <span class="yy-badge yy-badge-danger">风险与退款核对</span>
            <h3>预付风险控制与“不支持退款”条款预警</h3>
            <p>光速云、神行、极连云等资料已明确不退款；下单年付前必读的止损清单。</p>
          </a>
        </div>

        <div class="yy-two-col" style="margin-top:24px;">
          <DataCharts chart="client_mode" />
          <DataCharts chart="intermittent_cost" />
        </div>
      </div>
    </section>

    <!-- 模块 18 & 19：最新原创深度研究 + 高频自然语言问答 -->
    <section class="yy-section yy-section-tint">
      <div class="yy-container">
        <div class="yy-sec-head">
          <div>
            <span class="yy-sec-kicker">07 · 原创深度研究文章</span>
            <h2>用算例与原始资料回答核心选购问题</h2>
          </div>
          <a href="/map/" class="yy-more-link">查看全站内容地图 →</a>
        </div>

        <div class="yy-art-grid">
          <a v-for="art in featuredArticles" :key="art.href" :href="art.href" class="yy-card yy-acard">
            <span class="yy-badge yy-badge-blue">{{ art.tag }}</span>
            <h3>{{ art.title }}</h3>
            <p>{{ art.desc }}</p>
            <span class="yy-acard-go">阅读全文 →</span>
          </a>
        </div>

        <div class="yy-faq-wrap">
          <span class="yy-sec-kicker">08 · 高频自然语言问答（Answer-First）</span>
          <h2>选购前最常问的 5 个关键问题</h2>
          <div class="yy-faq-list">
            <details v-for="(item, idx) in faqs" :key="item.q" :open="idx === 0" class="yy-faq-item">
              <summary>{{ item.q }}</summary>
              <p>{{ item.a }}</p>
            </details>
          </div>
        </div>
      </div>
    </section>

    <!-- 模块 20：数据来源、编辑政策与透明声明 -->
    <section class="yy-section">
      <div class="yy-container">
        <div class="yy-trust-bar">
          <div>
            <h3>独立数据来源与商业披露原则</h3>
            <p>
              一元机场（<code>yinyuanjichang.homes</code>）为独立第三方中文机场价格研究与消费决策平台。全站33家品牌、248条套餐记录及{{ coupons.length }}条优惠码均源自可追溯的项目核对资料与站长更正日志，所有计算工具与客观排行不含隐蔽商业权重。
              站务纠错与资料更正请联系 Telegram：<strong>@yzq1529561465</strong>（仅限站务，不代表任何机场服务商客服）。
            </p>
          </div>
          <div class="yy-trust-links">
            <a href="/about/" class="yy-btn yy-btn-secondary">编辑政策与数据来源</a>
            <a href="/map/" class="yy-btn yy-btn-ghost">HTML 网站地图</a>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.yy-home {
  width: 100%;
  background: var(--yy-white);
}
.yy-hero {
  background: radial-gradient(circle at 80% 25%, #EDF5FF 0%, #F7FAFF 45%, #FFFFFF 100%);
  padding: 44px 0 32px;
  border-bottom: 1px solid var(--yy-border);
}
.dark .yy-hero {
  background: radial-gradient(circle at 80% 25%, #162544 0%, #0F172A 55%, #0B1220 100%);
}
.yy-hero-grid {
  display: grid;
  grid-template-columns: 1.08fr 0.92fr;
  gap: 36px;
  align-items: center;
}
@media (max-width: 900px) {
  .yy-hero-grid { grid-template-columns: 1fr; gap: 24px; }
  .yy-hero { padding: 28px 0 24px; }
}
.yy-hero-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.yy-eyebrow-note {
  font-size: 12.5px;
  color: var(--yy-slate);
  font-weight: 600;
}
.yy-hero-h1 {
  margin: 0 0 10px;
  font-size: clamp(32px, 4.6vw, 52px);
  line-height: 1.15;
  font-weight: 900;
  letter-spacing: -0.02em;
}
.yy-h1-navy { color: var(--yy-navy); }
.yy-h1-blue { color: var(--yy-primary); }
.yy-hero-slogan {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 700;
  color: var(--yy-navy);
}
.yy-hero-lead {
  margin: 0 0 24px;
  font-size: 15.5px;
  line-height: 1.75;
  color: var(--yy-slate);
}
.yy-hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.yy-hero-img-frame {
  border-radius: 22px;
  overflow: hidden;
  border: 1px solid rgba(35, 95, 235, 0.14);
  box-shadow: var(--yy-shadow-lg);
  background: #EDF5FF;
}
.yy-hero-img-frame img {
  display: block;
  width: 100%;
  height: auto;
  object-fit: cover;
}

/* 横向悬浮白色四功能快捷入口栏 */
.yy-quick-dock {
  margin-top: 32px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  background: var(--yy-white);
  border: 1px solid var(--yy-border);
  border-radius: 20px;
  box-shadow: var(--yy-shadow-md);
  overflow: hidden;
}
@media (max-width: 900px) { .yy-quick-dock { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 480px) { .yy-quick-dock { grid-template-columns: 1fr; } }
.yy-qd-item {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px 20px;
  text-decoration: none;
  border-right: 1px solid var(--yy-border);
  transition: background 0.18s ease;
}
.yy-qd-item:last-child { border-right: none; }
@media (max-width: 900px) {
  .yy-qd-item { border-bottom: 1px solid var(--yy-border); }
}
.yy-qd-item:hover { background: var(--yy-bg-subtle); }
.yy-qd-item strong { display: block; font-size: 15.5px; color: var(--yy-navy); margin-bottom: 2px; }
.yy-qd-item span { display: block; font-size: 12.5px; color: var(--yy-slate); }
.yy-qd-icon {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 13px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.yy-ic-blue { background: var(--yy-primary-soft); color: var(--yy-primary); }
.yy-ic-green { background: var(--yy-green-soft); color: var(--yy-green); }
.yy-ic-purple { background: var(--yy-purple-soft); color: var(--yy-purple); }
.yy-ic-orange { background: var(--yy-orange-soft); color: var(--yy-orange); }

/* 通用区块 */
.yy-section { padding: 54px 0; }
.yy-section-tint { background: var(--yy-bg-subtle); border-top: 1px solid var(--yy-border); border-bottom: 1px solid var(--yy-border); }
.yy-sec-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 12px;
  margin-bottom: 24px;
}
.yy-sec-kicker {
  display: inline-block;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  color: var(--yy-primary);
  margin-bottom: 4px;
}
.yy-sec-head h2, .yy-faq-wrap h2 {
  margin: 0;
  font-size: clamp(22px, 2.5vw, 28px);
  font-weight: 800;
  color: var(--yy-navy);
}
.yy-more-link {
  color: var(--yy-primary);
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}
.yy-more-link:hover { text-decoration: underline; }

/* 优先关注5品牌网格 */
.yy-priority-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 14px;
}
@media (max-width: 1120px) { .yy-priority-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 680px) { .yy-priority-grid { grid-template-columns: 1fr; } }
.yy-pcard {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.yy-pcard.is-featured {
  border-color: rgba(35, 95, 235, 0.42);
  background: linear-gradient(180deg, var(--yy-primary-soft) 0%, var(--yy-white) 48%);
}
.yy-pcard-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
}
.yy-pcard-line { font-size: 11.5px; color: var(--yy-slate); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.yy-pcard h3 { margin: 0; font-size: 18px; font-weight: 800; }
.yy-pcard h3 a { color: var(--yy-navy); text-decoration: none; }
.yy-pcard h3 a:hover { color: var(--yy-primary); }
.yy-pcard-prices {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 10px;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
}
.yy-pcard-prices span { display: block; font-size: 11px; color: var(--yy-slate); }
.yy-pcard-prices strong { font-size: 16px; color: var(--yy-primary); }
.yy-pcard-facts {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 12.5px;
  color: var(--yy-slate);
  line-height: 1.65;
  flex: 1;
}
.yy-pcard-acts { display: flex; gap: 6px; margin-top: 4px; }
.yy-pcard-btn {
  flex: 1;
  padding: 7px 6px;
  min-height: 36px;
  font-size: 12.5px;
  white-space: nowrap;
}

/* 周期切换区 */
.yy-cycle-panel {
  margin-top: 32px;
  padding: 22px;
  border-radius: 20px;
  border: 1px solid var(--yy-border);
  background: var(--yy-white);
  box-shadow: var(--yy-shadow-sm);
}
.yy-cp-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.yy-cp-head h3 { margin: 2px 0 0; font-size: 19px; color: var(--yy-navy); }
.yy-seg-tabs {
  display: inline-flex;
  padding: 4px;
  border-radius: 12px;
  background: var(--yy-bg-subtle);
  border: 1px solid var(--yy-border);
}
.yy-seg-tabs button {
  border: none;
  background: transparent;
  color: var(--yy-slate);
  font-size: 13.5px;
  font-weight: 700;
  padding: 7px 14px;
  border-radius: 9px;
  cursor: pointer;
}
.yy-seg-tabs button.active {
  background: var(--yy-primary);
  color: #fff;
}
.yy-cp-foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 12.5px;
  color: var(--yy-slate);
}
.yy-tlink { color: var(--yy-primary); text-decoration: none; }
.yy-tlink:hover { text-decoration: underline; }

/* 可信云商业主推展位 */
.yy-partner-spotlight {
  display: grid;
  grid-template-columns: 1.5fr 0.9fr;
  gap: 24px;
  padding: 28px;
  border-radius: 22px;
  border: 1px solid rgba(35, 95, 235, 0.28);
  background: linear-gradient(135deg, #FFFFFF 0%, #EDF5FF 100%);
  box-shadow: var(--yy-shadow-md);
}
.dark .yy-partner-spotlight {
  background: linear-gradient(135deg, #101A2E 0%, #162544 100%);
}
@media (max-width: 860px) { .yy-partner-spotlight { grid-template-columns: 1fr; padding: 20px; } }
.yy-ps-badges { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
.yy-ps-left h2 { margin: 0 0 10px; font-size: 24px; font-weight: 800; color: var(--yy-navy); }
.yy-ps-desc { margin: 0 0 18px; font-size: 14px; line-height: 1.75; color: var(--yy-slate); }
.yy-ps-plans {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
@media (max-width: 640px) { .yy-ps-plans { grid-template-columns: repeat(2, 1fr); } }
.yy-ps-plan {
  padding: 12px;
  border-radius: 14px;
  background: var(--yy-white);
  border: 1px solid var(--yy-border);
}
.yy-ps-plan span { display: block; font-size: 11.5px; color: var(--yy-slate); }
.yy-ps-plan strong { display: block; font-size: 17px; color: var(--yy-primary); margin: 3px 0; }
.yy-ps-plan small { font-size: 11.5px; color: var(--yy-slate); }
.yy-ps-right {
  display: flex;
  flex-direction: column;
  gap: 12px;
  justify-content: center;
  padding: 18px;
  border-radius: 18px;
  background: var(--yy-white);
  border: 1px solid var(--yy-border);
}
.yy-ps-coupon-box {
  padding: 12px;
  border-radius: 12px;
  background: var(--yy-primary-soft);
  border: 1px dashed var(--yy-primary);
}
.yy-ps-coupon-box span { display: block; font-size: 12px; color: var(--yy-slate); }
.yy-ps-code-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 6px 0;
}
.yy-ps-code-row code { font-size: 18px; font-weight: 800; color: var(--yy-primary); background: transparent; padding: 0; }
.yy-ps-code-row button {
  border: none;
  background: var(--yy-primary);
  color: #fff;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
}
.yy-ps-coupon-box small { font-size: 11.5px; color: var(--yy-slate); }
.yy-ps-sub-acts { display: flex; gap: 8px; }
.yy-ps-disc { margin: 0; font-size: 11.5px; line-height: 1.55; color: var(--yy-slate); }

/* 双栏与网格 */
.yy-two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
@media (max-width: 860px) { .yy-two-col { grid-template-columns: 1fr; } }
.yy-rank-panel { margin-top: 22px; }
.yy-rank-panel h3 { margin: 0 0 8px; font-size: 18px; color: var(--yy-navy); }

.yy-topic-grid, .yy-art-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
@media (max-width: 900px) { .yy-topic-grid, .yy-art-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 580px) { .yy-topic-grid, .yy-art-grid { grid-template-columns: 1fr; } }
.yy-tcard, .yy-acard {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 20px;
  text-decoration: none;
}
.yy-tcard h3, .yy-acard h3 { margin: 2px 0 0; font-size: 16.5px; font-weight: 800; color: var(--yy-navy); line-height: 1.4; }
.yy-tcard p, .yy-acard p { margin: 0; font-size: 13.5px; color: var(--yy-slate); line-height: 1.65; flex: 1; }
.yy-acard-go { font-size: 13px; font-weight: 700; color: var(--yy-primary); margin-top: 4px; }

/* FAQ */
.yy-faq-wrap { margin-top: 40px; }
.yy-faq-list { display: flex; flex-direction: column; gap: 10px; margin-top: 16px; }
.yy-faq-item {
  border: 1px solid var(--yy-border);
  border-radius: 14px;
  background: var(--yy-white);
  padding: 14px 18px;
}
.yy-faq-item summary {
  font-size: 15.5px;
  font-weight: 700;
  color: var(--yy-navy);
  cursor: pointer;
}
.yy-faq-item p {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.75;
  color: var(--yy-slate);
}

/* 底部信任条 */
.yy-trust-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding: 24px 28px;
  border-radius: 20px;
  border: 1px solid var(--yy-border);
  background: var(--yy-bg-subtle);
}
.yy-trust-bar h3 { margin: 0 0 6px; font-size: 18px; color: var(--yy-navy); }
.yy-trust-bar p { margin: 0; max-width: 760px; font-size: 13.5px; line-height: 1.75; color: var(--yy-slate); }
.yy-trust-links { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
