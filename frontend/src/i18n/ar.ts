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
    : l.category === 'property' && l.attributes?.purpose === 'rent' ? AR.perYear
    : l.category === 'services' ? ({ hour: AR.perHour, visit: AR.perVisit, day: AR.perDay } as Record<string, string>)[String(l.attributes?.priceUnit)] ?? ''
    : '';
  const cur = !l.currency || l.currency === 'AED' ? 'د.إ' : l.currency;
  return `${p.toLocaleString('en-US')} ${cur}${unit}`;
}

// English path ↔ Arabic path for the pages that have an Arabic version.
// English browsing is /listings; the Arabic version is /ar/search.
const AR_PATHS = [/^\/$/, /^\/categories\/[a-z]+$/, /^\/emirates\/[a-z_]+$/];
export function arabicPathFor(enPath: string): string | null {
  if (enPath === '/listings') return '/ar/search';
  return AR_PATHS.some((re) => re.test(enPath)) ? (enPath === '/' ? '/ar' : `/ar${enPath}`) : null;
}
export function englishPathFor(arPath: string): string {
  const p = arPath.replace(/^\/ar(?=\/|$)/, '');
  if (p === '/search') return '/listings';
  return p || '/';
}
