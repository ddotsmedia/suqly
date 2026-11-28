// Goods ("Classifieds") and Motors sub-categories and their item types, modelled on Dubizzle's menus.
// The item type is stored on the listing as attributes.itemType. Car sub-categories have no types:
// they use the make attribute instead.
// SAME CONTENT as backend/src/listings/goods-taxonomy.ts — a test checks the two files match.

export type GoodsType = { slug: string; name: string };
export type GoodsSub = { slug: string; name: string; group: string; types: GoodsType[] };

const t = (...pairs: [string, string][]): GoodsType[] => pairs.map(([slug, name]) => ({ slug, name }));

// Groups are the menu headings; sub-categories keep the slugs ads already use where they existed.
export const GOODS_TAXONOMY: GoodsSub[] = [
  {
    slug: 'mobile-phones', name: 'Mobile phones', group: 'Mobiles & tablets',
    types: t(['apple', 'Apple iPhone'], ['samsung', 'Samsung'], ['huawei', 'Huawei'], ['xiaomi', 'Xiaomi'], ['oppo', 'Oppo'], ['oneplus', 'OnePlus'],
      ['honor', 'Honor'], ['google', 'Google Pixel'], ['nokia', 'Nokia'], ['vivo', 'Vivo'], ['motorola', 'Motorola'], ['realme', 'Realme'],
      ['sony', 'Sony'], ['nothing', 'Nothing'], ['infinix', 'Infinix'], ['tecno', 'Tecno'], ['other', 'Other phones']),
  },
  {
    slug: 'tablets', name: 'Tablets', group: 'Mobiles & tablets',
    types: t(['ipad', 'Apple iPad'], ['samsung', 'Samsung Galaxy Tab'], ['huawei', 'Huawei'], ['lenovo', 'Lenovo'], ['xiaomi', 'Xiaomi'], ['other', 'Other tablets']),
  },
  {
    slug: 'phone-accessories', name: 'Phone & tablet accessories', group: 'Mobiles & tablets',
    types: t(['cases', 'Cases & covers'], ['chargers', 'Chargers & cables'], ['headphones', 'Headphones & earbuds'], ['power-banks', 'Power banks'],
      ['screen-protectors', 'Screen protectors'], ['other', 'Other accessories']),
  },
  {
    slug: 'electronics', name: 'Electronics', group: 'Electronics',
    types: t(['tvs', 'Televisions'], ['home-audio', 'Home audio & turntables'], ['home-theater', 'Home theater'], ['gadgets', 'Gadgets'],
      ['wearables', 'Smartwatches & wearables'], ['smart-home', 'Smart home'], ['projectors', 'Projectors'], ['car-electronics', 'Car electronics'],
      ['satellite', 'Satellite & cable TV'], ['accessories', 'Electronic accessories'], ['other', 'Other electronics']),
  },
  {
    slug: 'computers', name: 'Computers & networking', group: 'Electronics',
    types: t(['laptops', 'Laptops'], ['desktops', 'Desktops'], ['monitors', 'Monitors'], ['printers', 'Printers & scanners'], ['networking', 'Networking & Wi-Fi'],
      ['components', 'Components & parts'], ['storage', 'Storage & hard drives'], ['accessories', 'Keyboards, mice & accessories'], ['other', 'Other']),
  },
  {
    slug: 'cameras', name: 'Cameras & imaging', group: 'Electronics',
    types: t(['dslr', 'DSLR cameras'], ['mirrorless', 'Mirrorless cameras'], ['lenses', 'Lenses'], ['action', 'Action cameras'], ['drones', 'Drones'],
      ['security', 'Security cameras'], ['accessories', 'Camera accessories'], ['other', 'Other']),
  },
  {
    slug: 'gaming', name: 'Gaming', group: 'Electronics',
    types: t(['consoles', 'Consoles'], ['games', 'Video games'], ['accessories', 'Controllers & accessories'], ['gaming-pcs', 'Gaming PCs'], ['vr', 'VR headsets'], ['other', 'Other']),
  },
  {
    slug: 'home-appliances', name: 'Home appliances', group: 'Home',
    types: t(['refrigerators', 'Refrigerators & freezers'], ['washing-machines', 'Washing machines & dryers'], ['air-conditioners', 'Air conditioners'],
      ['cookers', 'Cookers & ovens'], ['microwaves', 'Microwaves'], ['dishwashers', 'Dishwashers'], ['vacuums', 'Vacuum cleaners'],
      ['water-dispensers', 'Water dispensers'], ['kitchen-small', 'Small kitchen appliances'], ['fans-heaters', 'Fans & heaters'], ['other', 'Other']),
  },
  {
    slug: 'furniture', name: 'Furniture', group: 'Furniture & garden',
    types: t(['wardrobes', 'Wardrobes & armoires'], ['beds', 'Beds & bed sets'], ['sofas', 'Sofas & couches'], ['dining', 'Dining sets'], ['tables', 'Tables'],
      ['chairs', 'Chairs, benches & stools'], ['office', 'Office furniture'], ['cabinets', 'Cabinets & cupboards'], ['bookcases', 'Bookcases & shelves'],
      ['dressers', 'Dressers & vanities'], ['tv-units', 'TV units'], ['kids', "Children's furniture"], ['nightstands', 'Nightstands'], ['other', 'Other']),
  },
  {
    slug: 'home-accessories', name: 'Home accessories', group: 'Furniture & garden',
    types: t(['decor', 'Decor & art'], ['lighting', 'Lighting & fans'], ['rugs', 'Rugs & carpets'], ['curtains', 'Curtains & blinds'], ['mirrors', 'Mirrors'],
      ['kitchenware', 'Kitchen & dining'], ['bedding', 'Bedding & bath'], ['other', 'Other']),
  },
  {
    slug: 'garden-outdoor', name: 'Garden & outdoor', group: 'Furniture & garden',
    types: t(['outdoor-furniture', 'Outdoor furniture'], ['bbq', 'BBQ & grills'], ['plants', 'Plants & pots'], ['garden-tools', 'Garden tools'], ['pools', 'Pools & spas'], ['other', 'Other']),
  },
  {
    slug: 'tools-diy', name: 'Tools & home improvement', group: 'Furniture & garden',
    types: t(['power-tools', 'Power tools'], ['hand-tools', 'Hand tools'], ['ladders', 'Ladders'], ['building', 'Building materials'], ['safety', 'Safety equipment'], ['other', 'Other']),
  },
  {
    slug: 'fashion', name: 'Clothing & accessories', group: 'Fashion & beauty',
    types: t(['women', "Women's clothing"], ['men', "Men's clothing"], ['shoes', 'Shoes'], ['bags', 'Bags & wallets'], ['sunglasses', 'Sunglasses'],
      ['accessories', 'Accessories'], ['traditional', 'Abayas, kanduras & traditional wear'], ['other', 'Other']),
  },
  {
    slug: 'jewelry-watches', name: 'Jewelry & watches', group: 'Fashion & beauty',
    types: t(['watches', 'Watches'], ['gold', 'Gold'], ['diamonds', 'Diamonds'], ['silver', 'Silver'], ['fashion-jewelry', 'Fashion jewelry'], ['other', 'Other']),
  },
  {
    slug: 'health-beauty', name: 'Health & beauty', group: 'Fashion & beauty',
    types: t(['perfumes', 'Perfumes & oud'], ['makeup', 'Makeup & skincare'], ['hair', 'Hair care & styling'], ['personal-care', 'Personal care devices'], ['other', 'Other']),
  },
  {
    slug: 'sports-outdoors', name: 'Sports equipment', group: 'Hobbies & leisure',
    types: t(['fitness', 'Gym & fitness'], ['bicycles', 'Bicycles'], ['scooters', 'Scooters'], ['camping', 'Camping & hiking'], ['water-sports', 'Water sports'],
      ['team-sports', 'Football & team sports'], ['racket', 'Tennis & padel'], ['golf', 'Golf'], ['other', 'Other']),
  },
  {
    slug: 'musical-instruments', name: 'Musical instruments', group: 'Hobbies & leisure',
    types: t(['guitars', 'Guitars'], ['keyboards', 'Pianos & keyboards'], ['drums', 'Drums & percussion'], ['oriental', 'Oud & oriental'], ['dj', 'DJ & studio'], ['other', 'Other']),
  },
  {
    slug: 'books', name: 'Books & media', group: 'Hobbies & leisure',
    types: t(['books', 'Books'], ['textbooks', 'School & university books'], ['music-movies', 'Music & movies'], ['other', 'Other']),
  },
  {
    slug: 'collectibles', name: 'Collectibles & art', group: 'Hobbies & leisure',
    types: t(['art', 'Art & paintings'], ['coins', 'Coins & stamps'], ['antiques', 'Antiques'], ['memorabilia', 'Memorabilia'], ['other', 'Other']),
  },
  {
    slug: 'baby-kids', name: 'Baby & kids', group: 'Family',
    types: t(['strollers', 'Strollers & prams'], ['car-seats', 'Car seats'], ['baby-gear', 'Baby gear & feeding'], ['toys', 'Toys & games'], ['kids-clothes', "Kids' clothing"],
      ['school', 'School supplies'], ['other', 'Other']),
  },
  {
    slug: 'pet-supplies', name: 'Pet supplies', group: 'Family',
    types: t(['dogs', 'Dog supplies'], ['cats', 'Cat supplies'], ['fish', 'Aquariums & fish supplies'], ['birds', 'Bird supplies'], ['other', 'Other']),
  },
  {
    slug: 'business-industrial', name: 'Business & industrial', group: 'More',
    types: t(['restaurant', 'Restaurant & catering equipment'], ['office', 'Office equipment'], ['retail', 'Shop fittings'], ['industrial', 'Industrial machinery'], ['other', 'Other']),
  },
  { slug: 'other', name: 'Everything else', group: 'More', types: [] },
];

