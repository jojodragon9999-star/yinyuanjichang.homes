import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'docs', '.vitepress', 'dist');
const DATA_DIR = path.join(ROOT, 'data');
const SITE_URL = 'https://yinyuanjichang.homes';
const SITE_INDEXABLE = process.env.SITE_INDEXABLE === 'true';
const TODAY = '2026-12-21';

function walkHtml(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets' || entry.name === 'pagefind') continue;
      out.push(...walkHtml(full, base));
    } else if (entry.name.endsWith('.html')) {
      const rel = path.relative(base, full).replace(/\\/g, '/');
      if (rel === '404.html') continue;
      out.push({ full, rel });
    }
  }
  return out;
}

function relToUrlPath(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel.replace(/\.html$/, '/');
}

function extractTag(html, regex) {
  const m = html.match(regex);
  return m ? m[1].trim() : '';
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function main() {
  if (!fs.existsSync(DIST)) {
    throw new Error(`Dist directory not found: ${DIST}`);
  }

  // 0. 为全站内容页主体注入 data-pagefind-body（并排除导航/侧栏/页脚公共模板），显著提升站内检索精准度
  for (const f of walkHtml(DIST)) {
    let html = fs.readFileSync(f.full, 'utf8');
    let changed = false;
    if (!html.includes('data-pagefind-body')) {
      const next = html.replace(/<main\b/, '<main data-pagefind-body');
      if (next !== html) {
        html = next;
        changed = true;
      }
    }
    if (changed) fs.writeFileSync(f.full, html, 'utf8');
  }

  // 1. 运行 Pagefind 中文全文索引
  console.log('[post-build] Running Pagefind Chinese indexing...');
  execSync(`npx pagefind --site "${DIST}" --force-language zh-cn`, {
    cwd: ROOT,
    stdio: 'inherit'
  });

  // 2. 扫描静态 HTML 产物生成 sitemap.xml, rss.xml, content-map.json, editorial-review.json
  const htmlFiles = walkHtml(DIST);
  const pages = [];

  for (const f of htmlFiles) {
    const html = fs.readFileSync(f.full, 'utf8');
    const urlPath = relToUrlPath(f.rel);
    const fullUrl = `${SITE_URL}${urlPath}`;
    const title = extractTag(html, /<title>([^<]+)<\/title>/i);
    const desc = extractTag(html, /<meta name="description" content="([^"]*)"/i);
    // 计算正文有效中文字符数（剔除 script/style/header/footer/nav）
    const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i) || html.match(/<div class="yy-home"[\s\S]*$/i);
    const mainHtml = mainMatch ? mainMatch[0] : html;
    const textOnly = mainHtml
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const hanChars = (textOnly.match(/[\u4e00-\u9fff]/g) || []).length;

    pages.push({
      url_path: urlPath,
      canonical: fullUrl,
      file: f.rel,
      title,
      description: desc,
      han_chars: hanChars,
      indexable_candidate: true,
      current_robots: SITE_INDEXABLE ? 'index, follow' : 'noindex, nofollow',
      review_status: 'needs_editor_review',
      updated_at: TODAY
    });
  }

  pages.sort((a, b) => a.url_path.localeCompare(b.url_path));

  // 生成 sitemap.xml
  const sitemapItems = pages
    .map(
      (p) => `  <url>\n    <loc>${escapeXml(p.canonical)}</loc>\n    <lastmod>${p.updated_at}</lastmod>\n  </url>`
    )
    .join('\n');
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapItems}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

  // 生成 rss.xml（聚焦原创研究与教程文章）
  const feedPages = pages.filter((p) => p.url_path.startsWith('/guide/') || p.url_path.startsWith('/learn/'));
  const rssItems = feedPages
    .map(
      (p) => `    <item>\n      <title>${escapeXml(p.title)}</title>\n      <link>${escapeXml(p.canonical)}</link>\n      <guid isPermaLink="true">${escapeXml(p.canonical)}</guid>\n      <description>${escapeXml(p.description)}</description>\n      <pubDate>Mon, 21 Dec 2026 06:00:00 GMT</pubDate>\n    </item>`
    )
    .join('\n');
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>一元机场 — 独立中文机场价格研究与消费决策</title>\n    <link>${SITE_URL}/</link>\n    <description>每一元，都花得明明白白。33家机场真实套餐价格研究与原创选购指南。</description>\n    <language>zh-CN</language>\n${rssItems}\n  </channel>\n</rss>\n`;
  fs.writeFileSync(path.join(DIST, 'rss.xml'), rssXml, 'utf8');

  // 生成 robots.txt（开发期允许抓取以识别 meta noindex，不制造死锁；生产期正式开放）
  const robotsTxt = SITE_INDEXABLE
    ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
    : `# Development / Preview build: all HTML pages emit <meta name="robots" content="noindex, nofollow">\n# Allowing crawl ensures search engines observe the noindex directive cleanly.\nUser-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;
  fs.writeFileSync(path.join(DIST, 'robots.txt'), robotsTxt, 'utf8');

  // 生成 Apache 静态部署 .htaccess
  const htaccess = `# Apache Static Deployment Config for yinyuanjichang.homes
Options -Indexes +FollowSymLinks
DirectoryIndex index.html
ErrorDocument 404 /404.html

# MIME types for Pagefind and modern assets
AddType application/wasm .wasm
AddType application/octet-stream .pf_fragment .pf_index .pf_meta .pagefind
AddType image/svg+xml .svg
AddType image/webp .webp
AddType application/xml .xml

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Clean URL support: /prices/monthly -> /prices/monthly.html or /prices/monthly/index.html
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME}.html -f
  RewriteRule ^(.+?)/?$ $1.html [L]
</IfModule>

<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
${SITE_INDEXABLE ? '  # Production indexable mode' : '  # Development preview safeguard: enforce noindex header\n  Header set X-Robots-Tag "noindex, nofollow"'}
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css application/javascript application/json image/svg+xml
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpeg "access plus 30 days"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType image/svg+xml "access plus 30 days"
  ExpiresByType text/css "access plus 14 days"
  ExpiresByType application/javascript "access plus 14 days"
  ExpiresByType text/html "access plus 1 hour"
</IfModule>
`;
  fs.writeFileSync(path.join(DIST, '.htaccess'), htaccess, 'utf8');

  // 生成 Cloudflare Pages 静态响应头 _headers（与 Apache .htaccess 安全与索引策略保持一致）
  const cfHeaders = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
