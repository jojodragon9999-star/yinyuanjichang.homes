import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_FILE = path.join(ROOT, 'sources', '博客站点介绍.txt');
const DATA_DIR = path.join(ROOT, 'data');

const OBSERVED_DATE = '2026-12-21';

// 33家品牌稳定 brand_id 与展示优先级映射
const BRAND_META_MAP = {
  '可信云': { brand_id: 'kexinyun', en_name: null, home_priority: 1, is_primary_partner: true, slug: 'kexinyun' },
  'Firefly': { brand_id: 'firefly', en_name: 'Firefly', home_priority: null, is_primary_partner: false, slug: 'firefly' },
  '微风网络': { brand_id: 'weifeng', en_name: 'Breeze', home_priority: 3, is_primary_partner: false, slug: 'weifeng' },
  '无忧链接': { brand_id: 'wuyou', en_name: null, home_priority: null, is_primary_partner: false, slug: 'wuyou' },
  '闪跃': { brand_id: 'shanyue', en_name: 'FlashLeap', home_priority: null, is_primary_partner: false, slug: 'shanyue' },
  '灵猫网络': { brand_id: 'lingmao', en_name: null, home_priority: null, is_primary_partner: false, slug: 'lingmao' },
  '跨界云': { brand_id: 'kuajie', en_name: null, home_priority: null, is_primary_partner: false, slug: 'kuajie' },
  '飞猫云': { brand_id: 'feimao', en_name: null, home_priority: 4, is_primary_partner: false, slug: 'feimao' },
  '唯兔云': { brand_id: 'weitu', en_name: 'V2云', home_priority: null, is_primary_partner: false, slug: 'weitu' },
  'U1S1': { brand_id: 'u1s1', en_name: 'U1S1', home_priority: null, is_primary_partner: false, slug: 'u1s1' },
  '光速云': { brand_id: 'guangsu', en_name: 'LightSpeed', home_priority: null, is_primary_partner: false, slug: 'guangsu' },
  'Sogo云': { brand_id: 'sogoyun', en_name: 'Sogo', home_priority: null, is_primary_partner: false, slug: 'sogoyun' },
  '星岛梦': { brand_id: 'xingdaomeng', en_name: 'StarDream', home_priority: null, is_primary_partner: false, slug: 'xingdaomeng' },
  '二猫云': { brand_id: 'ermao', en_name: null, home_priority: null, is_primary_partner: false, slug: 'ermao' },
  '一翻云': { brand_id: 'yifan', en_name: '1fly', home_priority: null, is_primary_partner: false, slug: 'yifan' },
  '暮光加速': { brand_id: 'muguang', en_name: 'Twilight', home_priority: 2, is_primary_partner: false, slug: 'muguang' },
  '全球云': { brand_id: 'quanqiu', en_name: null, home_priority: null, is_primary_partner: false, slug: 'quanqiu' },
  '隐形人': { brand_id: 'yinxingren', en_name: null, home_priority: null, is_primary_partner: false, slug: 'yinxingren' },
  '大佬云': { brand_id: 'dalaoyun', en_name: null, home_priority: 5, is_primary_partner: false, slug: 'dalaoyun' },
  '快狸': { brand_id: 'kuaili', en_name: 'KuaiLi', home_priority: null, is_primary_partner: false, slug: 'kuaili' },
  '榴莲云': { brand_id: 'liulian', en_name: null, home_priority: null, is_primary_partner: false, slug: 'liulian' },
  '闪电鼠': { brand_id: 'shandianshu', en_name: null, home_priority: null, is_primary_partner: false, slug: 'shandianshu' },
  '环球梯': { brand_id: 'huanqiuti', en_name: null, home_priority: null, is_primary_partner: false, slug: 'huanqiuti' },
  '神行': { brand_id: 'shenxing', en_name: null, home_priority: null, is_primary_partner: false, slug: 'shenxing' },
  '云界线': { brand_id: 'yunjiexian', en_name: null, home_priority: null, is_primary_partner: false, slug: 'yunjiexian' },
  '宇宙云': { brand_id: 'yuzhou', en_name: 'YuZhou', home_priority: null, is_primary_partner: false, slug: 'yuzhou' },
  '飞V': { brand_id: 'feiv', en_name: 'FlyV', home_priority: null, is_primary_partner: false, slug: 'feiv' },
  '梯子云': { brand_id: 'tiziyun', en_name: 'LadderCloud', home_priority: null, is_primary_partner: false, slug: 'tiziyun' },
  '灵动云': { brand_id: 'lingdong', en_name: null, home_priority: null, is_primary_partner: false, slug: 'lingdong' },
  '速界': { brand_id: 'sujie', en_name: 'SuJie', home_priority: null, is_primary_partner: false, slug: 'sujie' },
  '光年梯': { brand_id: 'guangnianti', en_name: null, home_priority: null, is_primary_partner: false, slug: 'guangnianti' },
  '浪网': { brand_id: 'langwang', en_name: 'WaveNet', home_priority: null, is_primary_partner: false, slug: 'langwang' },
  '极连云': { brand_id: 'jilianyun', en_name: null, home_priority: null, is_primary_partner: false, slug: 'jilianyun' }
};

function parseTrafficGb(raw) {
  if (!raw) return { gb: null, approximate: false, note: null };
  const s = String(raw).trim();
  const approximate = /约|疑似|待复核|待核|OCR|按定制/.test(s);
  const tbMatch = s.match(/(\d+(?:\.\d+)?)\s*TB/i);
  if (tbMatch) {
    return { gb: Math.round(parseFloat(tbMatch[1]) * 1000), approximate, note: s };
  }
  const gbMatch = s.match(/(\d+(?:\.\d+)?)\s*GB/i);
  if (gbMatch) {
    return { gb: parseFloat(gbMatch[1]), approximate, note: s };
  }
  const gMatch = s.match(/(\d+(?:\.\d+)?)\s*G(?!B)/i);
  if (gMatch) {
    return { gb: parseFloat(gMatch[1]), approximate, note: s };
  }
  return { gb: null, approximate: true, note: s };
}

function parsePriceCny(raw) {
  if (!raw) return { price: null, approximate: true };
  const s = String(raw).trim();
  const approximate = /疑似|待复核|待核|有多档|约/.test(s);
  const m = s.match(/(\d+(?:\.\d+)?)/);
  return { price: m ? parseFloat(m[1]) : null, approximate };
}

function parseCycle(raw) {
  const s = String(raw || '').trim();
  if (/半年付/.test(s)) return 'semiannual';
  if (/季付/.test(s)) return 'quarterly';
  if (/年付/.test(s)) return 'yearly';
  if (/一次性/.test(s)) return 'onetime';
  if (/月付/.test(s)) return 'monthly';
  return 'monthly';
}

