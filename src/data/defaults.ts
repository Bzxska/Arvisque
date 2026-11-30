import type { Product, SizeChartMode, SizeChartRow, StoreConfig } from '../types/store';

export const OWNER_EMAIL = 'baasankhuu.ma@gmail.com';

export const BRAND_ASSETS = {
  wordmark: '/assets/aistudio/image_a76cee6d.png',
  heroPlanet: '/assets/aistudio/image_21833816.png',
  orbitalStar: '/assets/aistudio/image_23cddd12.png',
  chromeEmblem: '/assets/aistudio/image_3f3dc14f.png',
  editorialPoster: '/assets/aistudio/image_7b95dc5f.png',
};

export const PRODUCT_STUDIO_IMAGES = {
  hoodie: '/src/assets/images/vesquex_heavy_hoodie_1795086617545.jpg',
  tee: '/src/assets/images/vesquex_boxy_tee_1795086618904.jpg',
  cargo: '/src/assets/images/vesquex_cargo_pants_1795086618589.jpg',
  jacket: '/src/assets/images/vesquex_zip_jacket_1795086617473.jpg',
};

export const DEFAULT_SIZE_CHARTS: Record<SizeChartMode, SizeChartRow[]> = {
  tops: [
    { size: 'S', minHeight: 158, maxHeight: 169, minWeight: 48, maxWeight: 61, chest: 58, shoulder: 54, length: 66, sleeve: 58 },
    { size: 'M', minHeight: 168, maxHeight: 177, minWeight: 60, maxWeight: 73, chest: 61, shoulder: 57, length: 69, sleeve: 60 },
    { size: 'L', minHeight: 175, maxHeight: 184, minWeight: 72, maxWeight: 85, chest: 64, shoulder: 60, length: 72, sleeve: 62 },
    { size: 'XL', minHeight: 182, maxHeight: 194, minWeight: 84, maxWeight: 102, chest: 67, shoulder: 63, length: 75, sleeve: 64 },
  ],
  tees: [
    { size: 'S', minHeight: 156, maxHeight: 168, minWeight: 46, maxWeight: 60, chest: 56, shoulder: 52, length: 68, sleeve: 22 },
    { size: 'M', minHeight: 167, maxHeight: 177, minWeight: 59, maxWeight: 72, chest: 59, shoulder: 55, length: 71, sleeve: 23 },
    { size: 'L', minHeight: 175, maxHeight: 185, minWeight: 71, maxWeight: 86, chest: 62, shoulder: 58, length: 74, sleeve: 24 },
    { size: 'XL', minHeight: 183, maxHeight: 195, minWeight: 85, maxWeight: 104, chest: 65, shoulder: 61, length: 77, sleeve: 25 },
  ],
  bottoms: [
    { size: 'S', minHeight: 158, maxHeight: 170, minWeight: 48, maxWeight: 62, waist: 74, thigh: 32, length: 101, inseam: 72 },
    { size: 'M', minHeight: 169, maxHeight: 178, minWeight: 61, maxWeight: 74, waist: 79, thigh: 34, length: 104, inseam: 74 },
    { size: 'L', minHeight: 176, maxHeight: 186, minWeight: 73, maxWeight: 88, waist: 84, thigh: 36, length: 107, inseam: 76 },
    { size: 'XL', minHeight: 184, maxHeight: 195, minWeight: 86, maxWeight: 105, waist: 90, thigh: 38, length: 110, inseam: 78 },
  ],
  accessories: [
    { size: 'OS', minHeight: 145, maxHeight: 205, minWeight: 40, maxWeight: 120, circumference: 58, notes: 'Тохируулагчтай чөлөөт хэмжээ (55–61 см)' },
  ],
};

export interface EditableCopyMeta {
  key: string;
  section: string;
  label: string;
  multiline?: boolean;
}

