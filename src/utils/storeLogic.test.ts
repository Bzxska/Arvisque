import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBulkOrdersCsv,
  buildTransferMemo,
  calculateBulkQuoteTotals,
  computeBulkAnalytics,
  computeEffectiveProductUnitPrice,
  computeSnapAlignment,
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
  isValidSizeSheetId,
  NO_SIZE_KEY,
  recommendSizeForGarment,
  recordSingleDeletedText,
  resolveProductPriceTiers,
  sanitizePhoneInput,
  summarizeSizeSheetEntries,
  validateAndCalculatePromo,
} from './storeLogic';
import {
  BOOTSTRAP_ADMIN_EMAILS,
  DEFAULT_BULK_TIERS,
  DEFAULT_SIZE_CHARTS,
  DEFAULT_STORE_CONFIG,
} from '../data/defaults';
import { MONGOLIA_LOCATIONS, MONGOLIAN_BANKS } from '../data/mongoliaLocations';
import type { BulkOrder, BulkQuoteItem, Product } from '../types/store';

const TEST_HOODIE: Product = {
  id: 'arv-heavy-hoodie',
  sku: 'ARV-HD-480',
  name: 'Eclipse Heavy Hoodie',
  category: 'Малгайтай цамц',
  price: 115000,
  featured: true,
  displayOrder: 1,
  active: true,
  fabricSpec: '480 GSM French Terry',
  description: 'Бүх төрлийн бөөний захиалгын суурь загвар.',
  sizes: ['XS', 'S', 'M', 'L', 'XL', '2XL'],
  sizeStock: { XS: 10, S: 20, M: 30, L: 30, XL: 20, '2XL': 10 },
  totalStock: 120,
  imageUrl: '',
  galleryImages: [],
  customSizeChart: {
    mode: 'tops',
    rows: [
      { size: 'S', minHeight: 160, maxHeight: 170, minWeight: 50, maxWeight: 62, chest: 58 },
      { size: 'M', minHeight: 170, maxHeight: 178, minWeight: 63, maxWeight: 74, chest: 61 },
      { size: 'L', minHeight: 178, maxHeight: 185, minWeight: 75, maxWeight: 86, chest: 64 },
    ],
  },
};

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

test('sizing recommendation prioritizes custom size chart and detects out-of-range', () => {
  const rec = recommendSizeForGarment(173, 68, TEST_HOODIE, DEFAULT_SIZE_CHARTS);
  assert.equal(rec.isCustomChart, true);
  assert.equal(rec.recommendedSize, 'M');
  assert.equal(rec.outOfRange, false);
  assert.equal(rec.matchedRow?.chest, 61);

  const oob = recommendSizeForGarment(220, 145, TEST_HOODIE, DEFAULT_SIZE_CHARTS);
  assert.equal(oob.outOfRange, true);
  assert.equal(oob.recommendedSize, null);
});

test('visual editor snap alignment guides and single just-deleted text memory work accurately', () => {
  const baseRect = { left: 100, right: 200, top: 100, bottom: 140, centerX: 150, centerY: 120 };
  const snap = computeSnapAlignment(547, 3, baseRect, 700, [], true, 6);
  assert.equal(snap.snappedDx, 550);
  assert.equal(snap.snappedDy, 0);
  assert.equal(snap.guides.length, 2);

  const mem1 = recordSingleDeletedText({ kind: 'copy', key: 'hero_title', text: 'A' });
  const mem2 = recordSingleDeletedText({ kind: 'copy', key: 'hero_subtitle', text: 'B' });
  assert.notEqual(mem1.key, mem2.key);
  const { restored, nextMemory } = consumeSingleDeletedText(mem2);
  assert.equal(restored?.text, 'B');
  assert.equal(nextMemory, null);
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
    ...TEST_HOODIE,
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
    ...TEST_HOODIE,
    id: 'arvisque-shoes',
    category: 'Гутал',
    sizes: ['40', '41', '42'],
    sizeStock: { '40': 2, '41': 4, '42': 1 },
    totalStock: 7,
    customSizeChart: null,
  };
  assert.equal(isNoSizeProduct(sneakers), false);
  assert.equal(isApparelMeasurementEligible(sneakers), false);

  assert.equal(isApparelMeasurementEligible(TEST_HOODIE), true);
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

test('collaborative size sheet ID validation and entry summarization work accurately', () => {
  assert.equal(isValidSizeSheetId('SZ-ABC123'), true);
  assert.equal(isValidSizeSheetId('SZ_987654'), true);
  assert.equal(isValidSizeSheetId('short'), false);
  assert.equal(isValidSizeSheetId('bad/id?'), false);

  const res = summarizeSizeSheetEntries(
    [
      { size: 'M', quantity: 2 },
      { size: 'M', quantity: 1 },
      { size: 'L', quantity: 3 },
      { size: 'XS', quantity: 0 },
      { size: '', quantity: 5 },
    ],
    ['S', 'M', 'L', 'XL']
  );

  assert.deepEqual(res.sizeBreakdown, { S: 0, M: 3, L: 3, XL: 0 });
  assert.equal(res.totalQty, 6);
  assert.equal(res.entryCount, 3);
});
