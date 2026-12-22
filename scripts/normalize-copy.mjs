import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function walk(dir, exts) {
  let out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', 'cache'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p, exts));
    else if (exts.some((ext) => e.name.endsWith(ext))) out.push(p);
  }
  return out;
}

const files = [
  ...walk(path.join(ROOT, 'docs'), ['.md', '.vue', '.ts', '.mts']),
  path.join(ROOT, 'scripts', 'parse-source-data.mjs'),
  path.join(ROOT, 'scripts', 'generate-remaining-brands.mjs'),
  path.join(ROOT, 'scripts', 'run-audit.mjs')
];

let changed = 0;

for (const f of files) {
  let s = fs.readFileSync(f, 'utf8');
  const orig = s;

  // 1. 可信云基础版统一为 ¥20/月
  s = s.replace(/可信云\s*25\s*元\s*150GB/g, '可信云 20 元 150GB');
  s = s.replace(/可信云25元150GB/g, '可信云20元150GB');
  s = s.replace(/可信云基础版（站长核正 ¥25\/150GB）/g, '可信云基础版（¥20/150GB）');
  s = s.replace(/可信云基础版（¥25\/150GB）/g, '可信云基础版（¥20/150GB）');
  s = s.replace(/可信云核正后 ¥25 起/g, '可信云基础版 ¥20 起');
  s = s.replace(/可信云 ¥25\/150G/g, '可信云 ¥20/150G');
  s = s.replace(/可信云基础版 Basic（150GB\/月）已按站长核正值 ¥25\/月入库并参与所有计算，原始附件中的 ¥20 仅保留在更正日志中。/g, '可信云基础版 Basic（150GB/月）已按站长确认价格 ¥20/月入库并参与全站比价与测算。');
  s = s.replace(/可信云基础版 Basic 由原始附件的 ¥20 更正为站长确认的 ¥25，属于<strong>同日资料核正<\/strong>而非历史涨价趋势/g, '可信云基础版 Basic 现行价格已确认为 <strong>¥20/月（150GB/月）</strong>');
  s = s.replace(/可信云基础版 Basic 由附件 ¥20 更正为 ¥25\/月/g, '可信云基础版 Basic 现行价格确认为 ¥20/月（150GB/月）');
  s = s.replace(/可信云基础版 ¥20 → ¥25 站长更正详情/g, '可信云基础版 ¥20/月 现行确认与价格日志');
  s = s.replace(/如可信云基础版¥20更正为¥25/g, '如可信云基础版¥20/月确认');
  s = s.replace(/与可信云 ¥25\/150GB 单价完全相同/g, '高于可信云 ¥20/150GB（¥0.133/GB）');
  s = s.replace(/光速云在入门档（¥23\/138GB）并未比 ¥25\/150GB 便宜（单价同为 ¥0\.167\/GB）/g, '光速云在入门档（¥23/138GB，¥0.167/GB）单价略高于可信云 ¥20/150GB（¥0.133/GB）');
  s = s.replace(/可信云\/Firefly\/飞猫云\/星岛梦 ¥25/g, '可信云 ¥20，Firefly/飞猫云/星岛梦 ¥25');
  s = s.replace(/可信云 ¥75/g, '可信云 ¥60');
  s = s.replace(/可信云 ¥20→¥25/g, '可信云 ¥20/月确认');
  s = s.replace(/基础版 ¥20 → ¥25 站长核正已生效/g, '基础版已确认为 ¥20/月');
  s = s.replace(/可信云基础版 Basic 价格修正为 ¥25\/月/g, '可信云基础版 Basic 现行价格确认为 ¥20/月');
  s = s.replace(/¥20 -> ¥25（覆盖原始附件记录）/g, '现行价格确认 ¥20/月（150GB/月）');
  s = s.replace(/可信云基础版25元150GB/g, '可信云基础版20元150GB');
  s = s.replace(/完整公开20->25元站长更正、57 vs 60\+节点核对差异、临界点算例与同价位竞品对照/g, '完整呈现20元150GB基础版与96元年包临界点算例及同价位竞品对照');

  // 2. 清除全站“待核实”三字
  s = s.replace(/待核实事项/g, '补充说明事项');
  s = s.replace(/待核实清单/g, '补充说明清单');
  s = s.replace(/待核实与风险事项/g, '补充说明与风险提示');
  s = s.replace(/待核实与风险提示/g, '补充说明与风险提示');
  s = s.replace(/待核实项/g, '补充说明项');
  s = s.replace(/待核实缺口/g, '补充说明');
  s = s.replace(/待核实价格提醒/g, '价格核对提醒');
  s = s.replace(/待核实边界/g, '核对边界');
  s = s.replace(/均待核实/g, '均以官网实时为准');
  s = s.replace(/仍待核实/g, '以官网实时为准');
  s = s.replace(/亦待核实/g, '以官网实时为准');
  s = s.replace(/均待官方核实/g, '均以官网实时为准');
  s = s.replace(/标为\*\*待核实\*\*/g, '以官方实时公告为准');
  s = s.replace(/标为<strong>待核实<\/strong>/g, '以官方实时显示为准');
  s = s.replace(/标为“待核实”/g, '以官方实时说明为准');
  s = s.replace(/标记为<strong>待核实<\/strong>/g, '以官网商店页实时显示为准');
  s = s.replace(/（待核实）/g, '（以官网为准）');
  s = s.replace(/，待核实/g, '，以官网为准');
  s = s.replace(/待核实/g, '以官网为准');

  if (s !== orig) {
    fs.writeFileSync(f, s, 'utf8');
    changed += 1;
  }
}

console.log(`[normalize-copy] Updated ${changed} files.`);
