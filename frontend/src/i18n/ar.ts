// Arabic UI text for the /ar pages (phase 1: home, categories, emirates, search).
// Listing titles and descriptions are written by sellers and are shown as entered.

export const AR_CATEGORIES: Record<string, { name: string; description: string }> = {
  goods: { name: 'سلع ومستعمل', description: 'إلكترونيات وأثاث وهواتف وكل ما تحتاجه للبيت، جديد ومستعمل.' },
  property: { name: 'عقارات', description: 'شقق وفلل ومكاتب للإيجار والبيع في جميع الإمارات.' },
  motors: { name: 'سيارات', description: 'سيارات ودراجات ومركبات مستعملة وجديدة.' },
  jobs: { name: 'وظائف', description: 'وظائف من أصحاب العمل وشركات التوظيف.' },
  services: { name: 'خدمات', description: 'نقل أثاث وتنظيف وصيانة مكيفات وفنيون وغيرها.' },
  businesses: { name: 'أعمال للبيع', description: 'مشاريع ومحلات وشراكات تجارية للبيع.' },
};

export const AR_EMIRATES: Record<string, string> = {
  dubai: 'دبي',
  abudhabi: 'أبوظبي',
  sharjah: 'الشارقة',
  ajman: 'عجمان',
  umm_al_quwain: 'أم القيوين',
  ras_al_khaimah: 'رأس الخيمة',
  fujairah: 'الفجيرة',
  al_ain: 'العين',
};

export const AR_CONDITIONS: Record<string, string> = { new: 'جديد', 'like-new': 'شبه جديد', used: 'مستعمل' };

export const AR = {
  siteName: 'سوقلي',
  tagline: 'سوق الإمارات المجاني للبيع والشراء',
  heroTitle: 'بيع واشترِ في الإمارات، مجاناً',
  heroSubtitle: 'سيارات وعقارات ووظائف وخدمات وسلع مستعملة من بائعين في جميع الإمارات. تواصل مباشرة مع البائع.',
  searchPlaceholder: 'عمّ تبحث؟ مثلاً: آيفون، كنبة، تويوتا',
  search: 'بحث',
  postAd: 'أضف إعلاناً',
  signIn: 'تسجيل الدخول',
  english: 'English',
  categories: 'الأقسام',
  emirates: 'الإمارات',
  latest: 'أحدث الإعلانات',
  seeAll: 'عرض الكل',
  noPhoto: 'لا توجد صورة',
  free: 'مجاناً',
  onRequest: 'السعر عند الطلب',
  salaryOnRequest: 'الراتب عند الطلب',
  onQuote: 'السعر حسب الطلب',
  perMonth: ' / شهرياً',
  perYear: ' / سنوياً',
  perHour: ' / للساعة',
  perVisit: ' / للزيارة',
  perDay: ' / لليوم',
  results: (n: number) => (n === 0 ? 'لا توجد نتائج' : n === 1 ? 'إعلان واحد' : n === 2 ? 'إعلانان' : n <= 10 ? `${n} إعلانات` : `${n.toLocaleString('en-US')} إعلان`),
  noResults: 'لا توجد إعلانات مطابقة. جرّب كلمات أقل أو قسماً آخر.',
  loadMore: 'عرض المزيد',
  loading: 'جارٍ التحميل…',
  allCategories: 'كل الأقسام',
  allEmirates: 'كل الإمارات',
  inEmirate: (e: string) => `في ${e}`,
  englishNote: 'صفحة الإعلان والنشر وتسجيل الدخول متاحة حالياً باللغة الإنجليزية.',
  safety: 'لا تدفع مقدماً قبل رؤية الغرض. التقِ بالبائع في مكان عام.',
  safetyLink: 'نصائح الأمان',
  footerAbout: 'سوق إماراتي مجاني للإعلانات المبوبة المحلية.',
  footerLinks: { help: 'المساعدة', safety: 'الأمان', terms: 'الشروط', privacy: 'الخصوصية', contact: 'اتصل بنا' },
  rights: (y: number) => `© ${y} سوقلي. جميع الحقوق محفوظة.`,
  home: 'الرئيسية',
};

