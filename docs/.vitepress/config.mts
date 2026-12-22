import { defineConfig } from 'vitepress';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const SITE_URL = 'https://yinyuanjichang.homes';
const SITE_INDEXABLE = process.env.SITE_INDEXABLE === 'true';

const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/brands.json'), 'utf8'));

function toCanonicalUrl(relativePath: string): string {
  let route = relativePath.replace(/\\/g, '/').replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '/');
  if (!route.startsWith('/')) route = '/' + route;
  if (route !== '/' && !route.endsWith('/')) route += '/';
  return `${SITE_URL}${route}`;
}

function buildBreadcrumbs(routePath: string, pageTitle: string) {
  const items = [{ '@type': 'ListItem', position: 1, name: '首页', item: `${SITE_URL}/` }];
  const segMap: Record<string, string> = {
    prices: '套餐比价',
    brands: '品牌档案',
    guide: '选购指南',
    learn: '使用教程',
    tools: '实用工具',
    about: '关于与政策',
    map: '网站地图'
  };
  const clean = routePath.replace(/^\/|\/$/g, '');
  if (!clean) return items;
  const parts = clean.split('/');
  if (parts[0] && segMap[parts[0]]) {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: segMap[parts[0]],
      item: `${SITE_URL}/${parts[0]}/`
    });
  }
  if (parts.length > 1) {
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: pageTitle,
      item: `${SITE_URL}/${clean}/`
    });
  }
  return items;
}

const priorityBrandLinks = brands
  .filter((b: any) => b.home_priority)
  .sort((a: any, b: any) => a.home_priority - b.home_priority)
  .map((b: any) => ({ text: `${b.name}${b.is_primary_partner ? '（主推）' : ''}`, link: b.url }));

const otherBrandLinks = brands
  .filter((b: any) => !b.home_priority)
  .map((b: any) => ({ text: b.name, link: b.url }));