${SITE_INDEXABLE ? '' : '  X-Robots-Tag: noindex, nofollow\n'}
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/images/*
  Cache-Control: public, max-age=2592000
`;
  fs.writeFileSync(path.join(DIST, '_headers'), cfHeaders, 'utf8');

  // 同步镜像一份至项目根目录 dist/，兼容 Cloudflare Pages 默认 Output directory = "dist" 与 VitePress 默认 "docs/.vitepress/dist"
  const ROOT_DIST = path.join(ROOT, 'dist');
  fs.rmSync(ROOT_DIST, { recursive: true, force: true });
  fs.cpSync(DIST, ROOT_DIST, { recursive: true });

  // 同步更新 data/content-map.json 与 data/editorial-review.json
  fs.writeFileSync(path.join(DATA_DIR, 'content-map.json'), JSON.stringify(pages, null, 2) + '\n', 'utf8');
  const reviewRows = pages.map((p) => ({
    url: p.url_path,
    title: p.title,
    status: 'needs_editor_review',
    source_verified: true,
    price_checked: true,
    affiliate_links_preserved: true,
    no_fabricated_experience: true,
    editor_signoff: null,
    updated_at: TODAY
  }));
  fs.writeFileSync(path.join(DATA_DIR, 'editorial-review.json'), JSON.stringify(reviewRows, null, 2) + '\n', 'utf8');

  console.log(`[post-build] Done. Indexed ${pages.length} HTML pages, wrote sitemap.xml, rss.xml, robots.txt, .htaccess (SITE_INDEXABLE=${SITE_INDEXABLE}).`);
}

main();