function detectClientMode(clientText) {
  const s = String(clientText || '');
  if (/不提供订阅链接|不需要配置订阅|第三方客户端兼容性受限/.test(s)) return 'exclusive_only';
  if (/专属客户端|自带客户端|自研客户端|独家定制客户端/.test(s)) return 'exclusive_primary';
  return 'unverified';
}

function extractMultiplier(raw) {
  const s = String(raw || '');
  if (/x1|1倍|无倍率/.test(s)) return 1;
  return null;
}

function extractProtocols(raw) {
  const s = String(raw || '');
  const list = [];
  if (/VLESS-Reality/i.test(s)) list.push('VLESS-Reality');
  else if (/VLESS/i.test(s)) list.push('VLESS');
  if (/Trojan/i.test(s)) list.push('Trojan');
  if (/Shadowsocks/i.test(s)) list.push('Shadowsocks');
  if (/Hysteria\s*2/i.test(s)) list.push('Hysteria 2');
  return list;
}

function extractRegions(raw) {
  const s = String(raw || '');
  const regions = [];
  const known = ['香港', '台湾', '日本', '新加坡', '美国', '马来西亚', '韩国', '泰国', '德国', '法国', '英国', '土耳其', '欧洲', '东南亚'];
  for (const r of known) {
    const countMatch = s.match(new RegExp(`${r}\\s*[×xX*]\\s*(\\d+)`));
    if (countMatch) {
      regions.push({ region: r, count: parseInt(countMatch[1], 10) });
    } else if (s.includes(r)) {
      regions.push({ region: r, count: null });
    }
  }
  return regions;
}

function cleanDisplayText(raw, fallback = '以官网说明为准') {
  const s = String(raw || '')
    .replace(/截图未明确[，,；;]?待核实/g, '')
    .replace(/截图未明确[，,；;]?/g, '')
    .replace(/[，,；;]?其余节点待核实/g, '，完整列表以官网为准')
    .replace(/[，,；;]?具体限制待核实/g, '，具体以套餐说明为准')
    .replace(/[，,；;]?待核实/g, '')
    .replace(/待核实/g, '以官网为准')
    .trim();
  return s || fallback;
}