export default defineConfig({
  lang: 'zh-CN',
  title: '一元机场',
  titleTemplate: ':title｜一元机场',
  description: '一元机场是独立第三方中文机场价格研究、套餐比较与消费决策平台，收录33家机场品牌与248条真实套餐记录，帮助用户按真实使用月份核算订阅成本。每一元，都花得明明白白。',
  cleanUrls: true,
  lastUpdated: false,
  appearance: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#235FEB' }],
    ['meta', { name: 'format-detection', content: 'telephone=no' }]
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: '一元机场',
    nav: [
      { text: '首页', link: '/' },
      {
        text: '套餐比价',
        activeMatch: '^/prices/',
        items: [
          { text: '套餐价格数据库', link: '/prices/' },
          { text: '月付机场专题', link: '/prices/monthly/' },
          { text: '年付机场专题', link: '/prices/yearly/' },
          { text: '一次性流量包专题', link: '/prices/lifetime/' },
          { text: '优惠码与使用说明', link: '/prices/coupon/' },
          { text: '历史价格与资料更正', link: '/prices/history/' }
        ]
      },
      {
        text: '品牌档案',
        activeMatch: '^/brands/',
        items: [
          { text: '33家机场品牌总览', link: '/brands/' },
          { text: '可信云（深度档案）', link: '/brands/kexinyun/' },
          { text: '暮光加速档案', link: '/brands/muguang/' },
          { text: '微风网络档案', link: '/brands/weifeng/' },
          { text: '飞猫云档案', link: '/brands/feimao/' },
          { text: '大佬云档案', link: '/brands/dalaoyun/' },
          { text: '光速云独立档案', link: '/brands/guangsu/' }
        ]
      },
      {
        text: '选购指南',
        activeMatch: '^/guide/',
        items: [
          { text: '选购指南总览', link: '/guide/' },
          { text: '一元机场价格真相', link: '/guide/one/' },
          { text: '2026便宜机场怎么选', link: '/guide/2026-budget-guide/' },
          { text: '学生党低预算选购', link: '/guide/student/' },
          { text: '寒暑假与间歇使用', link: '/guide/season/' },
          { text: '一次性包与周期清零', link: '/guide/rollover/' },
          { text: '订阅与预付风险', link: '/guide/risk/' }
        ]
      },
      {
        text: '使用教程',
        activeMatch: '^/learn/',
        items: [
          { text: '新手教程中心', link: '/learn/' },
          { text: '客户端兼容性查询', link: '/learn/clients/' },
          { text: '节点超时与宽带排障', link: '/learn/timeout/' },
          { text: '流量倍率原理', link: '/learn/multiplier/' },
          { text: '性能与解锁证据阅读', link: '/learn/evidence/' }
        ]
      },
      {
        text: '实用工具',
        activeMatch: '^/tools/',
        items: [
          { text: '12个月预算计算器', link: '/tools/' },
          { text: '机场品牌横向对比', link: '/tools/compare/' },
          { text: '实际流量计算器', link: '/tools/traffic/' },
          { text: '月付年付临界点', link: '/tools/breakeven/' },
          { text: '每GB真实成本计算', link: '/tools/per-gb/' }
        ]
      }
    ],
    sidebar: {
      '/prices/': [
        {
          text: '套餐价格数据库',
          items: [
            { text: '全部套餐比价库', link: '/prices/' },
            { text: '月付机场专题', link: '/prices/monthly/' },
            { text: '年付机场专题', link: '/prices/yearly/' },
            { text: '一次性流量包专题', link: '/prices/lifetime/' },
            { text: '优惠码与续费限制', link: '/prices/coupon/' },
            { text: '历史价格与资料更正', link: '/prices/history/' }
          ]
        },
        {
          text: '配套决策工具',
          items: [
            { text: '12个月预算计算器', link: '/tools/' },
            { text: '品牌横向比较', link: '/tools/compare/' },
            { text: '月付年付临界点', link: '/tools/breakeven/' }
          ]
        }
      ],
      '/brands/': [
        {
          text: '品牌数据库',
          items: [{ text: '全部33家品牌总览', link: '/brands/' }]
        },
        {
          text: '首页优先关注品牌',
          items: priorityBrandLinks
        },
        {
          text: '其余28家品牌档案',
          collapsed: false,
          items: otherBrandLinks
        }
      ],
      '/guide/': [
        {
          text: '核心消费研究',
          items: [
            { text: '选购指南总览', link: '/guide/' },
            { text: '一元机场真的只要一元吗', link: '/guide/one/' },
            { text: '2026便宜机场如何选择', link: '/guide/2026-budget-guide/' },
            { text: '10元/20元/30元档位差异', link: '/guide/price-tiers-10-20-30/' },
            { text: '学生党一年预算指南', link: '/guide/student/' },
            { text: '寒暑假与3个月间歇使用', link: '/guide/season/' },
            { text: '月付和年付临界点对比', link: '/guide/monthly-vs-yearly/' },
            { text: '一次性流量包与周期清零', link: '/guide/rollover/' },
            { text: '100GB与150GB够用多久', link: '/guide/traffic-100g-150g/' },
            { text: '便宜中转与专线成本差异', link: '/guide/cheap-vs-iepl/' },
            { text: '低预算备用机场选购', link: '/guide/backup-airport/' },
            { text: '订阅风险与停服应对', link: '/guide/risk/' }
          ]
        },
        {
          text: '重点品牌对比与专项',
          items: [
            { text: '可信云20元150GB深度分析', link: '/guide/kexinyun-basic-analysis/' },
            { text: '可信云96元年包适用分析', link: '/guide/kexinyun-annual-96-analysis/' },
            { text: '可信云与光速云套餐对比', link: '/guide/kexinyun-vs-guangsu/' },
            { text: '暮光加速与微风网络比较', link: '/guide/muguang-vs-weifeng/' },
            { text: '飞猫云与大佬云接入比较', link: '/guide/feimao-vs-dalaoyun/' },
            { text: '机场价格排行榜怎么看', link: '/guide/price-ranking-methodology/' },
            { text: '2027低预算机场前瞻', link: '/guide/2027-outlook/' }
          ]
        }
      ],
      '/learn/': [
        {
          text: '使用教程与技术百科',
          items: [
            { text: '新手教程中心', link: '/learn/' },
            { text: '客户端兼容性查询', link: '/learn/clients/' },
            { text: '节点超时与宽带排障', link: '/learn/timeout/' },
            { text: '流量倍率原理与1倍解读', link: '/learn/multiplier/' },
            { text: '性能与解锁证据阅读法', link: '/learn/evidence/' },
            { text: '测速很快为何体验不好', link: '/learn/speedtest-vs-experience/' },
            { text: '不限设备与流量共享真相', link: '/learn/device-limit-myth/' }
          ]
        }
      ],
      '/tools/': [
        {
          text: '独立消费决策工具',
          items: [
            { text: '12个月实际预算计算器', link: '/tools/' },
            { text: '机场品牌横向比较', link: '/tools/compare/' },
            { text: '实际流量需求计算器', link: '/tools/traffic/' },
            { text: '月付年付临界点计算', link: '/tools/breakeven/' },
            { text: '每GB真实成本计算器', link: '/tools/per-gb/' }
          ]
        }
      ],
      '/about/': [
        {
          text: '透明与合规说明',
          items: [
            { text: '关于一元机场与编辑政策', link: '/about/' },
            { text: 'HTML 网站地图', link: '/map/' },
            { text: '历史价格与资料更正', link: '/prices/history/' }
          ]
        }
      ]
    },
    outline: {
      level: [2, 3],
      label: '本页目录'
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇'
    },
    darkModeSwitchLabel: '明暗主题',
    lightModeSwitchTitle: '切换到浅色模式',
    darkModeSwitchTitle: '切换到深色模式',
    sidebarMenuLabel: '栏目目录',
    returnToTopLabel: '返回顶部',
    notFound: {
      code: '404',
      title: '页面未找到',
      quote: '你访问的页面可能已迁移或链接输入有误。你可以返回首页，或直接前往套餐价格数据库与 33 家品牌档案继续浏览。',
      linkLabel: '返回一元机场首页',
      linkText: '返回首页'
    },
    footer: {
      message: '独立第三方机场价格研究与消费决策平台 · 含推广链接，通过链接注册可能为本站带来佣金 · 站务纠错 TG：@yzq1529561465（非任何机场客服）',
      copyright: '© 2026 一元机场 (yinyuanjichang.homes) · 每一元，都花得明明白白。'
    }
  },
  transformHead({ pageData }) {
    const fm = pageData.frontmatter || {};
    const canonical = toCanonicalUrl(pageData.relativePath);
    const routePath = canonical.replace(SITE_URL, '');
    const isHome = routePath === '/';
    const pageTitle = fm.seoTitle || (isHome
      ? '一元机场｜2026便宜机场推荐、低价机场排名与套餐价格对比'
      : `${pageData.title || '一元机场'}｜一元机场`);
    const desc = fm.description || pageData.description || '一元机场是独立第三方中文机场价格研究、套餐比较与消费决策平台。';
    const robots = SITE_INDEXABLE && fm.noindex !== true ? 'index, follow' : 'noindex, nofollow';

    const heads: any[] = [
      ['meta', { name: 'robots', content: robots }],
      ['link', { rel: 'canonical', href: canonical }],
      ['meta', { property: 'og:type', content: fm.pageType === 'article' ? 'article' : 'website' }],
      ['meta', { property: 'og:site_name', content: '一元机场' }],
      ['meta', { property: 'og:locale', content: 'zh_CN' }],
      ['meta', { property: 'og:title', content: pageTitle }],
      ['meta', { property: 'og:description', content: desc }],
      ['meta', { property: 'og:url', content: canonical }],
      ['meta', { property: 'og:image', content: `${SITE_URL}/images/og-cover.jpg` }],
      ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
      ['meta', { name: 'twitter:title', content: pageTitle }],
      ['meta', { name: 'twitter:description', content: desc }],
      ['meta', { name: 'twitter:image', content: `${SITE_URL}/images/og-cover.jpg` }]
    ];

    if (isHome) {
      heads.push(['link', { rel: 'preload', as: 'image', href: '/images/hero-plane.jpg' }]);
    }

    // 构造真实且与可见内容一致的 JSON-LD @graph
    const graph: any[] = [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: '一元机场',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/logo.svg`
        },
        description: '独立第三方中文机场价格研究、套餐比较与消费决策平台',
        sameAs: ['https://t.me/yzq1529561465']
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: '一元机场',
        inLanguage: 'zh-CN',
        publisher: { '@id': `${SITE_URL}/#organization` }
      },
      {
        '@type': 'WebPage',
        '@id': `${canonical}#webpage`,
        url: canonical,
        name: pageTitle,
        description: desc,
        inLanguage: 'zh-CN',
        isPartOf: { '@id': `${SITE_URL}/#website` },
        dateModified: fm.updatedAt || '2026-12-21'
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonical}#breadcrumb`,
        itemListElement: buildBreadcrumbs(routePath, pageData.title || '一元机场')
      }
    ];

    if (fm.pageType === 'article' || fm.pageType === 'brand') {
      graph.push({
        '@type': 'Article',
        '@id': `${canonical}#article`,
        headline: pageData.title || pageTitle,
        description: desc,
        inLanguage: 'zh-CN',
        datePublished: fm.publishedAt || '2026-12-21',
        dateModified: fm.updatedAt || '2026-12-21',
        mainEntityOfPage: { '@id': `${canonical}#webpage` },
        publisher: { '@id': `${SITE_URL}/#organization` },
        author: { '@id': `${SITE_URL}/#organization` }
      });
    }

    if (fm.pageType === 'directory' || isHome) {
      graph.push({
        '@type': 'ItemList',
        '@id': `${canonical}#brand-list`,
        name: isHome ? '一元机场首页优先关注品牌' : '一元机场收录33家机场品牌列表',
        numberOfItems: isHome ? 5 : brands.length,
        itemListElement: (isHome
          ? brands.filter((b: any) => b.home_priority).sort((a: any, b: any) => a.home_priority - b.home_priority)
          : brands
        ).map((b: any, i: number) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: b.name,
          url: `${SITE_URL}${b.url}`
        }))
      });
    }

    if (Array.isArray(fm.faqs) && fm.faqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        '@id': `${canonical}#faq`,
        mainEntity: fm.faqs.map((item: { q: string; a: string }) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a
          }
        }))
      });
    }

    heads.push([
      'script',
      { type: 'application/ld+json' },
      JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    ]);

    return heads;
  }
});
