# 一元机场（yinyuanjichang.homes）

独立第三方中文机场价格研究、套餐比较与消费决策平台。

- **正式域名**：`https://yinyuanjichang.homes`
- **品牌口号**：每一元，都花得明明白白。
- **技术栈**：VitePress 1.6 + Vue 3 + TypeScript + Pagefind 中文全文检索
- **数据规模**：33 家机场品牌、248 条结构化套餐记录、20 条优惠码、7 款消费决策计算器、74 个静态页面

## 本地开发与构建命令

```bash
# 安装依赖
npm install

# 本地开发预览
npm run dev

# 默认构建（开发预览模式，输出 noindex 保护）
npm run build

# 本地预览静态构建产物
npm run preview

# 运行数据与计算器单元测试
npm test

# 正式上线生产构建（开放 index, follow 与生产 Sitemap，需获站长明确授权后执行）
npm run build:prod
```

## 索引与披露说明

- 默认构建与开发预览全站启用 `<meta name="robots" content="noindex, nofollow">` 与 `.htaccess` `X-Robots-Tag: noindex, nofollow`。
- 私有审计报告（`reports/`）与原始本地资料（`sources/`）已通过 `.gitignore` 排除，不提交至公开仓库；已结构化的 `data/*.json` 随源码托管以便任意环境直接复现构建。
- 站务纠错联系 Telegram：`@yzq1529561465`（仅限本网站资料纠错，不代表任何机场服务商客服）。