export const goodsSub = (slug: string | undefined | null) => GOODS_TAXONOMY.find((s) => s.slug === slug);
export const goodsTypes = (sub: string | undefined | null) => goodsSub(sub)?.types ?? [];
export const isGoodsType = (sub: string | undefined | null, type: unknown) => typeof type === 'string' && goodsTypes(sub).some((x) => x.slug === type);
export const goodsTypeName = (sub: string | undefined | null, type: unknown) => goodsTypes(sub).find((x) => x.slug === type)?.name;

// Motors: cars (by make), plus motorcycles, parts, heavy vehicles, boats and number plates by type.
export const MOTORS_TAXONOMY: GoodsSub[] = [
  { slug: 'used-cars', name: 'Used cars', group: 'Cars', types: [] },
  { slug: 'new-cars', name: 'New cars', group: 'Cars', types: [] },
  { slug: 'export-cars', name: 'Export cars', group: 'Cars', types: [] },
  { slug: 'rental-cars', name: 'Rental cars', group: 'Cars', types: [] },
  {
    slug: 'motorcycles', name: 'Motorcycles', group: 'More motors',
    types: t(['sport', 'Sport bikes'], ['cruiser', 'Cruisers & choppers'], ['touring', 'Touring bikes'], ['off-road', 'Off-road & dirt bikes'],
      ['scooters', 'Scooters'], ['quad', 'Quad bikes & ATVs'], ['buggies', 'Buggies'], ['gear', 'Helmets & riding gear'], ['other', 'Other']),
  },
  {
    slug: 'auto-parts', name: 'Auto accessories & parts', group: 'More motors',
    types: t(['car-parts', 'Car parts'], ['tyres-rims', 'Tyres & rims'], ['accessories', 'Car accessories'], ['car-electronics', 'Car electronics & audio'],
      ['bike-parts', 'Motorcycle parts'], ['truck-parts', 'Truck & heavy vehicle parts'], ['tools', 'Tools & garage equipment'], ['other', 'Other']),
  },
  {
    slug: 'heavy-vehicles', name: 'Heavy vehicles', group: 'More motors',
    types: t(['trucks', 'Trucks'], ['buses', 'Buses'], ['vans', 'Vans'], ['forklifts', 'Forklifts'], ['trailers', 'Trailers'],
      ['construction', 'Construction machinery'], ['cranes', 'Cranes'], ['other', 'Other']),
  },
  {
    slug: 'boats', name: 'Boats', group: 'More motors',
    types: t(['motor-boats', 'Motor boats'], ['yachts', 'Yachts'], ['jet-skis', 'Jet skis'], ['sailboats', 'Sailboats'], ['fishing', 'Fishing boats'],
      ['kayaks', 'Kayaks & canoes'], ['parts', 'Boat parts & accessories'], ['other', 'Other']),
  },
  {
    slug: 'number-plates', name: 'Number plates', group: 'More motors',
    types: t(['dubai', 'Dubai'], ['abu-dhabi', 'Abu Dhabi'], ['sharjah', 'Sharjah'], ['ajman', 'Ajman'], ['umm-al-quwain', 'Umm Al Quwain'],
      ['ras-al-khaimah', 'Ras Al Khaimah'], ['fujairah', 'Fujairah']),
  },
];

// Categories whose sub-categories have item types.
export const TAXONOMIES: Record<string, GoodsSub[]> = { goods: GOODS_TAXONOMY, motors: MOTORS_TAXONOMY };
export const subTypes = (category: string | undefined | null, sub: string | undefined | null) =>
  (TAXONOMIES[category ?? ''] ?? []).find((s) => s.slug === sub)?.types ?? [];
export const isItemType = (category: string | undefined | null, sub: string | undefined | null, type: unknown) =>
  typeof type === 'string' && subTypes(category, sub).some((x) => x.slug === type);
export const itemTypeName = (category: string | undefined | null, sub: string | undefined | null, type: unknown) =>
  subTypes(category, sub).find((x) => x.slug === type)?.name;
