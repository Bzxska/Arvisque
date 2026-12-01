import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCustomerHistory,
  applyStockDeltaToProduct,
  buildOrdersCsv,
  buildTransferMemo,
  calculateBagTotals,
  computeAnalytics,
  computeSnapAlignment,
  computeStockTransition,
  consumeSingleDeletedText,
  emailToAdminDocId,
  formatMnt,
  isApparelMeasurementEligible,
  isAuthorizedBootstrapEmail,
  isNoSizeKey,
  isNoSizeProduct,
  isValidEmail,
  isValidMongolianPhone,
  NO_SIZE_KEY,
  recommendSizeForGarment,
  recordSingleDeletedText,
  replaceLegacyBrandText,
  sanitizePhoneInput,
  validateAndCalculatePromo,
} from './storeLogic';
import { BOOTSTRAP_ADMIN_EMAILS, DEFAULT_SIZE_CHARTS, DEFAULT_STORE_CONFIG, SAMPLE_PRODUCTS } from '../data/defaults';
import { MONGOLIA_LOCATIONS, MONGOLIAN_BANKS } from '../data/mongoliaLocations';
import type { Order, Product } from '../types/store';

test('phone sanitization strips non-digits and caps at 8 digits', () => {
  assert.equal(sanitizePhoneInput('+976 8811-409099'), '97688114');
  assert.equal(sanitizePhoneInput('88-11-40-90'), '88114090');
  assert.equal(isValidMongolianPhone('88114090'), true);
  assert.equal(isValidMongolianPhone('8811409'), false);
  assert.equal(isValidEmail('bold@arvisque.mn'), true);
  assert.equal(isValidEmail('invalid-email'), false);
});

test('transfer memo combines customer name and sanitized phone', () => {
  assert.equal(buildTransferMemo('  Бат  Эрдэнэ ', '8811-4090'), 'Бат Эрдэнэ 88114090');
  assert.equal(formatMnt(165000), '165,000₮');
});

test('Mongolia locations cover Ulaanbaatar 9 districts + all 21 aimags and 12+ banks', () => {
  assert.equal(MONGOLIA_LOCATIONS.length, 22);
  const ub = MONGOLIA_LOCATIONS.find((l) => l.isCapital);
  assert.ok(ub);
  assert.equal(ub.districts.length, 9);
  assert.equal(MONGOLIAN_BANKS.length, 13);
});

test('promo validation enforces active status, min subtotal, percent and fixed caps', () => {
  const promos = DEFAULT_STORE_CONFIG.promoCodes;
  const tooLow = validateAndCalculatePromo('ARVISQUE10', 80000, promos);
  assert.equal(tooLow.valid, false);

  const okPercent = validateAndCalculatePromo('arvisque10', 200000, promos);
  assert.equal(okPercent.valid, true);
  assert.equal(okPercent.discountAmount, 20000);

  const okFixed = validateAndCalculatePromo('UB15000', 160000, promos);
  assert.equal(okFixed.valid, true);
  assert.equal(okFixed.discountAmount, 15000);

  const badCode = validateAndCalculatePromo('NOTREAL', 200000, promos);
  assert.equal(badCode.valid, false);
});

test('bag totals apply flat shipping below threshold and free shipping at/above threshold', () => {
  const item = {
    productId: 'p1',
    sku: 'VX-1',
    name: 'Tee',
    category: 'Футболк',
    size: 'M',
    unitPrice: 85000,
    quantity: 1,
    imageUrl: '',
  };
  const below = calculateBagTotals([item], 5000, 180000, null);
  assert.equal(below.subtotal, 85000);
  assert.equal(below.shippingFee, 5000);
  assert.equal(below.total, 90000);

  const above = calculateBagTotals([{ ...item, quantity: 3 }], 5000, 180000, DEFAULT_STORE_CONFIG.promoCodes[0]);
  assert.equal(above.subtotal, 255000);
  assert.equal(above.shippingFee, 0);
  assert.equal(above.discountAmount, 25500);
  assert.equal(above.total, 229500);
});

