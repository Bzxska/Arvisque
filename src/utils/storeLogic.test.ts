import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateCustomerHistory,
  applyStockDeltaToProduct,
  buildBulkOrdersCsv,
  buildOrdersCsv,
  buildTransferMemo,
  calculateBagTotals,
  calculateBulkQuoteTotals,
  computeAnalytics,
  computeBulkAnalytics,
  computeEffectiveProductUnitPrice,
  computeSnapAlignment,
  computeStockTransition,
  consumeSingleDeletedText,
  distributeGroupSizes,
  emailToAdminDocId,
  formatMnt,
  getLowestBulkUnitPrice,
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
  resolveProductPriceTiers,
  sanitizePhoneInput,
  validateAndCalculatePromo,
} from './storeLogic';
import {
  BOOTSTRAP_ADMIN_EMAILS,
  DEFAULT_BULK_TIERS,
  DEFAULT_SIZE_CHARTS,
  DEFAULT_STORE_CONFIG,
  SAMPLE_PRODUCTS,
} from '../data/defaults';
import { MONGOLIA_LOCATIONS, MONGOLIAN_BANKS } from '../data/mongoliaLocations';
import type { BulkOrder, BulkQuoteItem, Order, Product } from '../types/store';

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
  const tooLow = validateAndCalculatePromo('GRAD2026', 500000, promos);
  assert.equal(tooLow.valid, false);

  const okPercent = validateAndCalculatePromo('grad2026', 2000000, promos);
  assert.equal(okPercent.valid, true);
  assert.equal(okPercent.discountAmount, 100000);

  const okCorp = validateAndCalculatePromo('CORP10', 4000000, promos);
  assert.equal(okCorp.valid, true);
  assert.equal(okCorp.discountAmount, 400000);

  const badCode = validateAndCalculatePromo('NOTREAL', 2000000, promos);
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

  const customPromo = {
    id: 'p-10',
    code: 'TEST10',
    type: 'percent' as const,
    value: 10,
    minSubtotal: 100000,
    active: true,
  };
  const above = calculateBagTotals([{ ...item, quantity: 3 }], 5000, 180000, customPromo);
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
  assert.equal(rec.matchedRow?.chest, 61);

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

test('bulk quote totals, tier discounts, group size distribution, and bulk analytics work accurately', () => {
  const dist = distributeGroupSizes(40, 'unisex', ['XS', 'S', 'M', 'L', 'XL', '2XL']);
  const sum = Object.values(dist).reduce((acc, q) => acc + q, 0);
  assert.equal(sum, 40);

  const item: BulkQuoteItem = {
    id: 'line-1',
    productId: 'arv-heavy-hoodie',
    sku: 'ARV-HD-480',
    name: 'Eclipse Hoodie',
    category: 'Малгайтай цамц',
    imageUrl: '',
    baseUnitPrice: 100000,
    minOrderQty: 15,
    color: 'Нүүрсэн хар',
    customization: 'Цээжний хатгамал',
    customNote: 'МУИС 2026',
    sizeBreakdown: { S: 10, M: 20, L: 20 },
    totalQty: 50,
  };

  const totals = calculateBulkQuoteTotals([item], DEFAULT_BULK_TIERS, null, 50);
  assert.equal(totals.totalPieces, 50);
  assert.equal(totals.volumeDiscountPercent, 18);
  assert.equal(totals.rawSubtotal, 5000000);
  assert.equal(totals.volumeSavings, 900000);
  assert.equal(totals.total, 4100000);
  assert.equal(totals.depositAmount, 2050000);

  const now = Date.now();
  const sampleBulkOrders: BulkOrder[] = [
    {
      id: 'b1',
      orderNumber: 'ARV-261222-B001',
      userId: '',
      status: 'in_production',
      occasion: 'graduation',
      organizationName: 'МУИС МТЭС 2026',
      contactName: 'Бат',
      contactEmail: 'bat@num.edu.mn',
      contactPhone: '88114090',
      targetDate: '2026-05-20',
      designNotes: 'Цээж лого',
      designLink: '',
      address: {
        city: 'Улаанбаатар хот',
        district: 'Сүхбаатар дүүрэг',
        khoroo: '8-р хороо',
        building: '1',
        apartment: '',
        extraNote: '',
      },
      paymentMode: 'deposit_transfer',
      senderBank: 'Хаан банк',
      senderAccountName: 'Бат',
      transferMemo: 'МУИС 88114090',
      items: [
        {
          productId: 'arv-heavy-hoodie',
          sku: 'ARV-HD-480',
          name: 'Eclipse Hoodie',
          category: 'Малгайтай цамц',
          color: 'Нүүрсэн хар',
          customization: 'Цээжний хатгамал',
          customNote: '',
          sizeBreakdown: { S: 10, M: 20, L: 20 },
          totalQty: 50,
          baseUnitPrice: 100000,
          unitPrice: 82000,
          lineTotal: 4100000,
        },
      ],
      totalPieces: 50,
      volumeDiscountPercent: 18,
      subtotal: 4100000,
      discountAmount: 0,
      promoCode: '',
      totalAmount: 4100000,
      depositAmount: 2050000,
      adminNote: '',
      createdAtMs: now - 3600_000,
    },
  ];

  const analytics = computeBulkAnalytics(sampleBulkOrders, 30, now);
  assert.equal(analytics.totalPiecesOrdered, 50);
  assert.equal(analytics.confirmedRevenue, 4100000);
  assert.equal(analytics.statusCounts.in_production, 1);
  assert.ok(buildBulkOrdersCsv(sampleBulkOrders).includes('ARV-261222-B001'));
});

test('per-product priceTiers resolve exact per-quantity prices and fall back to global tiers cleanly', () => {
  const customTiers = [
    { minQty: 15, unitPrice: 115000, label: '15–29 ш' },
    { minQty: 30, unitPrice: 105000, label: '30–49 ш' },
    { minQty: 50, unitPrice: 95000, label: '50–99 ш' },
    { minQty: 100, unitPrice: 85000, label: '100+ ш' },
  ];

  const resolved = resolveProductPriceTiers(115000, customTiers, DEFAULT_BULK_TIERS);
  assert.equal(resolved.length, 4);
  assert.equal(resolved[3].unitPrice, 85000);
  assert.equal(resolved[3].discountPercent, 26);

  const at35 = computeEffectiveProductUnitPrice(115000, 35, customTiers, DEFAULT_BULK_TIERS);
  assert.equal(at35.unitPrice, 105000);
  assert.equal(at35.nextTier?.minQty, 50);
  assert.equal(at35.piecesToNextTier, 15);

  assert.equal(getLowestBulkUnitPrice(115000, DEFAULT_BULK_TIERS, customTiers), 85000);

  const tieredItem: BulkQuoteItem = {
    id: 'line-tier',
    productId: 'arv-heavy-hoodie',
    sku: 'ARV-HD-480',
    name: 'Eclipse Hoodie',
    category: 'Малгайтай цамц',
    imageUrl: '',
    baseUnitPrice: 115000,
    priceTiers: customTiers,
    minOrderQty: 15,
    color: 'Нүүрсэн хар',
    customization: 'Чатаар тохирно',
    customNote: '',
    sizeBreakdown: { M: 50, L: 50 },
    totalQty: 100,
  };

  const totals = calculateBulkQuoteTotals([tieredItem], DEFAULT_BULK_TIERS, null, 50);
  assert.equal(totals.totalPieces, 100);
  assert.equal(totals.total, 8500000);
  assert.equal(totals.volumeSavings, 3000000);
  assert.equal(totals.depositAmount, 4250000);
});




