import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  calculateTwelveMonthBudget,
  calculateTrafficDemand,
  calculateMonthlyVsYearlyBreakeven,
  calculatePerGbCost
} from './calculator-core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const brands = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/brands.json'), 'utf8'));
const offers = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/offers.json'), 'utf8'));
const links = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/links.json'), 'utf8'));
const sourceFile = path.join(ROOT, 'sources/博客站点介绍.txt');
const sourceText = fs.existsSync(sourceFile) ? fs.readFileSync(sourceFile, 'utf8') : null;

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  PASS: ${name}`);
}

console.log('Running 一元机场 Data & Decision Tool Test Suite...');

test('Database contains all 33 brands with unique stable brand_ids', () => {
  assert.equal(brands.length, 33);
  const ids = new Set(brands.map((b) => b.brand_id));
  assert.equal(ids.size, 33);
});

test('Database contains 248 parsed offers with zero fabricated 0-price unknowns', () => {
  assert.equal(offers.length, 248);
  const zeroPriced = offers.filter((o) => o.price_cny === 0);
  assert.equal(zeroPriced.length, 0);
});

test('可信云 Basic plan strictly uses confirmed ¥20/month', () => {
  const kxyBasic = offers.find((o) => o.brand_id === 'kexinyun' && /基础版/.test(o.plan_name));
  assert.ok(kxyBasic, '可信云 基础版 must exist');
  assert.equal(kxyBasic.price_cny, 20);
  assert.equal(kxyBasic.verification_status, 'verified_source');
});

test('All 33 affiliate links are preserved verbatim from source file', () => {
  assert.equal(links.length, 33);
  for (const l of links) {
    assert.ok(l.is_valid_https, `${l.brand_name} link must be https`);
    if (sourceText) {
      assert.ok(sourceText.includes(l.raw_url), `${l.brand_name} raw_url must appear verbatim in source`);
    }
  }
  const kxy = links.find((l) => l.brand_id === 'kexinyun');
  assert.equal(kxy.raw_url, 'https://work.kosingaff.com/#/?code=rjPHiANt');
});

test('12-month budget calculator: student 9-month (50GB) selects low-cost yearly packs objectively', () => {
  const demands = [50, 0, 50, 50, 50, 50, 0, 0, 50, 50, 50, 50];
  const res = calculateTwelveMonthBudget({ offers, monthlyDemandsGb: demands });
  assert.equal(res.summary.activeMonthCount, 9);
  assert.equal(res.summary.totalDemandGb, 450);
  assert.equal(res.summary.peakMonthGb, 50);
  assert.ok(res.results.length > 10);
  // 严格按总支出升序，无商业加权
  for (let i = 1; i < res.results.length; i++) {
    assert.ok(res.results[i - 1].totalSpend <= res.results[i].totalSpend);
  }
  // 无忧链接 MINI 40GB 不应满足 50GB 峰值
  assert.ok(!res.results.some((r) => r.offer.brand_id === 'wuyou' && r.offer.billing_cycle === 'yearly'));
  // 飞猫云 ¥84/50GB 应排在可信云 ¥96/60GB 之前（客观价格排序）
  const feimaoIdx = res.results.findIndex((r) => r.offer.brand_id === 'feimao' && r.offer.billing_cycle === 'yearly');
  const kxyIdx = res.results.findIndex((r) => r.offer.brand_id === 'kexinyun' && r.offer.billing_cycle === 'yearly');
  assert.ok(feimaoIdx >= 0 && kxyIdx >= 0 && feimaoIdx < kxyIdx);
});

test('12-month budget calculator: 3-month short usage prefers monthly/quarterly over yearly', () => {
  const demands = [100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const res = calculateTwelveMonthBudget({ offers, monthlyDemandsGb: demands });
  assert.equal(res.summary.activeMonthCount, 3);
  const top = res.results[0];
  assert.ok(top.totalSpend <= 55, `Expected top spend <= 55, got ${top.totalSpend}`);
});

test('12-month budget calculator: contiguous quarterly window counts idle gaps', () => {
  const quarterlyOffer = offers.filter((o) => o.brand_id === 'shenxing' && o.billing_cycle === 'quarterly' && o.monthly_gb === 100);
  // Month 1 & Month 5 active -> needs 2 quarterly purchases (M1-M3, M5-M7)
  const demands = [80, 0, 0, 0, 80, 0, 0, 0, 0, 0, 0, 0];
  const res = calculateTwelveMonthBudget({ offers: quarterlyOffer, monthlyDemandsGb: demands });
  assert.equal(res.results[0].purchaseCount, 2);
});

test('Breakeven calculator: 可信云 ¥20/150G vs ¥96/60G equals 4.8 months and checks quota', () => {
  const okCase = calculateMonthlyVsYearlyBreakeven({
    monthlyPrice: 20,
    monthlyQuotaGb: 150,
    yearlyPrice: 96,
    yearlyMonthlyQuotaGb: 60,
    userPeakMonthlyGb: 55
  });
  assert.equal(okCase.exactBreakevenMonths, 4.8);
  assert.equal(okCase.minMonthsYearlyCheaper, 5);
  assert.equal(okCase.yearlyMeetsDemand, true);

  const overCase = calculateMonthlyVsYearlyBreakeven({
    monthlyPrice: 20,
    monthlyQuotaGb: 150,
    yearlyPrice: 96,
    yearlyMonthlyQuotaGb: 60,
    userPeakMonthlyGb: 100
  });
  assert.equal(overCase.yearlyMeetsDemand, false);
  assert.ok(overCase.verdict.includes('低于你的峰值月需求'));
});

test('Traffic calculator applies multiplier cleanly', () => {
  const r1 = calculateTrafficDemand({ hdVideoHoursPerDay: 1, uhdVideoHoursPerDay: 0, webAiHoursPerDay: 2, shortVideoHoursPerDay: 0, extraDownloadGbPerMonth: 0, deviceCount: 1, multiplier: 1 });
  const r2 = calculateTrafficDemand({ hdVideoHoursPerDay: 1, uhdVideoHoursPerDay: 0, webAiHoursPerDay: 2, shortVideoHoursPerDay: 0, extraDownloadGbPerMonth: 0, deviceCount: 1, multiplier: 2 });
  assert.equal(r2.billedTrafficGb, Math.round(r1.billedTrafficGb * 2 * 100) / 100);
});

test('Per-GB calculator computes theoretical vs actual cost and wasted value', () => {
  const r = calculatePerGbCost({
    priceCny: 25,
    billingCycle: 'monthly',
    monthlyQuotaGb: 150,
    actualMonthlyUseGb: 50,
    actualUseMonths: 1,
    multiplier: 1
  });
  assert.equal(r.theoreticalPerGb, 0.167);
  assert.equal(r.actualPerGb, 0.5);
  assert.equal(r.utilizationRate, 33.33);
  assert.equal(r.wastedQuotaGb, 100);
});

console.log(`\nAll ${passed} tests passed!`);