test('sizing recommendation prioritizes custom size chart and detects out-of-range', () => {
  const hoodie = SAMPLE_PRODUCTS[0] as Product;
  const rec = recommendSizeForGarment(173, 68, hoodie, DEFAULT_SIZE_CHARTS);
  assert.equal(rec.isCustomChart, true);
  assert.equal(rec.recommendedSize, 'M');
  assert.equal(rec.outOfRange, false);
  assert.equal(rec.matchedRow?.chest, 63);

  const oob = recommendSizeForGarment(220, 145, hoodie, DEFAULT_SIZE_CHARTS);
  assert.equal(oob.outOfRange, true);
  assert.equal(oob.recommendedSize, null);
});

test('transactional stock state machine prevents duplicate deductions and restores properly', () => {
  // pending -> verified: deducts
  const t1 = computeStockTransition('verified', false);
  assert.deepEqual(t1, { action: 'deduct', nextStockDeducted: true });

  // verified -> shipped: already deducted -> none!
  const t2 = computeStockTransition('shipped', true);
  assert.deepEqual(t2, { action: 'none', nextStockDeducted: true });

  // shipped -> cancelled: restores!
  const t3 = computeStockTransition('cancelled', true);
  assert.deepEqual(t3, { action: 'restore', nextStockDeducted: false });

  // cancelled -> pending: already restored -> none!
  const t4 = computeStockTransition('pending_verification', false);
  assert.deepEqual(t4, { action: 'none', nextStockDeducted: false });

  const afterDeduct = applyStockDeltaToProduct(['S', 'M'], { S: 4, M: 8 }, [{ size: 'M', quantity: 3 }], 'deduct');
  assert.equal(afterDeduct.nextSizeStock.M, 5);
  assert.equal(afterDeduct.nextTotalStock, 9);

  const afterRestore = applyStockDeltaToProduct(['S', 'M'], afterDeduct.nextSizeStock, [{ size: 'M', quantity: 3 }], 'restore');
  assert.equal(afterRestore.nextSizeStock.M, 8);
  assert.equal(afterRestore.nextTotalStock, 12);
});

test('analytics computes revenue, historical categories, and customer history accurately', () => {
  const now = Date.now();
  const sampleOrders: Order[] = [
    {
      id: 'o1',
      orderNumber: 'VX-261119-AAA1',
      userId: '',
      status: 'verified',
      stockDeducted: true,
      customerName: 'Бат',
      customerEmail: 'bat@example.com',
      customerPhone: '88112233',
      address: { city: 'Улаанбаатар хот', district: 'Хан-Уул дүүрэг', khoroo: '1-р хороо', building: '12', apartment: '45', extraNote: '' },
      senderBank: 'Хаан банк',
      senderAccountName: 'Бат',
      transferMemo: 'Бат 88112233',
      transferNote: '',
      items: [{ productId: 'old-id', sku: 'OLD-1', name: 'Архив Цамц', category: 'Устгасан ангилал', size: 'L', unitPrice: 120000, quantity: 2 }],
      subtotal: 240000,
      shippingFee: 0,
      discountAmount: 0,
      promoCode: '',
      totalAmount: 240000,
      adminNote: '',
      createdAtMs: now - 1000 * 60 * 60,
    },
    {
      id: 'o2',
      orderNumber: 'VX-261119-AAA2',
      userId: '',
      status: 'pending_verification',
      stockDeducted: false,
      customerName: 'Бат',
      customerEmail: 'bat@example.com',
      customerPhone: '88112233',
      address: { city: 'Улаанбаатар хот', district: 'Хан-Уул дүүрэг', khoroo: '1-р хороо', building: '12', apartment: '45', extraNote: '' },
      senderBank: 'Голомт банк',
      senderAccountName: 'Бат',
      transferMemo: 'Бат 88112233',
      transferNote: '',
      items: [{ productId: 'vx-tee-grid', sku: 'VX-TE-003', name: 'Axis Tee', category: 'Футболк', size: 'M', unitPrice: 85000, quantity: 1 }],
      subtotal: 85000,
      shippingFee: 5000,
      discountAmount: 0,
      promoCode: '',
      totalAmount: 90000,
      adminNote: '',
      createdAtMs: now - 1000 * 60 * 30,
    },
  ];

  const analytics = computeAnalytics(sampleOrders, SAMPLE_PRODUCTS as Product[], 30, now);
  assert.equal(analytics.grossRevenue, 330000);
  assert.equal(analytics.verifiedRevenue, 240000);
  assert.equal(analytics.pendingRevenue, 90000);
  assert.ok(analytics.categoryBreakdown.some((c) => c.category === 'Устгасан ангилал'));

  const history = aggregateCustomerHistory(sampleOrders, '8811-2233', 'other@x.com');
  assert.equal(history.totalOrders, 2);
  assert.equal(history.verifiedLifetimeSpend, 240000);

  const csv = buildOrdersCsv(sampleOrders);
  assert.ok(csv.includes('VX-261119-AAA1'));
});