// "منذ ٣ أيام"-style relative time, with Western digits as used across the UAE.
export function timeAgoAr(value?: string | Date | null, now: number = Date.now()): string {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor(Math.max(now - then, 0) / 60000);
  if (mins < 1) return 'الآن';
  if (mins < 60) return mins === 1 ? 'منذ دقيقة' : mins === 2 ? 'منذ دقيقتين' : `منذ ${mins} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours === 1 ? 'منذ ساعة' : hours === 2 ? 'منذ ساعتين' : hours <= 10 ? `منذ ${hours} ساعات` : `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? 'منذ يوم' : days === 2 ? 'منذ يومين' : `منذ ${days} أيام`;
  return new Date(then).toLocaleDateString('ar-AE-u-nu-latn', { day: 'numeric', month: 'long' });
}

// Price text for Arabic cards: "1,500 د.إ / شهرياً", or the matching no-price label.
export function priceAr(l: { price: number | null; currency?: string; category?: string; attributes?: Record<string, unknown> }): string {
  const p = l.price === null || l.price === undefined ? NaN : Number(l.price);
  if (!(p > 0)) {
    if (l.category === 'services' && l.attributes?.priceUnit === 'quote') return AR.onQuote;
    if (l.price !== null && l.price !== undefined && (l.category === 'goods' || l.category === 'services')) return AR.free;
    return l.category === 'jobs' ? AR.salaryOnRequest : AR.onRequest;
  }
  const unit = l.category === 'jobs' ? AR.perMonth
    : l.category === 'property' && l.attributes?.purpose === 'rent' ? (l.attributes?.rentPeriod === 'monthly' ? AR.perMonth : AR.perYear)
    : l.category === 'services' ? ({ hour: AR.perHour, visit: AR.perVisit, day: AR.perDay } as Record<string, string>)[String(l.attributes?.priceUnit)] ?? ''
    : '';
  const cur = !l.currency || l.currency === 'AED' ? 'د.إ' : l.currency;
  return `${p.toLocaleString('en-US')} ${cur}${unit}`;
}

// English path ↔ Arabic path for the pages that have an Arabic version.
// English browsing is /listings; the Arabic version is /ar/search.
const AR_PATHS = [/^\/$/, /^\/categories\/[a-z]+$/, /^\/emirates\/[a-z_]+$/, /^\/listings\/\d+$/];
export function arabicPathFor(enPath: string): string | null {
  if (enPath === '/listings') return '/ar/search';
  return AR_PATHS.some((re) => re.test(enPath)) ? (enPath === '/' ? '/ar' : `/ar${enPath}`) : null;
}
export function englishPathFor(arPath: string): string {
  const p = arPath.replace(/^\/ar(?=\/|$)/, '');
  if (p === '/search') return '/listings';
  return p || '/';
}

// Arabic labels and values for the category details on the ad page (keys match listing-attributes.ts).
const AR_VALUES: Record<string, Record<string, string>> = {
  transmission: { automatic: 'أوتوماتيك', manual: 'يدوي' },
  fuel: { petrol: 'بنزين', diesel: 'ديزل', hybrid: 'هجين', electric: 'كهربائي' },
  bodyType: { sedan: 'سيدان', suv: 'دفع رباعي', hatchback: 'هاتشباك', coupe: 'كوبيه', pickup: 'بيك أب', van: 'فان', convertible: 'مكشوفة', other: 'أخرى' },
  purpose: { rent: 'للإيجار', sale: 'للبيع' },
  rentPeriod: { yearly: 'سنوي', monthly: 'شهري' },
  advertiserType: { owner: 'المالك', agent: 'وسيط عقاري', developer: 'مطوّر' },
  propertyType: { apartment: 'شقة', villa: 'فيلا', townhouse: 'تاون هاوس', penthouse: 'بنتهاوس', office: 'مكتب', shop: 'محل', land: 'أرض', room: 'غرفة خاصة', bed_space: 'سرير في سكن مشترك', partition: 'غرفة بفاصل', other: 'أخرى' },
  tenant: { male: 'رجال', female: 'نساء', family: 'عائلة', couple: 'زوجان', any: 'الجميع' },
  food: { any: 'أي طعام', vegetarian: 'مطبخ نباتي' },
  sector: {
    sales: 'مبيعات', admin: 'إدارة وسكرتارية', accounting: 'محاسبة', it: 'تقنية المعلومات', engineering: 'هندسة', construction: 'بناء ومقاولات',
    hospitality: 'ضيافة وفنادق', retail: 'تجزئة', driving: 'قيادة وتوصيل', healthcare: 'رعاية صحية', education: 'تعليم', marketing: 'تسويق',
    security: 'أمن وحراسة', cleaning: 'تنظيف', beauty: 'تجميل', logistics: 'لوجستيات', other: 'أخرى',
  },
  jobType: { full_time: 'دوام كامل', part_time: 'دوام جزئي', contract: 'عقد', temporary: 'مؤقت', internship: 'تدريب', freelance: 'عمل حر' },
  workMode: { onsite: 'في موقع العمل', remote: 'عن بُعد', hybrid: 'هجين' },
  experience: { entry: 'بدون خبرة', junior: 'مبتدئ', mid: 'متوسط الخبرة', senior: 'خبير', lead: 'قيادي' },
  serviceType: {
    movers: 'نقل أثاث', cleaning: 'تنظيف', ac_repair: 'صيانة مكيفات', handyman: 'صيانة عامة', plumbing: 'سباكة', electrical: 'كهرباء',
    painting: 'دهان', pest_control: 'مكافحة حشرات', carpentry: 'نجارة', tutoring: 'دروس خصوصية', beauty: 'تجميل منزلي',
    car_service: 'خدمة وغسيل سيارات', it_repair: 'صيانة هواتف وكمبيوتر', events: 'مناسبات وتصوير', pets: 'رعاية حيوانات أليفة',
    domestic: 'عاملات منزليات ومربيات', pro_services: 'خدمات المندوب والتأشيرات', consultancy: 'استشارات أعمال', health: 'صحة وعافية', web: 'تطوير مواقع وتطبيقات', other: 'خدمات أخرى',
  },
  priceUnit: { fixed: 'سعر ثابت', hour: 'بالساعة', visit: 'بالزيارة', day: 'باليوم', quote: 'حسب الطلب' },
};

