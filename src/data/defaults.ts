import type {
  BulkOccasion,
  BulkPriceTier,
  EditableCopyMeta,
  SizeChartMode,
  SizeChartRow,
  StoreConfig,
} from '../types/store';

export const OWNER_EMAIL = 'baasankhuu.ma@gmail.com';
export const BOOTSTRAP_ADMIN_EMAILS: readonly string[] = [
  OWNER_EMAIL,
  'baasankhuu1470@gmail.com',
];

export const BRAND_ASSETS = {
  topLeftLogo: '/assets/arvisque-logo.png',
  wordmark: '/assets/aistudio/image_a76cee6d.png',
  heroPlanet: '/assets/aistudio/image_21833816.png',
  orbitalStar: '/assets/aistudio/image_23cddd12.png',
  chromeEmblem: '/assets/aistudio/image_3f3dc14f.png',
  editorialPoster: '/src/assets/images/revamped_hero_atelier_backdrop_1798035770338.jpg',
  graduationCrew: '/src/assets/images/bulk_graduation_crew_1798010152991.jpg',
  corporateMerch: '/src/assets/images/bulk_corporate_merch_1798010154026.jpg',
  varsityJacket: '/src/assets/images/bulk_varsity_jacket_1798010167919.jpg',
};

export const DEFAULT_GARMENT_COLORS: string[] = [
  'Нүүрсэн хар',
  'Цагаан саарал',
  'Хар хөх',
  'Ойн ногоон',
  'Элсэн шаргал',
  'Цэвэр цагаан',
];

export const DEFAULT_CUSTOMIZATION_OPTIONS: string[] = [
  'Цээжний хатгамал (Embroidery)',
  'Торгон хэвлэл (Screen Print)',
  'DTF / Товгор хэвлэл (Puff Print)',
  'Хосолсон (Хатгамал + Нурууны хэвлэл)',
  'Хоосон загвар (Хэвлэлгүй)',
];

export const DEFAULT_BULK_TIERS: BulkPriceTier[] = [
  { minQty: 1, discountPercent: 0, label: '1–29 ш' },
  { minQty: 30, discountPercent: 10, label: '30–49 ш' },
  { minQty: 50, discountPercent: 18, label: '50–99 ш' },
  { minQty: 100, discountPercent: 25, label: '100+ ш' },
];

export const BULK_OCCASION_META: Record<
  BulkOccasion,
  { label: string; shortLabel: string; description: string; examplePlaceholder: string }
> = {
  graduation: {
    label: 'Төгсөлтийн хувцас (Анги / Сургууль)',
    shortLabel: 'Төгсөлт',
    description:
      'Их дээд сургууль, ЕБС-ийн төгсөх ангийн он, нэр, дугаартай хүнд даавуун малгайтай цамц болон varsity хүрэм.',
    examplePlaceholder: 'Жишээ: МУИС МТЭС 2026 төгсөх анги / 1-р сургууль 12А',
  },
  corporate: {
    label: 'Байгууллага ба Компанийн мерч',
    shortLabel: 'Байгууллага',
    description:
      'Ажилтнуудын хувцас, шинэ ажилтны багц (welcome kit), оффис болон бизнесийн арга хэмжээний лого хатгамалтай хувцас.',
    examplePlaceholder: 'Жишээ: Гэрэгэ Системс ХХК / Хаан Банк IT хэлтэс',
  },
  club_team: {
    label: 'Клуб, Спорт ба Esports баг',
    shortLabel: 'Клуб / Баг',
    description:
      'Оюутны клуб, спортын шигшээ, esports багийн тоглогчдын нэр, дугаар, ивээн тэтгэгчийн логотой иж бүрдэл.',
    examplePlaceholder: 'Жишээ: Ulaanbaatar Runners Club / Nomads Esports',
  },
  event: {
    label: 'Арга хэмжээ, Концерт & Фестиваль',
    shortLabel: 'Арга хэмжээ',
    description:
      'Хөгжмийн наадам, чуулга уулзалт, хакатон болон сайн дурын ажилтнуудын зохион байгуулагчийн хувцас.',
    examplePlaceholder: 'Жишээ: Playtime Staff 2026 / DevSummit Mongolia',
  },
  hospitality: {
    label: 'Кафе, Ресторан & Брэндийн униформ',
    shortLabel: 'Униформ',
    description:
      'Кофе шоп, ресторан, студийн ажилтнуудын загварлаг ажлын хувцас болон өөрийн шошготой (Private Label) үйлдвэрлэл.',
    examplePlaceholder: 'Жишээ: ROC Caffeine Bar / Nomad Studio',
  },
  other: {
    label: 'Бусад бүлгийн захиалга',
    shortLabel: 'Бусад',
    description:
      'Гэр бүлийн уулзалт, аялал, сургалтын төв болон бусад бүх төрлийн бөөний захиалгат хувцас.',
    examplePlaceholder: 'Жишээ: Хөвсгөл аяллын баг 2026',
  },
};