test('visual editor snap alignment guides and single just-deleted text memory work accurately', () => {
  const baseRect = { left: 100, right: 200, top: 100, bottom: 140, centerX: 150, centerY: 120 };
  const snap = computeSnapAlignment(547, 3, baseRect, 700, [], true, 6);
  // 150 + 547 = 697, within 6px of pageCenterX=700 -> snaps dx to 550!
  // 120 + 3 = 123, within 6px of origin centerY=120 -> snaps dy to 0!
  assert.equal(snap.snappedDx, 550);
  assert.equal(snap.snappedDy, 0);
  assert.equal(snap.guides.length, 2);

  // Single undo slot overwrites previous and clears on restore
  const mem1 = recordSingleDeletedText({ kind: 'copy', key: 'hero_title', text: 'A' });
  const mem2 = recordSingleDeletedText({ kind: 'copy', key: 'hero_subtitle', text: 'B' });
  assert.notEqual(mem1.key, mem2.key);
  const { restored, nextMemory } = consumeSingleDeletedText(mem2);
  assert.equal(restored?.text, 'B');
  assert.equal(nextMemory, null);
});

test('replaceLegacyBrandText normalizes all Vesquex variants while preserving casing', () => {
  assert.equal(replaceLegacyBrandText('VESQUEX-ийн цуглуулга'), 'ARVISQUE-ийн цуглуулга');
  assert.equal(replaceLegacyBrandText('hello@vesquex.mn'), 'hello@arvisque.mn');
  assert.equal(replaceLegacyBrandText('Vesquex Studio'), 'Arvisque Studio');
  assert.equal(replaceLegacyBrandText('ВЕСКҮЭКС СТУДИО ХХК'), 'ARVISQUE СТУДИО ХХК');
  assert.equal(replaceLegacyBrandText('VESQUEX10'), 'ARVISQUE10');
});

test('emailToAdminDocId and non-apparel / no-size product helpers behave accurately', () => {
  assert.equal(
    emailToAdminDocId('  Staff.User+1@Gmail.com '),
    'staff_user_1_gmail_com'
  );

  assert.equal(isNoSizeKey(NO_SIZE_KEY), true);
  assert.equal(isNoSizeKey(''), true);
  assert.equal(isNoSizeKey('M'), false);

  const earphones: Product = {
    ...(SAMPLE_PRODUCTS[0] as Product),
    id: 'arvisque-earphones',
    category: 'Чихэвч',
    sizes: [NO_SIZE_KEY],
    sizeStock: { [NO_SIZE_KEY]: 15 },
    totalStock: 15,
    customSizeChart: null,
  };
  assert.equal(isNoSizeProduct(earphones), true);
  assert.equal(isApparelMeasurementEligible(earphones), false);

  const sneakers: Product = {
    ...(SAMPLE_PRODUCTS[0] as Product),
    id: 'arvisque-shoes',
    category: 'Гутал',
    sizes: ['40', '41', '42'],
    sizeStock: { '40': 2, '41': 4, '42': 1 },
    totalStock: 7,
    customSizeChart: null,
  };
  assert.equal(isNoSizeProduct(sneakers), false);
  assert.equal(isApparelMeasurementEligible(sneakers), false);

  assert.equal(isApparelMeasurementEligible(SAMPLE_PRODUCTS[0] as Product), true);
});

test('BOOTSTRAP_ADMIN_EMAILS authorizes baasankhuu.ma@gmail.com and baasankhuu1470@gmail.com', () => {
  assert.equal(isAuthorizedBootstrapEmail('baasankhuu.ma@gmail.com', BOOTSTRAP_ADMIN_EMAILS), true);
  assert.equal(isAuthorizedBootstrapEmail('  Baasankhuu1470@Gmail.com ', BOOTSTRAP_ADMIN_EMAILS), true);
  assert.equal(isAuthorizedBootstrapEmail('random@gmail.com', BOOTSTRAP_ADMIN_EMAILS), false);
  assert.equal(isAuthorizedBootstrapEmail(null, BOOTSTRAP_ADMIN_EMAILS), false);
});