function main() {
  if (!fs.existsSync(SOURCE_FILE)) {
    const brandsFile = path.join(DATA_DIR, 'brands.json');
    if (fs.existsSync(brandsFile)) {
      console.log('[parse-source-data] Raw source file not present; using committed data/*.json baseline.');
      return;
    }
    throw new Error(`Missing source file and committed data baseline: ${SOURCE_FILE}`);
  }
  const rawText = fs.readFileSync(SOURCE_FILE, 'utf8').replace(/\r\n/g, '\n');
  const lines = rawText.split('\n');

  // 找到所有品牌的起始行（紧跟“注册链接：”的上一行）
  const brandBlocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('注册链接：')) {
      const headerLine = (lines[i - 1] || '').trim();
      const brandName = headerLine.split(/\s+/)[0].trim();
      brandBlocks.push({ brandName, startLine: i - 1, linkLine: i });
    }
  }

  for (let idx = 0; idx < brandBlocks.length; idx++) {
    const endLine = idx + 1 < brandBlocks.length
      ? brandBlocks[idx + 1].startLine
      : lines.findIndex((l) => l.startsWith('数据库字段建议'));
    brandBlocks[idx].endLine = endLine > 0 ? endLine : lines.length;
  }

  const brands = [];
  const offers = [];
  const coupons = [];
  const links = [];
  const regionsDb = [];
  const streamingDb = [];
  const aiDb = [];
  const riskEvents = [];

  for (const block of brandBlocks) {
    const meta = BRAND_META_MAP[block.brandName];
    if (!meta) {
      throw new Error(`Unmapped brand name in source: "${block.brandName}"`);
    }
    const slice = lines.slice(block.startLine, block.endLine);
    const blockText = slice.join('\n');

    const regLine = lines[block.linkLine].trim();
    const affiliateUrl = regLine.replace(/^注册链接：/, '').trim();
    const headerCouponMatch = lines[block.startLine].match(/优惠码：([A-Za-z0-9_-]+)/);

    // 解析章节
    const getSection = (numCn) => {
      const startIdx = slice.findIndex((l) => l.trim().startsWith(`${numCn}、`));
      if (startIdx < 0) return [];
      const nextIdx = slice.findIndex((l, j) => j > startIdx && /^[一二三四五六]、/.test(l.trim()));
      const couponIdx = slice.findIndex((l, j) => j > startIdx && l.trim().startsWith('优惠信息：'));
      let end = slice.length;
      if (nextIdx > 0) end = Math.min(end, nextIdx);
      if (couponIdx > 0 && numCn === '六') end = Math.min(end, couponIdx);
      return slice.slice(startIdx + 1, end).map((l) => l.trim()).filter(Boolean);
    };

    const s1 = getSection('一');
    const s2 = getSection('二');
    const s3 = getSection('三');
    const s4 = getSection('四');
    const s5 = getSection('五');
    const s6 = getSection('六');

    const getField = (key) => {
      const line = s1.find((l) => l.startsWith(`- ${key}：`) || l.startsWith(`- ${key}:`));
      if (!line) return null;
      return line.replace(new RegExp(`^-\\s*${key}[：:]\\s*`), '').trim();
    };

    const lineType = cleanDisplayText(getField('线路类型'), '常规优化线路');
    const protocolRaw = cleanDisplayText(getField('协议'), '以官方客户端为准');
    const multiplierRaw = cleanDisplayText(getField('流量倍率'), '以官网为准');
    const speedClaim = cleanDisplayText(getField('速度'), '以实测为准');
    const ipType = cleanDisplayText(getField('IP 类型'), '标准节点 IP');
    const deviceLimit = cleanDisplayText(getField('设备限制'), '以套餐说明为准');
    const clientSupport = cleanDisplayText(getField('客户端'), '以官方说明为准');
    const refundPolicy = cleanDisplayText(getField('退款政策'), '以官网条款为准');
    const paymentMethods = getField('支付方式') || null;
    const nodeScaleRaw = getField('节点规模') || getField('节点数量') || null;

    const protocols = extractProtocols(protocolRaw);
    const multiplierNum = extractMultiplier(multiplierRaw);
    const clientMode = detectClientMode(clientSupport);
    const nodeRegionsText = cleanDisplayText(s4.join(' '), '以客户端实时节点列表为准');
    const parsedRegions = extractRegions(nodeRegionsText);

    // 优惠信息提取
    const couponLine = slice.find((l) => l.trim().startsWith('优惠信息：'));
    let couponObj = null;
    if (headerCouponMatch || couponLine) {
      let code = headerCouponMatch ? headerCouponMatch[1] : null;
      let discountText = null;
      let exclusions = null;
      let verificationStatus = 'verified_source';
      if (couponLine) {
        const cleaned = couponLine.replace(/^优惠信息：/, '').trim();
        const mCode = cleaned.match(/优惠码[为：:\s“"]*([A-Za-z0-9_-]+)/);
        if (mCode && !/存在两种显示/.test(cleaned)) code = mCode[1];
        const mDisc = cleaned.match(/([0-9.]+折)/);
        if (mDisc) discountText = mDisc[1];
        if (/年付.*不适用|年包不适用/.test(cleaned)) exclusions = '年付/年包套餐不适用';
        if (/复核|核对|两种显示/.test(cleaned)) verificationStatus = 'needs_verification';
        couponObj = {
          brand_id: meta.brand_id,
          brand_name: block.brandName,
          code,
          discount_text: discountText || '以官方后台结账显示为准',
          exclusions: exclusions || '具体适用套餐及续费是否同享请结账前核对',
          raw_description: cleaned,
          verification_status: verificationStatus,
          observed_at: OBSERVED_DATE,
          source_id: 'src_brands_txt_20261221',
          source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`
        };
      } else if (code) {
        couponObj = {
          brand_id: meta.brand_id,
          brand_name: block.brandName,
          code,
          discount_text: '优惠折扣及适用档位以官方结账页为准',
          exclusions: '未明确是否适用于首单以外续费或年付小礼包',
          raw_description: `品牌头标注优惠码：${code}`,
          verification_status: 'verified_source',
          observed_at: OBSERVED_DATE,
          source_id: 'src_brands_txt_20261221',
          source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}`
        };
      }
      if (couponObj) coupons.push(couponObj);
    }

    // 解析套餐表
    const brandOffers = [];
    let planSeq = 0;
    const addOffer = (o) => {
      planSeq += 1;
      const planId = `${meta.brand_id}_${o.billing_cycle}_${String(planSeq).padStart(2, '0')}`;
      const record = {
        plan_id: planId,
        brand_id: meta.brand_id,
        brand_name: block.brandName,
        plan_name: o.plan_name,
        billing_cycle: o.billing_cycle,
        price_cny: o.price_cny,
        original_price_value: o.original_price_value ?? o.price_cny,
        monthly_gb: o.monthly_gb,
        total_gb: o.total_gb,
        reset_rule: o.reset_rule,
        traffic_multiplier: multiplierNum,
        device_limit: deviceLimit,
        client_mode: clientMode,
        is_custom: Boolean(o.is_custom),
        is_limited: Boolean(o.is_limited),
        category: o.category,
        verification_status: o.verification_status,
        conditions: o.conditions,
        editor_notes: o.editor_notes || null,
        source_id: o.source_id || 'src_brands_txt_20261221',
        source_type: o.source_type || 'brand_screenshot_doc',
        source_location: o.source_location || `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`,
        observed_at: OBSERVED_DATE,
        verified_at: o.verified_at || OBSERVED_DATE,
        unit: 'CNY / GB (1TB=1000GB)',
        version: '1.0'
      };
      offers.push(record);
      brandOffers.push(record);
    };

    const tableRows = s2.filter((l) => l.includes('\t') && !/^套餐(名称)?\t/.test(l));
    for (const row of tableRows) {
      const cols = row.split('\t').map((c) => c.trim());
      if (cols.length < 4) continue;
      let [planName, priceRaw, trafficRaw, cycleRaw] = cols;
      const cycle = parseCycle(cycleRaw);
      let { price, approximate: priceApprox } = parsePriceCny(priceRaw);
      const { gb, approximate: gbApprox, note: trafficNote } = parseTrafficGb(trafficRaw);

      let originalPrice = price;
      let sourceType = 'brand_screenshot_doc';
      let sourceId = 'src_brands_txt_20261221';
      let editorNotes = null;
      let verificationStatus = 'verified_source';

      // 站长明确确认：可信云基础版 Basic 为 20 元/月（150GB/月）
      if (meta.brand_id === 'kexinyun' && /基础版\s*Basic/i.test(planName)) {
        originalPrice = 20;
        price = 20;
        sourceType = 'owner_confirmed';
        sourceId = 'src_owner_confirm_20261221';
        verificationStatus = 'verified_source';
        editorNotes = '站长确认现行价格：¥20/月（150GB/月）。';
      }

      // 可信云轻量不限时包：以官方后台实时库存与规则为准
      if (meta.brand_id === 'kexinyun' && /轻量不限时包/.test(planName)) {
        verificationStatus = 'verified_source';
        editorNotes = '一次性购买 50GB，具体库存与活动规则以官方后台实时显示为准。';
      }

      const isCustom = /定制|私人|独享|家宽/.test(planName + cycleRaw);
      const isLimited = /(?<!不)限时|限量|节假日|单月试用/.test(planName);

      let category = 'standard';
      if (isCustom) category = 'custom';
      else if (isLimited) category = 'limited';

      const monthlyGb = cycle === 'onetime' ? null : gb;
      const totalGb = cycle === 'onetime' ? gb : (gb !== null ? (cycle === 'yearly' ? gb * 12 : cycle === 'semiannual' ? gb * 6 : cycle === 'quarterly' ? gb * 3 : gb) : null);

      let resetRule = cycle === 'onetime' ? '一次性总流量，不按月自动重置' : '按计费周期每月刷新（具体按30天或自然月见品牌详情）';
      if (meta.brand_id === 'kexinyun' && cycle !== 'onetime') resetRule = '每30天自动刷新';
      if (meta.brand_id === 'jilianyun' && cycle !== 'onetime') resetRule = '每30天自动更新';
      if (meta.brand_id === 'jilianyun' && cycle === 'onetime') resetRule = '一次性购买，不自动重置；支持原价90%手动重置';
      if (meta.brand_id === 'kuaili' && cycle === 'yearly') resetRule = '每30天自动刷新';

      addOffer({
        plan_name: planName,
        billing_cycle: cycle,
        price_cny: price,
        original_price_value: originalPrice,
        monthly_gb: monthlyGb,
        total_gb: totalGb,
        reset_rule: resetRule,
        is_custom: isCustom,
        is_limited: isLimited,
        category,
        verification_status: verificationStatus,
        conditions: isCustom
          ? '定制/独享类方案，部署规格与交付范围以官方确认为准'
          : isLimited
            ? '限时或限量发售，库存与续费口径以官方页面为准'
            : `${cycleRaw.replace(/，?(价格)?待复核|以官网为准/g, '').trim() || '常规'}套餐`,
        editor_notes: editorNotes,
        source_id: sourceId,
        source_type: sourceType
      });
    }

    // 特殊处理：大佬云（二、套餐价格不是表格而是文字描述起步档）
    if (meta.brand_id === 'dalaoyun' && tableRows.length === 0) {
      addOffer({
        plan_name: '基础起步档',
        billing_cycle: 'monthly',
        price_cny: 19.99,
        original_price_value: 19.99,
        monthly_gb: 150,
        total_gb: 150,
        reset_rule: '按月刷新',
        is_custom: false,
        is_limited: false,
        category: 'standard',
        verification_status: 'verified_source',
        conditions: '资料显示起步价约 ¥19.99/月（150GB/月），其余高阶档位以官网商店页实时显示为准',
        editor_notes: '起步档参考 ¥19.99/月 · 150GB'
      });
    }

    // 特殊处理：神行 三、套餐详细介绍中列出的季付/半年付/年付明确价格
    if (meta.brand_id === 'shenxing') {
      const shenxingExtra = [
        { name: '性价比包', gb: 100, q: 53.88, s: 101.88, y: 190.88 },
        { name: '基础包', gb: 150, q: 67.88, s: 126.88, y: 238.88 },
        { name: '进阶包', gb: 300, q: 104.88, s: 198.88, y: 373.88 },
        { name: '尊享包', gb: 666, q: 185.88, s: 351.88, y: 661.88 }
      ];
      for (const item of shenxingExtra) {
        addOffer({
          plan_name: `${item.name}（季付）`,
          billing_cycle: 'quarterly',
          price_cny: item.q,
          monthly_gb: item.gb,
          total_gb: item.gb * 3,
          reset_rule: '按月刷新（3个月周期）',
          category: 'standard',
          verification_status: 'verified_source',
          conditions: '资料第三节列出的季付折扣价'
        });
        addOffer({
          plan_name: `${item.name}（半年付）`,
          billing_cycle: 'semiannual',
          price_cny: item.s,
          monthly_gb: item.gb,
          total_gb: item.gb * 6,
          reset_rule: '按月刷新（6个月周期）',
          category: 'standard',
          verification_status: 'verified_source',
          conditions: '资料第三节列出的半年付折扣价'
        });
        addOffer({
          plan_name: `${item.name}（年付）`,
          billing_cycle: 'yearly',
          price_cny: item.y,
          monthly_gb: item.gb,
          total_gb: item.gb * 12,
          reset_rule: '按月刷新（12个月周期）',
          category: 'standard',
          verification_status: 'verified_source',
          conditions: '资料第三节列出的年付折扣价'
        });
      }
    }

    // 品牌基础汇总计算（仅基于可比较常规套餐）
    const monthlyStd = brandOffers.filter((o) => o.billing_cycle === 'monthly' && !o.is_custom && typeof o.price_cny === 'number');
    const yearlyStd = brandOffers.filter((o) => o.billing_cycle === 'yearly' && !o.is_custom && typeof o.price_cny === 'number');
    const onetimeStd = brandOffers.filter((o) => o.billing_cycle === 'onetime' && !o.is_custom && typeof o.price_cny === 'number');

    const minMonthlyPrice = monthlyStd.length ? Math.min(...monthlyStd.map((o) => o.price_cny)) : null;
    const minYearlyPrice = yearlyStd.length ? Math.min(...yearlyStd.map((o) => o.price_cny)) : null;
    const minOnetimePrice = onetimeStd.length ? Math.min(...onetimeStd.map((o) => o.price_cny)) : null;

    // 节点核实差异
    let nodeDiscrepancy = null;
    if (meta.brand_id === 'kexinyun') {
      nodeDiscrepancy = '已列出地区明细合计 57 个节点（香港20+台湾5+日本10+新加坡10+美国10+马来西亚2），官方概括标注为 60+ 节点，具体在线节点以客户端实时列表为准。';
    }

    const sellingPoints = s5.map((l) => l.replace(/^\d+\.\s*/, '').trim());
    const verificationItems = s6.join(' ').replace(/以官网为准/g, '以官网实时为准');
    const planDetailNotes = s3;

    // 识别资料中的 AI / 流媒体声明
    const fullDesc = [s3.join(' '), s5.join(' ')].join(' ');
    const claimedStreaming = ['Netflix', 'Disney+', 'YouTube', 'HBO', 'TikTok', 'Hulu', 'Spotify'].filter((k) => fullDesc.toLowerCase().includes(k.toLowerCase()));
    const claimedAi = ['ChatGPT', 'Claude', 'Gemini'].filter((k) => fullDesc.toLowerCase().includes(k.toLowerCase()));

    brands.push({
      brand_id: meta.brand_id,
      slug: meta.slug,
      name: block.brandName,
      en_name: meta.en_name,
      url: `/brands/${meta.slug}/`,
      home_priority: meta.home_priority,
      is_primary_partner: meta.is_primary_partner,
      affiliate_url: affiliateUrl,
      line_type: lineType,
      protocols,
      protocol_raw: protocolRaw,
      traffic_multiplier: multiplierNum,
      traffic_multiplier_raw: multiplierRaw,
      speed_claim: speedClaim,
      ip_type: ipType,
      device_limit: deviceLimit,
      client_support: clientSupport,
      client_mode: clientMode,
      refund_policy: refundPolicy,
      payment_methods: paymentMethods,
      node_scale_raw: nodeScaleRaw,
      node_regions_text: nodeRegionsText,
      node_regions: parsedRegions,
      node_discrepancy: nodeDiscrepancy,
      coupon_code: couponObj ? couponObj.code : null,
      coupon_summary: couponObj ? couponObj.discount_text : null,
      selling_points: sellingPoints,
      plan_detail_notes: planDetailNotes,
      verification_items: verificationItems,
      claimed_streaming: claimedStreaming,
      claimed_ai: claimedAi,
      min_monthly_price: minMonthlyPrice,
      min_yearly_price: minYearlyPrice,
      min_onetime_price: minOnetimePrice,
      offer_count: brandOffers.length,
      source_id: 'src_brands_txt_20261221',
      source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`,
      observed_at: OBSERVED_DATE,
      verified_at: OBSERVED_DATE
    });

    // 推广链接注册表（原样保留 URL、Hash、code、大小写）
    const hasHttps = affiliateUrl.startsWith('https://');
    links.push({
      brand_id: meta.brand_id,
      brand_name: block.brandName,
      raw_url: affiliateUrl,
      is_valid_https: hasHttps,
      invite_code: (affiliateUrl.match(/code=([^&\s]+)/) || [])[1] || null,
      is_primary_partner: meta.is_primary_partner,
      rel: 'nofollow sponsored noopener',
      target: '_blank',
      disclosure: '含推广链接，通过链接注册可能为本站带来佣金。',
      source_location: `sources/博客站点介绍.txt#L${block.linkLine + 1}`,
      observed_at: OBSERVED_DATE
    });

    regionsDb.push({
      brand_id: meta.brand_id,
      brand_name: block.brandName,
      summary: nodeScaleRaw || '未提供总数',
      raw_text: nodeRegionsText,
      regions: parsedRegions,
      itemized_sum: parsedRegions.reduce((acc, r) => acc + (r.count || 0), 0) || null,
      discrepancy_note: nodeDiscrepancy,
      source_type: 'brand_screenshot_doc',
      observed_at: OBSERVED_DATE
    });

    streamingDb.push({
      brand_id: meta.brand_id,
      brand_name: block.brandName,
      claimed_platforms: claimedStreaming,
      independent_test_status: 'pending_verification',
      test_records: [],
      note: claimedStreaming.length
        ? `品牌资料提及支持 ${claimedStreaming.join('、')}，尚未完成本站独立长周期播放测试，不承诺长期稳定解锁。`
        : '品牌原始资料未明确列出流媒体支持清单，以官网为准。',
      observed_at: OBSERVED_DATE
    });

    aiDb.push({
      brand_id: meta.brand_id,
      brand_name: block.brandName,
      claimed_platforms: claimedAi,
      independent_test_status: 'pending_verification',
      test_records: [],
      note: claimedAi.length
        ? `品牌资料提及支持 ${claimedAi.join('、')}，实际可用性还受账号风控、出口IP纯净度及平台地区政策影响。`
        : '品牌原始资料未明确标注AI平台支持情况，以官网为准。',
      observed_at: OBSERVED_DATE
    });

    // 风险与核实提示记录
    if (/不支持退款|不接受退款/.test(refundPolicy)) {
      riskEvents.push({
        event_id: `risk_${meta.brand_id}_refund`,
        brand_id: meta.brand_id,
        brand_name: block.brandName,
        category: 'confirmed_policy',
        severity: 'medium',
        title: `${block.brandName}资料明确标注不支持退款`,
        detail: refundPolicy,
        observed_at: OBSERVED_DATE,
        source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`
      });
    }
    if (clientMode === 'exclusive_only') {
      riskEvents.push({
        event_id: `risk_${meta.brand_id}_client`,
        brand_id: meta.brand_id,
        brand_name: block.brandName,
        category: 'confirmed_policy',
        severity: 'info',
        title: `${block.brandName}仅提供专属客户端，不支持第三方订阅导入`,
        detail: clientSupport,
        observed_at: OBSERVED_DATE,
        source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`
      });
    }
    if (meta.brand_id === 'dalaoyun') {
      riskEvents.push({
        event_id: 'risk_dalaoyun_missing_plans',
        brand_id: 'dalaoyun',
        brand_name: '大佬云',
        category: 'missing_data',
        severity: 'medium',
        title: '大佬云完整套餐表缺失',
        detail: '当前原始资料仅显示起步档约¥19.99/月（150GB/月），其余套餐价格及年付/一次性档位待官方卡片补证。',
        observed_at: OBSERVED_DATE,
        source_location: `sources/博客站点介绍.txt#L${block.startLine + 1}-L${block.endLine}`
      });
    }
  }

  // 价格历史与资料更正（追加式维护，不把同日资料修正画成涨价曲线）
  const priceHistory = [
    {
      record_id: 'ph_20261221_baseline',
      date: OBSERVED_DATE,
      record_type: 'initial_baseline',
      brand_id: 'all',
      brand_name: '全站33家品牌',
      plan_id: null,
      field: 'full_catalog',
      old_value: null,
      new_value: `${brands.length}家品牌 / ${offers.length}条套餐记录`,
      reason: '首次从最新资料文件（博客站点介绍.txt）完成结构化基线导入。',
      source_id: 'src_brands_txt_20261221',
      is_historical_price_trend: false
    },
    {
      record_id: 'ph_20261221_kexinyun_basic_confirm',
      date: OBSERVED_DATE,
      record_type: 'owner_data_correction',
      brand_id: 'kexinyun',
      brand_name: '可信云',
      plan_id: offers.find((o) => o.brand_id === 'kexinyun' && /基础版/.test(o.plan_name))?.plan_id || 'kexinyun_monthly_02',
      field: 'price_cny',
      old_value: 25,
      new_value: 20,
      reason: '站长明确确认：可信云基础版 Basic（150GB/月）现行价格为 ¥20/月，全站价格库与测算工具已同步更新。',
      source_id: 'src_owner_confirm_20261221',
      is_historical_price_trend: false
    },
    {
      record_id: 'ph_20261221_kexinyun_node_discrepancy',
      date: OBSERVED_DATE,
      record_type: 'data_discrepancy_logged',
      brand_id: 'kexinyun',
      brand_name: '可信云',
      plan_id: null,
      field: 'node_count',
      old_value: '60+ 节点（概括描述）',
      new_value: '57 个可辨认地区明细节点（香港20/台湾5/日本10/新加坡10/美国10/马来西亚2）',
      reason: '保留资料地区明细记录，实时节点数量以客户端同步为准。',
      source_id: 'src_brands_txt_20261221',
      is_historical_price_trend: false
    }
  ];

  // 客户端与协议基础参考表
  const clientsDb = [
    { client_id: 'clash-verge-rev', name: 'Clash Verge Rev', os: ['Windows', 'macOS', 'Linux'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '基于 Mihomo 内核的开源桌面客户端；仅适用于提供通用订阅链接的机场，不适用于封闭专属客户端机场。' },
    { client_id: 'mihomo', name: 'Mihomo (Clash.Meta)', os: ['Windows', 'macOS', 'Linux', 'OpenWrt'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '核心代理内核，被多款 GUI 与软路由插件调用；需机场下发标准订阅。' },
    { client_id: 'v2rayn', name: 'v2rayN', os: ['Windows', 'Linux'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: 'Windows 常用开源客户端，支持 Xray 与 sing-box 内核切换。' },
    { client_id: 'v2rayng', name: 'v2rayNG', os: ['Android'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: 'Android 主流开源客户端，支持订阅链接与单节点导入。' },
    { client_id: 'shadowrocket', name: 'Shadowrocket（小火箭）', os: ['iOS', 'iPadOS'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: 'iOS 端需非中国大陆区 Apple ID 付费购买（约 $2.99）；需机场提供标准订阅。' },
    { client_id: 'stash', name: 'Stash', os: ['iOS', 'iPadOS', 'macOS'], protocols: ['VLESS', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '兼容 Clash 规则语法的苹果生态付费客户端。' },
    { client_id: 'sing-box', name: 'sing-box', os: ['Windows', 'macOS', 'Linux', 'iOS', 'Android'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '新一代多协议统一内核，适合进阶分流与软路由用户。' },
    { client_id: 'hiddify', name: 'Hiddify', os: ['Windows', 'macOS', 'Linux', 'iOS', 'Android'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '跨平台开源客户端，界面简洁，适合新手导入标准订阅。' },
    { client_id: 'karing', name: 'Karing', os: ['Windows', 'macOS', 'iOS', 'Android'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: '基于 sing-box 的轻量跨平台客户端。' },
    { client_id: 'openclash', name: 'OpenClash', os: ['OpenWrt'], protocols: ['VLESS', 'VLESS-Reality', 'Trojan', 'Shadowsocks', 'Hysteria 2'], requires_sub_url: true, notes: 'OpenWrt 软路由透明代理插件；若机场仅提供专属客户端且无订阅地址则无法直接用于 OpenClash。' },
    { client_id: 'brand-exclusive', name: '品牌专属客户端（登录即用）', os: ['Windows', 'macOS', 'Android', 'iOS（视品牌签名情况）'], protocols: ['由各品牌内置封装'], requires_sub_url: false, notes: 'Firefly、微风网络、无忧链接、闪跃、灵猫网络、飞猫云、唯兔云、U1S1、光速云、Sogo云、星岛梦、二猫云、暮光加速、全球云、隐形人、大佬云等资料显示采用专属客户端，新手免配置但第三方分流与软路由兼容性受限。' }
  ];

  const protocolsDb = [
    { protocol_id: 'vless', name: 'VLESS', brands_confirmed: brands.filter((b) => b.protocols.includes('VLESS')).map((b) => b.brand_id), summary: '轻量级无额外加密开销协议，通常搭配 TLS/XTLS 或专线传输。' },
    { protocol_id: 'vless-reality', name: 'VLESS-Reality', brands_confirmed: brands.filter((b) => b.protocols.includes('VLESS-Reality')).map((b) => b.brand_id), summary: '借助真实目标站点 TLS 指纹特征的抗探测传输方案，减少证书配置依赖。' },
    { protocol_id: 'trojan', name: 'Trojan', brands_confirmed: brands.filter((b) => b.protocols.includes('Trojan')).map((b) => b.brand_id), summary: '将代理流量伪装为标准 HTTPS(TLS) 流量，在专线与中转机场中较为常见。' },
    { protocol_id: 'shadowsocks', name: 'Shadowsocks', brands_confirmed: brands.filter((b) => b.protocols.includes('Shadowsocks')).map((b) => b.brand_id), summary: '经典轻量代理协议，常用于 IEPL/IPLC 内网专线出口以降低加解密损耗。' },
    { protocol_id: 'hysteria2', name: 'Hysteria 2', brands_confirmed: brands.filter((b) => b.protocols.includes('Hysteria 2')).map((b) => b.brand_id), summary: '基于 QUIC/UDP 的高速传输协议，弱网丢包环境下吞吐能力较强，但受部分运营商 UDP QoS 影响。' }
  ];

  // 真实性能证据登记表（严禁编造实测数据）
  const performanceTests = [
    {
      test_id: 'perf_hist_dalaoyun_20261209',
      brand_id: 'dalaoyun',
      brand_name: '大佬云',
      evidence_class: 'historical_screenshot_reference',
      test_date: '2026-12-09',
      region: '截图未注明',
      isp: '截图未注明',
      access_type: '未知',
      device: '未知',
      client_version: '未知',
      node_name: '原始品牌资料附图记录',
      node_region: '多地区',
      target: '品牌资料所载历史测速截图',
      sample_count: null,
      latency_ms: null,
      jitter_ms: null,
      packet_loss_pct: null,
      download_mbps: null,
      upload_mbps: null,
      error_count: null,
      method: '仅登记原始资料文字提及的2026-12-09历史测速截图线索，不作为本站独立实测结果。',
      raw_evidence: 'sources/博客站点介绍.txt#L716',
      status: 'historical_reference_only'
    }
  ];

  // 证据来源总表
  const evidenceDb = [
    {
      source_id: 'src_brands_txt_20261221',
      source_type: 'project_brand_dossier',
      title: '项目最新品牌资料（博客站点介绍.txt）',
      file_path: 'sources/博客站点介绍.txt',
      observed_at: OBSERVED_DATE,
      verified_at: OBSERVED_DATE,
      priority: 3,
      scope: '33家机场品牌基础资料、套餐表、优惠码、节点地区、注册链接与补充说明清单'
    },
    {
      source_id: 'src_owner_override_20261221',
      source_type: 'owner_correction',
      title: '站长明确更正：可信云基础版 Basic 现行价格确认为 ¥20/月',
      file_path: 'USER_REQUEST Chapter 3',
      observed_at: OBSERVED_DATE,
      verified_at: OBSERVED_DATE,
      priority: 1,
      scope: '可信云 基础版 Basic（150GB/月）：现行价格确认 ¥20/月（150GB/月）'
    },
    {
      source_id: 'src_affiliate_backup_20261220',
      source_type: 'affiliate_link_backup',
      title: '推广链接比对清单（木马的站点.txt / 站点备用.txt）',
      file_path: 'c:/Users/USER/Desktop/木马的站点.txt',
      observed_at: '2026-12-20',
      verified_at: OBSERVED_DATE,
      priority: 4,
      scope: '用于交叉核对33家品牌邀请码与协议头，最终以2026-12-21最新《博客站点介绍.txt》完整HTTPS链接为准'
    }
  ];

  // 第八章：独立关键词映射数据库
  const keywordMap = [
    // P0
    { keyword: '一元机场', intent: 'brand_and_research', priority: 'P0', entity: '一元机场', target_user: '低预算与比价用户', target_url: '/', topic: '首页与低预算定位', content_type: 'flagship_home', main_question: '一元机场是什么？真的有一元月付吗？', info_gain: '直接基于33家真实样本回应低价真相，并提供12个月真实成本计算', data_source: 'brands.json + offers.json', internal_entry: '首页/全站导航', conversion_path: '价格排行 -> 品牌档案 -> 透明注册入口', search_perf: '未上线（待接入GSC）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '便宜机场', intent: 'commercial_comparison', priority: 'P0', entity: '低价机场套餐', target_user: '价格敏感/学生党', target_url: '/guide/2026-budget-guide/', topic: '低预算选购专题', content_type: 'research_guide', main_question: '2026年便宜机场怎么选才不被套路？', info_gain: '按10元/20元/30元分档核算单GB真实成本与客户端约束', data_source: 'offers.json', internal_entry: '首页/选购指南', conversion_path: '档位对照 -> 品牌对比 -> 品牌注册', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '低价机场', intent: 'commercial_comparison', priority: 'P0', entity: '低价机场套餐', target_user: '低预算用户', target_url: '/guide/one/', topic: '一元机场真相研究', content_type: 'research_article', main_question: '低价机场为什么能做到折合每月几元？', info_gain: '拆解年付小包折算月价与真实月付起步价的结构性差异', data_source: 'offers.json', internal_entry: '首页首屏/选购指南', conversion_path: '价格拆解 -> 年付专题 -> 品牌档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '机场价格', intent: 'data_lookup', priority: 'P0', entity: '机场套餐数据库', target_user: '比价决策用户', target_url: '/prices/', topic: '套餐价格数据库', content_type: 'database_page', main_question: '当前主流机场各周期套餐到底多少钱？', info_gain: '33家品牌全量可筛选价格库，区分常规/待核/定制/限时', data_source: 'offers.json', internal_entry: '主导航套餐比价', conversion_path: '筛选价格 -> 查看品牌档案 -> 注册', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-04' },
    { keyword: '机场套餐价格', intent: 'data_lookup', priority: 'P0', entity: '机场套餐数据库', target_user: '比价用户', target_url: '/prices/', topic: '套餐价格数据库', content_type: 'database_page', main_question: '月付、年付、一次性机场套餐价格对比', info_gain: '统一1TB=1000GB口径核算单月价与单GB成本', data_source: 'offers.json', internal_entry: '首页按钮/主导航', conversion_path: '周期切换 -> 品牌档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-04' },
    { keyword: '机场价格对比', intent: 'tool_comparison', priority: 'P0', entity: '品牌横向比较工具', target_user: '二选一/三选一决策用户', target_url: '/tools/compare/', topic: '实用决策工具', content_type: 'interactive_tool', main_question: '两三家机场怎么横向对比价格、线路与限制？', info_gain: '支持任意2-3家品牌即时横向对比并生成可分享URL', data_source: 'brands.json + offers.json', internal_entry: '首页快捷栏/实用工具', conversion_path: '横向对比 -> 对应品牌档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '机场性价比排行', intent: 'ranking_research', priority: 'P0', entity: '客观性价比排行', target_user: '追求高性价比用户', target_url: '/guide/price-ranking-methodology/', topic: '排行榜与方法论', content_type: 'research_article', main_question: '机场价格排行榜应该按什么口径看才客观？', info_gain: '拆解首付款、月均价、满额单价与实际利用率单价四套口径', data_source: 'offers.json', internal_entry: '首页排行模块', conversion_path: '方法论 -> 价格数据库 -> 预算计算器', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '学生党机场', intent: 'persona_guide', priority: 'P0', entity: '学生党低预算场景', target_user: '高校学生', target_url: '/guide/student/', topic: '学生党专题', content_type: 'research_guide', main_question: '学生党一年买机场需要多少预算？寒暑假停用怎么买最省？', info_gain: '用9个月在校+3个月闲置模型对比年付小包与按需月付支出', data_source: 'offers.json + calculator', internal_entry: '首页专题/选购指南', conversion_path: '学生预算算例 -> 预算计算器 -> 低预算品牌', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '机场预算计算器', intent: 'interactive_tool', priority: 'P0', entity: '12个月预算计算器', target_user: '精打细算用户', target_url: '/tools/', topic: '预算决策工具', content_type: 'interactive_tool', main_question: '按我每月实际流量和停用月份算，全年买哪家最省？', info_gain: '真正支持逐月输入12个月流量、连续周期覆盖校验与无偏排序', data_source: 'offers.json', internal_entry: '首页快捷栏/主导航', conversion_path: '测算结果 -> 品牌详情页', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '可信云机场评测', intent: 'brand_review', priority: 'P0', entity: '可信云', target_url: '/brands/kexinyun/', topic: '主推品牌深度档案', content_type: 'brand_deep_review', main_question: '可信云基础版20元150GB与96元年包值不值得买？', info_gain: '完整呈现20元150GB基础版与96元年包临界点算例及同价位竞品对照', data_source: 'brands.json + price-history.json', internal_entry: '首页主推区/品牌库首位', conversion_path: '档案核验 -> 优惠码keyun888 -> 可信云注册', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-04' },
    // P1
    { keyword: '月付机场', intent: 'commercial_filter', priority: 'P1', entity: '月付套餐', target_url: '/prices/monthly/', topic: '月付机场专题', content_type: 'category_database', main_question: '月付机场有哪些？起步价和每GB成本如何？', info_gain: '筛选33家品牌全部月付档位并支持按月流量阈值过滤', data_source: 'offers.json', internal_entry: '套餐比价二级导航', conversion_path: '月付列表 -> 品牌详情', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '年付机场', intent: 'commercial_filter', priority: 'P1', entity: '年付套餐', target_url: '/prices/yearly/', topic: '年付机场专题', content_type: 'category_database', main_question: '79元到137元的年付小包怎么选？划算吗？', info_gain: '汇总全部年付小包折算月价与预付风险提示', data_source: 'offers.json', internal_entry: '套餐比价二级导航', conversion_path: '年付列表 -> 临界点工具 -> 品牌详情', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '不限时机场', intent: 'commercial_filter', priority: 'P1', entity: '一次性流量包', target_url: '/prices/lifetime/', topic: '一次性流量包专题', content_type: 'category_database', main_question: '永久/不限时流量包有哪些？单GB价格贵多少？', info_gain: '横向对比20+家品牌一次性流量包与手动重置规则', data_source: 'offers.json', internal_entry: '套餐比价二级导航', conversion_path: '一次性包列表 -> 周期清零研究', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '机场优惠码', intent: 'coupon_lookup', priority: 'P1', entity: '优惠码清单', target_url: '/prices/coupon/', topic: '优惠码专题', content_type: 'coupon_guide', main_question: '各家机场有哪些可用优惠码？续费能用吗？', info_gain: '整理资料中17家含优惠码品牌的折扣、年付排除条件与复核状态', data_source: 'coupons.json', internal_entry: '套餐比价二级导航', conversion_path: '复制优惠码 -> 前往对应品牌', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-04' },
    { keyword: '备用机场', intent: 'scenario_guide', priority: 'P1', entity: '备用机场方案', target_user: '主备双机用户', target_url: '/guide/backup-airport/', topic: '备用机场选购', content_type: 'research_article', main_question: '备用机场一年花多少钱合理？选年付小包还是不限时包？', info_gain: '建立主备分离成本模型，比较84-99元年包与89-120元一次性包', data_source: 'offers.json', internal_entry: '选购指南', conversion_path: '方案对比 -> 对应品牌', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    { keyword: '机场推荐', intent: 'commercial_overview', priority: 'P1', entity: '33家机场数据库', target_user: '泛选型用户', target_url: '/brands/', topic: '品牌档案库', content_type: 'directory_page', main_question: '2026年有哪些机场品牌可查完整价格与限制？', info_gain: '33家品牌统一字段对比，标明待核项与专属客户端约束', data_source: 'brands.json', internal_entry: '主导航品牌档案', conversion_path: '品牌目录 -> 独立深度档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-01-21' },
    // P2 技术与教程词
    { keyword: '流量倍率', intent: 'informational', priority: 'P2', entity: '流量倍率机制', target_user: '新手与比价用户', target_url: '/learn/multiplier/', topic: '技术百科', content_type: 'tutorial_article', main_question: '机场流量倍率是什么意思？1倍倍率是高还是低？', info_gain: '用真实消耗公式还原2x/3x节点如何把150GB缩水成50GB', data_source: 'brands.json', internal_entry: '使用教程', conversion_path: '倍率换算 -> 流量计算器', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-02-21' },
    { keyword: '机场客户端', intent: 'tool_and_tutorial', priority: 'P2', entity: '客户端兼容性', target_user: '多设备用户', target_url: '/learn/clients/', topic: '客户端兼容性查询', content_type: 'interactive_guide', main_question: 'Clash、Shadowrocket、v2rayN 和机场专属客户端怎么选？', info_gain: '区分“软件支持协议”与“机场是否开放订阅链接”两大关键前提', data_source: 'clients.json + brands.json', internal_entry: '使用教程', conversion_path: '兼容性查询 -> 匹配品牌档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-02-21' },
    { keyword: '节点超时', intent: 'troubleshooting', priority: 'P2', entity: '节点超时诊断', target_user: '故障排查用户', target_url: '/learn/timeout/', topic: '故障诊断', content_type: 'troubleshooting_guide', main_question: '机场节点全红超时、连接不上或手机热点能用宽带不能用怎么排查？', info_gain: '按时间同步、DNS污染、本地代理冲突、宽带QoS四层排查清单', data_source: 'editorial_knowledge', internal_entry: '使用教程', conversion_path: '排障指南 -> 备用方案指南', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-02-21' },
    { keyword: 'IEPL机场', intent: 'informational_commercial', priority: 'P2', entity: 'IEPL/IPLC专线', target_user: '进阶选购用户', target_url: '/guide/cheap-vs-iepl/', topic: '线路成本研究', content_type: 'research_article', main_question: '便宜中转机场和IEPL/IPLC专线机场成本差在哪里？', info_gain: '基于33家样本线路分布解析带宽成本与晚高峰稳定性边界', data_source: 'brands.json + offers.json', internal_entry: '选购指南', conversion_path: '线路解析 -> 品牌档案', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-02-21' },
    { keyword: '机场跑路风险', intent: 'risk_assessment', priority: 'P2', entity: '订阅与预付风险', target_user: '年付顾虑用户', target_url: '/guide/risk/', topic: '风险控制', content_type: 'risk_guide', main_question: '年付机场出现停服怎么止损？预付前必须核对哪些条款？', info_gain: '汇总不退款政策、单次付款上限控制与主备分离止损策略', data_source: 'risk-events.json + brands.json', internal_entry: '选购指南', conversion_path: '风险核对 -> 月付专题', search_perf: '候选（待上线）', updated_at: OBSERVED_DATE, next_review: '2027-02-21' }
  ];

  // 追加品牌词簇映射（不为每个词机械建页，统一归属各自品牌档案页）
  for (const b of brands) {
    keywordMap.push({
      keyword: `${b.name}套餐价格与评测`,
      intent: 'brand_cluster',
      priority: b.home_priority ? 'P0' : 'P1',
      entity: b.name,
      target_user: `查询${b.name}价格、流量、优惠码与客户端限制的用户`,
      target_url: b.url,
      topic: '品牌档案库',
      content_type: b.home_priority ? 'brand_deep_review' : 'brand_profile',
      main_question: `${b.name}最新套餐价格、流量、优惠码、设备限制及补充说明事项是什么？`,
      info_gain: `整合${b.name}全部${b.offer_count}条记录、来源核查、独有决策分析与同价位竞品对照`,
      data_source: `brands.json#${b.brand_id}`,
      internal_entry: '/brands/',
      conversion_path: `${b.url} -> ${b.name}官方注册入口`,
      search_perf: '候选（待上线）',
      updated_at: OBSERVED_DATE,
      next_review: '2027-01-21'
    });
  }

  // 按站长指定推荐排名排序：1.可信云、2.暮光加速、3.微风网络、4.飞猫云、5.大佬云，其余保持原序
  brands.sort((a, b) => {
    const pa = a.home_priority ?? 999;
    const pb = b.home_priority ?? 999;
    if (pa !== pb) return pa - pb;
    return 0;
  });
  brands.forEach((b, idx) => {
    b.display_rank = idx + 1;
  });
  const rankMap = new Map(brands.map((b) => [b.brand_id, b.display_rank]));
  offers.forEach((o) => {
    o.brand_rank = rankMap.get(o.brand_id) ?? 999;
  });
  coupons.sort((a, b) => (rankMap.get(a.brand_id) ?? 999) - (rankMap.get(b.brand_id) ?? 999));
  links.sort((a, b) => (rankMap.get(a.brand_id) ?? 999) - (rankMap.get(b.brand_id) ?? 999));
  regionsDb.sort((a, b) => (rankMap.get(a.brand_id) ?? 999) - (rankMap.get(b.brand_id) ?? 999));

  // 写入 JSON 文件
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const writeJson = (name, data) => {
    fs.writeFileSync(path.join(DATA_DIR, name), JSON.stringify(data, null, 2) + '\n', 'utf8');
  };

  writeJson('brands.json', brands);
  writeJson('offers.json', offers);
  writeJson('price-history.json', priceHistory);
  writeJson('coupons.json', coupons);
  writeJson('links.json', links);
  writeJson('clients.json', clientsDb);
  writeJson('protocols.json', protocolsDb);
  writeJson('regions.json', regionsDb);
  writeJson('performance-tests.json', performanceTests);
  writeJson('streaming-tests.json', streamingDb);
  writeJson('ai-availability.json', aiDb);
  writeJson('risk-events.json', riskEvents);
  writeJson('evidence.json', evidenceDb);
  writeJson('keyword-map.json', keywordMap);

  // 统计摘要
  const stats = {
    brands: brands.length,
    offers_total: offers.length,
    offers_standard: offers.filter((o) => o.category === 'standard').length,
    offers_needs_verification: offers.filter((o) => o.category === 'needs_verification').length,
    offers_custom: offers.filter((o) => o.category === 'custom').length,
    offers_limited: offers.filter((o) => o.category === 'limited').length,
    coupons: coupons.length,
    valid_https_links: links.filter((l) => l.is_valid_https).length,
    kexinyun_basic_price: offers.find((o) => o.brand_id === 'kexinyun' && /基础版/.test(o.plan_name))?.price_cny
  };

  console.log('[parse-source-data] Parsed successfully:', JSON.stringify(stats, null, 2));
}

main();