export const DEFAULT_SIZE_CHARTS: Record<SizeChartMode, SizeChartRow[]> = {
  tops: [
    { size: 'XS', minHeight: 150, maxHeight: 162, minWeight: 42, maxWeight: 53, chest: 55, shoulder: 51, length: 63, sleeve: 56 },
    { size: 'S', minHeight: 158, maxHeight: 169, minWeight: 48, maxWeight: 61, chest: 58, shoulder: 54, length: 66, sleeve: 58 },
    { size: 'M', minHeight: 168, maxHeight: 177, minWeight: 60, maxWeight: 73, chest: 61, shoulder: 57, length: 69, sleeve: 60 },
    { size: 'L', minHeight: 175, maxHeight: 184, minWeight: 72, maxWeight: 85, chest: 64, shoulder: 60, length: 72, sleeve: 62 },
    { size: 'XL', minHeight: 182, maxHeight: 192, minWeight: 84, maxWeight: 98, chest: 67, shoulder: 63, length: 75, sleeve: 64 },
    { size: '2XL', minHeight: 188, maxHeight: 202, minWeight: 96, maxWeight: 118, chest: 70, shoulder: 66, length: 78, sleeve: 66 },
  ],
  tees: [
    { size: 'XS', minHeight: 148, maxHeight: 160, minWeight: 40, maxWeight: 52, chest: 53, shoulder: 49, length: 65, sleeve: 21 },
    { size: 'S', minHeight: 156, maxHeight: 168, minWeight: 46, maxWeight: 60, chest: 56, shoulder: 52, length: 68, sleeve: 22 },
    { size: 'M', minHeight: 167, maxHeight: 177, minWeight: 59, maxWeight: 72, chest: 59, shoulder: 55, length: 71, sleeve: 23 },
    { size: 'L', minHeight: 175, maxHeight: 185, minWeight: 71, maxWeight: 86, chest: 62, shoulder: 58, length: 74, sleeve: 24 },
    { size: 'XL', minHeight: 183, maxHeight: 193, minWeight: 85, maxWeight: 100, chest: 65, shoulder: 61, length: 77, sleeve: 25 },
    { size: '2XL', minHeight: 190, maxHeight: 204, minWeight: 98, maxWeight: 120, chest: 68, shoulder: 64, length: 80, sleeve: 26 },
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

export const EDITABLE_COPY_FIELDS: EditableCopyMeta[] = [
  // Navbar
  { key: 'nav_home', section: 'Дээд цэс (Navbar)', label: 'Цэс: Нүүр' },
  { key: 'nav_collection', section: 'Дээд цэс (Navbar)', label: 'Цэс: Загварууд' },
  { key: 'nav_made', section: 'Дээд цэс (Navbar)', label: 'Цэс: Бүтээлүүд' },
  { key: 'nav_sizing', section: 'Дээд цэс (Navbar)', label: 'Цэс: Хэмжээ' },
  { key: 'nav_tracking', section: 'Дээд цэс (Navbar)', label: 'Цэс: Захиалга хянах' },
  { key: 'nav_bag_label', section: 'Дээд цэс (Navbar)', label: 'Баруун товч: Захиалга' },
  { key: 'nav_instagram_label', section: 'Дээд цэс (Navbar)', label: 'Баруун товч: Instagram' },

  // Home — Hero
  { key: 'hero_eyebrow', section: 'Нүүр — Hero', label: 'Дээд бичиг (Жижиг)' },
  { key: 'hero_title', section: 'Нүүр — Hero', label: 'Гол гарчиг' },
  { key: 'hero_desc', section: 'Нүүр — Hero', label: 'Тайлбар текст', multiline: true },
  { key: 'hero_btn_catalog', section: 'Нүүр — Hero', label: 'Үндсэн товч (Загвар байгаа үед)' },
  { key: 'hero_btn_instagram', section: 'Нүүр — Hero', label: 'Үндсэн товч (Загвар хоосон үед)' },
  { key: 'hero_btn_track', section: 'Нүүр — Hero', label: 'Хоёрдогч товч (Захиалга хянах)' },
  { key: 'hero_occ_1', section: 'Нүүр — Hero', label: 'Төрөл 01' },
  { key: 'hero_occ_2', section: 'Нүүр — Hero', label: 'Төрөл 02' },
  { key: 'hero_occ_3', section: 'Нүүр — Hero', label: 'Төрөл 03' },
  { key: 'hero_occ_4', section: 'Нүүр — Hero', label: 'Төрөл 04' },

  // Home — Featured Work
  { key: 'made_home_heading', section: 'Нүүр — Онцлох бүтээл', label: 'Хэсгийн гарчиг' },
  { key: 'made_home_link_label', section: 'Нүүр — Онцлох бүтээл', label: 'Бүх бүтээл үзэх холбоос' },
  { key: 'made_home_detail_cta', section: 'Нүүр — Онцлох бүтээл', label: 'Дэлгэрэнгүй үзэх товч' },

  // Home — 4-Step Process
  { key: 'process_heading', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Хэсгийн гарчиг' },
  { key: 'process_subtitle', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Дэд тайлбар' },
  { key: 'process_step_1_title', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 01 гарчиг' },
  { key: 'process_step_1_spec', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 01 тайлбар' },
  { key: 'process_step_2_title', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 02 гарчиг' },
  { key: 'process_step_2_spec', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 02 тайлбар' },
  { key: 'process_step_3_title', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 03 гарчиг' },
  { key: 'process_step_3_spec', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 03 тайлбар' },
  { key: 'process_step_4_title', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 04 гарчиг' },
  { key: 'process_step_4_spec', section: 'Нүүр — 4 алхамт үйлдвэрлэл', label: 'Алхам 04 тайлбар' },

  // Home — Discount Curve
  { key: 'curve_heading', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Хэсгийн гарчиг' },
  { key: 'curve_subtitle', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Дэд тайлбар' },
  { key: 'curve_qty_label', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Тоо ширхгийн шошго' },
  { key: 'curve_power_label', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Хэмнэлтийн хүч шошго' },
  { key: 'curve_discount_label', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Хөнгөлөлтийн шошго' },
  { key: 'curve_base_label', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Суурь үнийн шошго' },
  { key: 'curve_max_tier_note', section: 'Нүүр — Хөнгөлөлтийн муруй', label: 'Дээд хөнгөлөлтийн тайлбар' },

  // Home — Contact & Bank Band
  { key: 'home_contact_heading', section: 'Нүүр — Холбоо ба Данс', label: 'Чатын гарчиг' },
  { key: 'home_contact_hours', section: 'Нүүр — Холбоо ба Данс', label: 'Ажиллах цаг' },
  { key: 'home_contact_btn', section: 'Нүүр — Холбоо ба Данс', label: 'Instagram чат товч' },
  { key: 'home_bank_copy_btn', section: 'Нүүр — Холбоо ба Данс', label: 'Данс хуулах товч' },

  // Collection Page
  { key: 'collection_heading', section: 'Загварын сан', label: 'Хуудасны гарчиг' },
  { key: 'collection_subtitle', section: 'Загварын сан', label: 'Хуудасны тайлбар' },
  { key: 'collection_all_label', section: 'Загварын сан', label: 'Бүх ангилал товч' },
  { key: 'collection_no_products_title', section: 'Загварын сан', label: 'Загвар хоосон үеийн гарчиг' },
  { key: 'collection_no_products_desc', section: 'Загварын сан', label: 'Загвар хоосон үеийн тайлбар', multiline: true },
  { key: 'collection_no_products_ig_btn', section: 'Загварын сан', label: 'Хоосон үеийн Instagram товч' },
  { key: 'collection_no_products_made_btn', section: 'Загварын сан', label: 'Хоосон үеийн Бүтээл үзэх товч' },
  { key: 'collection_empty_title', section: 'Загварын сан', label: 'Хоосон хайлтын гарчиг' },
  { key: 'collection_empty_desc', section: 'Загварын сан', label: 'Хоосон хайлтын тайлбар' },
  { key: 'collection_clear_btn', section: 'Загварын сан', label: 'Шүүлтүүр цэвэрлэх товч' },

  // Made Works Page
  { key: 'made_page_heading', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Хуудасны гарчиг' },
  { key: 'made_page_subtitle', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Хуудасны тайлбар', multiline: true },
  { key: 'made_cta_kicker', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Доод хэсгийн шошго' },
  { key: 'made_cta_heading', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Доод хэсгийн гарчиг' },
  { key: 'made_cta_desc', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Доод хэсгийн тайлбар', multiline: true },
  { key: 'made_cta_ig_btn', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Instagram товч' },
  { key: 'made_cta_sizing_btn', section: 'Бүтээсэн бүтээлүүд хуудас', label: 'Хэмжээ шалгах товч' },

  // Sizing Page
  { key: 'sizing_heading', section: 'Хэмжээ тооцоолуур', label: 'Хэмжээ хуудасны гарчиг' },
  { key: 'sizing_subtitle', section: 'Хэмжээ тооцоолуур', label: 'Хэмжээ хуудасны тайлбар', multiline: true },
  { key: 'sizing_select_label', section: 'Хэмжээ тооцоолуур', label: 'Загвар сонгох шошго' },
  { key: 'sizing_height_label', section: 'Хэмжээ тооцоолуур', label: 'Өндөр шошго' },
  { key: 'sizing_weight_label', section: 'Хэмжээ тооцоолуур', label: 'Жин шошго' },
  { key: 'sizing_result_kicker', section: 'Хэмжээ тооцоолуур', label: 'Үр дүнгийн гарчиг' },
  { key: 'sizing_table_heading', section: 'Хэмжээ тооцоолуур', label: 'Хүснэгтийн гарчиг' },

  // Footer
  { key: 'footer_tagline', section: 'Хөл хэсэг (Footer)', label: 'Брэндийн уриа' },
  { key: 'footer_nav_home', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Нүүр' },
  { key: 'footer_nav_collection', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Загварууд' },
  { key: 'footer_nav_made', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Бүтээлүүд' },
  { key: 'footer_nav_sizing', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Хэмжээ' },
  { key: 'footer_nav_tracking', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Захиалга хянах' },
  { key: 'footer_nav_instagram', section: 'Хөл хэсэг (Footer)', label: 'Холбоос: Instagram' },
  { key: 'footer_copyright', section: 'Хөл хэсэг (Footer)', label: 'Зохиогчийн эрх' },
];

export const DEFAULT_COPY: Record<string, string> = {
  // Navbar
  nav_home: 'Нүүр',
  nav_collection: 'Загварууд',
  nav_made: 'Бүтээлүүд',
  nav_sizing: 'Хэмжээ',
  nav_tracking: 'Захиалга хянах',
  nav_bag_label: 'Захиалга',
  nav_instagram_label: 'Instagram',

  // Home — Hero
  hero_eyebrow: 'Хувцас Захиалга',
  hero_title: 'Arvisque Clothing',
  hero_desc: 'Загвараа сонгоод чатаар тохирч, захиалгын явцаа эндээс шууд хянаарай.',
  hero_btn_catalog: 'Үнийн сонголт & Загвар үзэх',
  hero_btn_instagram: 'Instagram чатаар захиалах',
  hero_btn_track: 'Захиалга хянах (Код)',
  hero_occ_1: 'Төгсөлт',
  hero_occ_2: 'Байгууллага',
  hero_occ_3: 'Клуб - Баг',
  hero_occ_4: 'Арга хэмжээ',

  // Home — Featured Work
  made_home_heading: 'Бүтээсэн бүтээлүүд',
  made_home_link_label: 'Бүх бүтээл үзэх',
  made_home_detail_cta: 'Дэлгэрэнгүй үзэх →',

  // Home — 4-Step Process
  process_heading: 'Хэрхэн хийгддэг вэ?',
  process_subtitle: '4 алхамт үйлдвэрлэл / Захиалгаас хүргэлт хүртэл',
  process_step_1_title: 'Чатаар дизайн',
  process_step_1_spec: 'Лого, өнгө, хатгамал',
  process_step_2_title: 'Загвар нэмнэ',
  process_step_2_spec: 'Танд тусгайлан нээнэ',
  process_step_3_title: 'Тоо & Хэмжээ',
  process_step_3_spec: 'Нийт тоо, S–2XL өгнө',
  process_step_4_title: 'Оёдол & Хяналт',
  process_step_4_spec: 'Утасны дугаараар харна',

  // Home — Discount Curve
  curve_heading: 'Тооны хөнгөлөлтийн муруй',
  curve_subtitle: 'Тоо нэмэгдэх тусам үнэ буурна',
  curve_qty_label: 'Захиалгын хэмжээ',
  curve_power_label: 'Хэмнэлтийн хүч',
  curve_discount_label: 'Идэвхжих хөнгөлөлт',
  curve_base_label: 'Суурь',
  curve_max_tier_note: 'Хамгийн дээд бөөний хөнгөлөлт идэвхжсэн',

  // Home — Contact & Bank Band
  home_contact_heading: 'Чатаар дизайнаа тохирох',
  home_contact_hours: 'Өдөр бүр 10:00 – 20:00',
  home_contact_btn: 'Instagram Чат',
  home_bank_copy_btn: 'Данс хуулах',

  // Collection Page
  collection_heading: 'Суурь загварууд',
  collection_subtitle: 'Загвар сонгож тоо ширхгийн үнээ бодуулаарай.',
  collection_all_label: 'Бүгд',
  collection_no_products_title: 'Тусгай захиалгын загвар энд нэмэгдэнэ',
  collection_no_products_desc:
    'Манай студи бэлэн дэлгүүрийн бараа зардаггүй. Та Instagram чатаар загвараа тохирсны дараа админ танд зориулсан захиалгын загварыг энд нэмж, та тоо ширхэг болон хэмжээгээ оруулна.',
  collection_no_products_ig_btn: 'Instagram чатаар холбогдох',
  collection_no_products_made_btn: 'Өмнөх бүтээлүүдийг үзэх',
  collection_empty_title: 'Загвар олдсонгүй.',
  collection_empty_desc: 'Өөр ангилал сонгоод дахин үзнэ үү.',
  collection_clear_btn: 'Цэвэрлэх',

  // Made Works Page
  made_page_heading: 'Бүтээсэн бүтээлүүд',
  made_page_subtitle: 'Хатгамал, хэвлэлээр гүйцэтгэсэн бүлгийн захиалгууд.',
  made_cta_kicker: 'ТАНЫ ДАРААГИЙН ЗАХИАЛГА',
  made_cta_heading: 'Анги эсвэл байгууллагадаа ижил чанартай багц хийлгэх үү?',
  made_cta_desc:
    'Дизайн, өнгө болон хэмжээгээ Instagram чатаар тохирсны дараа танд зориулсан захиалгын загвар бэлдэж өгнө.',
  made_cta_ig_btn: 'Instagram чатаар холбогдох',
  made_cta_sizing_btn: 'Хэмжээ шалгах',

  // Sizing Page
  sizing_heading: 'Хэмжээ тооцоолуур',
  sizing_subtitle: 'Өндөр, жингээрээ таарах хэмжээгээ шалгана уу.',
  sizing_select_label: 'Загвар',
  sizing_height_label: 'Өндөр (см)',
  sizing_weight_label: 'Жин (кг)',
  sizing_result_kicker: 'Тохирох хэмжээ',
  sizing_table_heading: 'Хэмжилт (см)',

  // Footer
  footer_tagline: 'Төгсөлт, Байгууллага, Багийн бөөний хувцас.',
  footer_nav_home: 'Нүүр',
  footer_nav_collection: 'Загварууд',
  footer_nav_made: 'Бүтээлүүд',
  footer_nav_sizing: 'Хэмжээ',
  footer_nav_tracking: 'Хянах',
  footer_nav_instagram: 'Instagram',
  footer_copyright: '© 2026 ARVISQUE',
};

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  bankName: 'Golomt Bank',
  bankAccountHolder: 'ARVISQUE СТУДИО ХХК',
  bankAccountNumber: 'MN660015002015233943',
  transferInstructions: 'Дизайн баталсны дараа 50% урьдчилгаа шилжүүлнэ.',
  currency: '₮',
  shippingFee: 0,
  freeShippingThreshold: 0,
  instagramUrl: 'https://instagram.com/arvisque.mn',
  contactPhone: '',
  contactEmail: '',
  categories: ['Малгайтай цамц', 'Varsity & Хүрэм', 'Футболк', 'Өмд', 'Иж бүрдэл / Аксессуар'],
  promoCodes: [
    {
      id: 'promo-grad2026',
      code: 'GRAD2026',
      type: 'percent',
      value: 5,
      minSubtotal: 1000000,
      active: true,
    },
    {
      id: 'promo-corp10',
      code: 'CORP10',
      type: 'percent',
      value: 10,
      minSubtotal: 3000000,
      active: true,
    },
  ],
  sizeCharts: DEFAULT_SIZE_CHARTS,
  copy: { ...DEFAULT_COPY },
  visualStyles: {},
  customBlocks: [],
  bulkDiscountTiers: DEFAULT_BULK_TIERS,
  depositPercent: 50,
  defaultMoq: 1,
  leadTimeText: '7–14 ажлын өдөр',
  logoUrl: '',
  wordmarkUrl: '',
  faviconUrl: '',
};