const num = (v: unknown) => Number(v).toLocaleString('en-US');

export function attributeRowsAr(category: string | undefined, a?: Record<string, unknown> | null): Array<[string, string]> {
  if (!a) return [];
  const rows: Array<[string, string]> = [];
  const add = (label: string, value: string | undefined) => { if (value) rows.push([label, value]); };
  const v = (key: string) => {
    const raw = a[key];
    if (typeof raw !== 'string' && typeof raw !== 'number') return undefined;
    if (raw === '') return undefined;
    return AR_VALUES[key]?.[String(raw)] ?? String(raw);
  };
  if (category === 'motors') {
    add('الشركة المصنعة', v('make'));
    add('الطراز', v('model'));
    add('سنة الصنع', v('year'));
    add('المسافة المقطوعة', a.mileage !== undefined ? `${num(a.mileage)} كم` : undefined);
    add('ناقل الحركة', v('transmission'));
    add('الوقود', v('fuel'));
    add('نوع الهيكل', v('bodyType'));
  } else if (category === 'property') {
    add('الغرض', v('purpose'));
    add('نوع العقار', v('propertyType'));
    add('غرف النوم', a.bedrooms === 0 ? 'استوديو' : v('bedrooms'));
    add('الحمامات', v('bathrooms'));
    add('المساحة', a.sizeSqft !== undefined ? `${num(a.sizeSqft)} قدم²` : undefined);
    add('الأثاث', a.furnished === true ? 'مفروشة' : a.furnished === false ? 'غير مفروشة' : undefined);
    if (a.purpose === 'rent') add('الإيجار', a.rentPeriod === 'monthly' ? 'شهري' : 'سنوي');
    add('المعلن', v('advertiserType'));
    add('مناسب لـ', v('tenant'));
    add('المطبخ', v('food'));
    add('أقرب محطة مترو', v('metro'));
    add('شامل الفواتير', a.billsIncluded === true ? 'نعم' : undefined);
    add('رقم تصريح الإعلان', v('permitNumber'));
    add('رقم الوسيط (BRN)', v('brn'));
  } else if (category === 'jobs') {
    add('الشركة', v('company'));
    add('القطاع', v('sector'));
    add('نوع الوظيفة', v('jobType'));
    add('مكان العمل', v('workMode'));
    add('الخبرة', v('experience'));
    add('أعلى راتب', a.salaryMax !== undefined ? `${num(a.salaryMax)} د.إ شهرياً` : undefined);
    add('التأشيرة', a.visa === true ? 'يوفرها صاحب العمل' : a.visa === false ? 'غير متوفرة' : undefined);
  } else if (category === 'services') {
    add('نوع الخدمة', v('serviceType'));
    add('طريقة التسعير', v('priceUnit'));
    add('المناطق المخدومة', v('areas'));
    add('الرخصة التجارية', a.licensed === true ? 'منشأة مرخصة' : a.licensed === false ? 'فرد' : undefined);
    add('خدمة في نفس اليوم', a.sameDay === true ? 'متاحة' : undefined);
  }
  return rows;
}