export const EDITABLE_COPY_FIELDS: EditableCopyMeta[] = [
  { key: 'hero_eyebrow', section: 'Нүүр — Hero', label: 'Дээд шошго' },
  { key: 'hero_title', section: 'Нүүр — Hero', label: 'Гол гарчиг' },
  { key: 'hero_subtitle', section: 'Нүүр — Hero', label: 'Тайлбар текст', multiline: true },
  { key: 'hero_cta_primary', section: 'Нүүр — Hero', label: 'Үндсэн товч' },
  { key: 'hero_cta_secondary', section: 'Нүүр — Hero', label: 'Хоёрдогч товч' },
  { key: 'spec_1_value', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 1 утга' },
  { key: 'spec_1_label', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 1 тайлбар' },
  { key: 'spec_2_value', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 2 утга' },
  { key: 'spec_2_label', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 2 тайлбар' },
  { key: 'spec_3_value', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 3 утга' },
  { key: 'spec_3_label', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 3 тайлбар' },
  { key: 'spec_4_value', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 4 утга' },
  { key: 'spec_4_label', section: 'Нүүр — Үзүүлэлт', label: 'Үзүүлэлт 4 тайлбар' },
  { key: 'featured_heading', section: 'Нүүр — Онцлох', label: 'Онцлох хэсгийн гарчиг' },
  { key: 'featured_subtitle', section: 'Нүүр — Онцлох', label: 'Онцлох хэсгийн тайлбар' },
  { key: 'featured_link_label', section: 'Нүүр — Онцлох', label: 'Бүх загвар харах холбоос' },
  { key: 'guide_heading', section: 'Нүүр — Захиалгын заавар', label: 'Захиалгын заавар гарчиг' },
  { key: 'guide_step_1_title', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 1 гарчиг' },
  { key: 'guide_step_1_desc', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 1 тайлбар', multiline: true },
  { key: 'guide_step_2_title', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 2 гарчиг' },
  { key: 'guide_step_2_desc', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 2 тайлбар', multiline: true },
  { key: 'guide_step_3_title', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 3 гарчиг' },
  { key: 'guide_step_3_desc', section: 'Нүүр — Захиалгын заавар', label: 'Алхам 3 тайлбар', multiline: true },
  { key: 'rural_delivery_notice', section: 'Нүүр — Захиалгын заавар', label: 'Орон нутгийн хүргэлтийн анхааруулга', multiline: true },
  { key: 'policy_heading', section: 'Нүүр — Буцаалт ба Холбоо', label: 'Буцаалтын бодлого гарчиг' },
  { key: 'policy_body', section: 'Нүүр — Буцаалт ба Холбоо', label: 'Буцаалтын нөхцөл', multiline: true },
  { key: 'contact_heading', section: 'Нүүр — Буцаалт ба Холбоо', label: 'Холбоо барих гарчиг' },
  { key: 'contact_hours', section: 'Нүүр — Буцаалт ба Холбоо', label: 'Ажиллах цаг' },
  { key: 'collection_heading', section: 'Цуглуулга', label: 'Цуглуулгын гарчиг' },
  { key: 'collection_subtitle', section: 'Цуглуулга', label: 'Цуглуулгын тайлбар' },
  { key: 'sizing_heading', section: 'Хэмжээ тооцоолуур', label: 'Хэмжээ хуудасны гарчиг' },
  { key: 'sizing_subtitle', section: 'Хэмжээ тооцоолуур', label: 'Хэмжээ хуудасны тайлбар', multiline: true },
  { key: 'footer_tagline', section: 'Хөл хэсэг (Footer)', label: 'Брэндийн уриа' },
];

export const DEFAULT_COPY: Record<string, string> = {
  hero_eyebrow: 'Улаанбаатар · 2026',
  hero_title: 'Хүнд даавуу. Цэвэр силуэт.',
  hero_subtitle:
    '480 GSM хүнд хөвөн, нарийн эсгүүр бүхий ARVISQUE-ийн хязгаарлагдмал цуглуулга.',
  hero_cta_primary: 'Цуглуулга үзэх',
  hero_cta_secondary: 'Хэмжээ тооцоолох',
  spec_1_value: '480 GSM',
  spec_1_label: 'Хүнд даавуун хийц',
  spec_2_value: '24–48 ЦАГ',
  spec_2_label: 'Улаанбаатар хот дотор хүргэлт',
  spec_3_value: '21 АЙМАГ',
  spec_3_label: 'Орон нутгийн унаанд хүргэнэ',
  spec_4_value: '72 ЦАГ',
  spec_4_label: 'Хэмжээ солиулах баталгаа',
  featured_heading: 'Онцлох загварууд',
  featured_subtitle: 'Хязгаарлагдмал тоотой гарсан үндсэн загварууд.',
  featured_link_label: 'Бүх загварыг үзэх',
  guide_heading: 'Дансаар захиалах 3 алхам',
  guide_step_1_title: 'Загвар ба хэмжээгээ сонгох',
  guide_step_1_desc: 'Өөрийн өндөр, жинд тохирох хэмжээг тооцоолуураар шалгаад сагсанд нэмнэ үү.',
  guide_step_2_title: 'Дансаар төлбөрөө шилжүүлэх',
  guide_step_2_desc: 'Доорх хүлээн авах данс руу гүйлгээний утга дээр НЭР + УТАСНЫ ДУГААРАА заавал бичиж шилжүүлнэ.',
  guide_step_3_title: 'Баталгаажуулалт ба хүргэлт',
  guide_step_3_desc: 'Төлбөр шалгагдсаны дараа 24–48 цагийн дотор таны хаягаар хүргэлтэд гарна.',
  rural_delivery_notice:
    'Хөдөө орон нутгийн захиалгыг Улаанбаатараас тухайн аймаг, сумын хот хоорондын унаа болон шуудангийн цэгт хүргэж өгнө (унааны төлбөрийг хүлээн авагч тал хариуцна).',
  policy_heading: 'Буцаалт ба солилцооны бодлого',
  policy_body:
    'Хувцсыг өмсөж хэрэглээгүй, шошго бүрэн бүтэн, угаагаагүй нөхцөлд хүлээн авснаас хойш 72 цагийн дотор өөр хэмжээгээр солих боломжтой. Үйлдвэрийн гэмтэлтэй бүтээгдэхүүнийг 100% үнэгүй сольж, эсвэл буцаан олгоно.',
  contact_heading: 'Холбоо барих',
  contact_hours: 'Өдөр бүр 10:00 – 20:00 (УБ цагаар)',
  collection_heading: 'Бүрэн цуглуулга',
  collection_subtitle: 'Ангилал болон нэрээр шүүж өөрт тохирох загвараа олоорой.',
  sizing_heading: 'Хэмжээ тооцоолуур ба хүснэгт',
  sizing_subtitle:
    'Өөрийн өндөр болон жинг оруулаад сонгосон хувцасныхаа яг таарах хэмжээ, бодит сантиметрийн хэмжилтийг шууд хараарай.',
  footer_tagline: 'Улаанбаатарт бүтээв. Хязгаарлагдмал үйлдвэрлэл.',
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  bankName: 'Хаан банк',
  bankAccountHolder: 'ARVISQUE СТУДИО ХХК',
  bankAccountNumber: '5021 4892 10',
  transferInstructions:
    'Гүйлгээний утга дээр захиалагчийн ОВОГ НЭР болон 8 ОРОНТОЙ УТАСНЫ ДУГААРАА зай авч тодорхой бичнэ үү.',
  currency: '₮',
  shippingFee: 5000,
  freeShippingThreshold: 180000,
  instagramUrl: 'https://instagram.com/arvisque.mn',
  contactPhone: '8811-4090',
  contactEmail: 'hello@arvisque.mn',
  categories: ['Малгайтай цамц', 'Футболк', 'Өмд', 'Гадуур хувцас', 'Нэмэлт хэрэгсэл'],
  promoCodes: [
    {
      id: 'promo-arvisque10',
      code: 'ARVISQUE10',
      type: 'percent',
      value: 10,
      minSubtotal: 100000,
      active: true,
    },
    {
      id: 'promo-ub15k',
      code: 'UB15000',
      type: 'fixed',
      value: 15000,
      minSubtotal: 150000,
      active: true,
    },
  ],
  sizeCharts: DEFAULT_SIZE_CHARTS,
  copy: { ...DEFAULT_COPY },
  visualStyles: {},
  customBlocks: [],
};

export const SAMPLE_PRODUCTS: Omit<Product, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'vx-hoodie-obsidian',
    sku: 'VX-HD-001',
    name: 'Eclipse 480GSM Хүнд Малгайтай Цамц',
    category: 'Малгайтай цамц',
    price: 165000,
    featured: true,
    displayOrder: 1,
    active: true,
    dropTag: 'DROP 01',
    fabricSpec: '100% Самнасан хөвөн · 480 GSM · Угаасан нүүрсэн хар',
    description:
      'Унасан мөртэй, богинодуу өргөн (boxy) эсгүүртэй хүнд даавуун малгайтай цамц. Давхар дотортой хэлбэр барих малгай болон нарийн улаан хүрэн оёдолтой.',
    sizes: ['S', 'M', 'L', 'XL'],
    sizeStock: { S: 4, M: 8, L: 6, XL: 2 },
    totalStock: 20,
    imageUrl: PRODUCT_STUDIO_IMAGES.hoodie,
    galleryImages: [PRODUCT_STUDIO_IMAGES.jacket, PRODUCT_STUDIO_IMAGES.tee],
    customSizeChart: {
      mode: 'tops',
      rows: [
        { size: 'S', minHeight: 158, maxHeight: 169, minWeight: 48, maxWeight: 61, chest: 60, shoulder: 56, length: 65, sleeve: 58 },
        { size: 'M', minHeight: 168, maxHeight: 177, minWeight: 60, maxWeight: 74, chest: 63, shoulder: 59, length: 68, sleeve: 60 },
        { size: 'L', minHeight: 175, maxHeight: 185, minWeight: 73, maxWeight: 87, chest: 66, shoulder: 62, length: 71, sleeve: 62 },
        { size: 'XL', minHeight: 183, maxHeight: 195, minWeight: 85, maxWeight: 105, chest: 69, shoulder: 65, length: 74, sleeve: 64 },
      ],
    },
  },
  {
    id: 'vx-jacket-crimson',
    sku: 'VX-JK-002',
    name: 'Orbit Давхар Цахилгаантай Канвас Хүрэм',
    category: 'Гадуур хувцас',
    price: 245000,
    featured: true,
    displayOrder: 2,
    active: true,
    dropTag: 'ХЯЗГААРЛАГДМАЛ',
    fabricSpec: '14oz Зузаан хөвөн канвас · Гүн улаан сатин дотор',
    description:
      'Хоёр талдаа онгойдог металл цахилгаантай, цээжний давхар халаастай богино эсгүүртэй ажлын загварын хүрэм. Дотор талдаа ARVISQUE-ийн гүн улаан дотортой.',
    sizes: ['S', 'M', 'L', 'XL'],
    sizeStock: { S: 2, M: 5, L: 3, XL: 0 },
    totalStock: 10,
    imageUrl: PRODUCT_STUDIO_IMAGES.jacket,
    galleryImages: [PRODUCT_STUDIO_IMAGES.hoodie],
    customSizeChart: null,
  },
  {
    id: 'vx-tee-grid',
    sku: 'VX-TE-003',
    name: 'Axis 300GSM Бокси Футболк',
    category: 'Футболк',
    price: 85000,
    featured: true,
    displayOrder: 3,
    active: true,
    dropTag: 'ҮНДСЭН ЗАГВАР',
    fabricSpec: '100% Хүнд хөвөн · 300 GSM · Зузаан зах',
    description:
      'Хэлбэрээ алдахгүй 3 см зузаан захтай, нуруу хэсэгтээ геометрийн улаан оёдлын хийцтэй өргөн эсгүүртэй футболк.',
    sizes: ['S', 'M', 'L', 'XL'],
    sizeStock: { S: 6, M: 10, L: 9, XL: 5 },
    totalStock: 30,
    imageUrl: PRODUCT_STUDIO_IMAGES.tee,
    galleryImages: [PRODUCT_STUDIO_IMAGES.hoodie],
    customSizeChart: null,
  },
  {
    id: 'vx-cargo-tactical',
    sku: 'VX-PT-004',
    name: 'Strata Өргөн Техникийн Карго Өмд',
    category: 'Өмд',
    price: 175000,
    featured: true,
    displayOrder: 4,
    active: true,
    dropTag: 'DROP 01',
    fabricSpec: '65% Хөвөн / 35% Техникийн нейлон · Ус түлхэх бүрхүүл',
    description:
      'Өвдөгний нугалаас бүхий эргономик эсгүүр, металл цахилгаантай хажуугийн халаас, шулуун өргөн шуумагтай өдөр тутмын техникийн карго өмд.',
    sizes: ['S', 'M', 'L', 'XL'],
    sizeStock: { S: 3, M: 6, L: 2, XL: 1 },
    totalStock: 12,
    imageUrl: PRODUCT_STUDIO_IMAGES.cargo,
    galleryImages: [PRODUCT_STUDIO_IMAGES.jacket],
    customSizeChart: null,
  },
];
