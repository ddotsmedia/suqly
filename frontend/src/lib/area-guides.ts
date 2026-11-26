// Short, general descriptions of UAE areas for the area guide pages. Live prices and ads
// come from the API; these texts only describe the character of each area.
export const AREA_INFO: Record<string, { summary: string; goodFor: string[]; nearby: string[] }> = {
  'dubai-marina': {
    summary: 'A waterfront district of high-rise towers around a man-made marina, with a long promenade, JBR Beach next door, and Metro and tram stations.',
    goodFor: ['Young professionals', 'Couples', 'Beach lovers'],
    nearby: ['JBR Beach', 'Marina Walk', 'Dubai Metro and Tram', 'Sheikh Zayed Road'],
  },
  'downtown-dubai': {
    summary: 'The city centre around Burj Khalifa and The Dubai Mall, with premium apartments, hotels, restaurants and the Dubai Fountain.',
    goodFor: ['City living', 'Professionals', 'Short walks to shops and dining'],
    nearby: ['Burj Khalifa', 'The Dubai Mall', 'Dubai Opera', 'Business Bay'],
  },
  'business-bay': {
    summary: 'A business and residential district along the Dubai Water Canal, next to Downtown, mixing office towers with apartments.',
    goodFor: ['Working nearby', 'Professionals', 'Canal-side living'],
    nearby: ['Dubai Water Canal', 'Downtown Dubai', 'Sheikh Zayed Road', 'Al Khail Road'],
  },
  'jumeirah-village-circle': {
    summary: 'A large community of mid-rise apartments, townhouses and villas, known for good value and parks, popular with families.',
    goodFor: ['Families', 'Good value rents', 'First-time buyers'],
    nearby: ['Al Khail Road', 'Hessa Street', 'Circle Mall', 'Dubai Hills'],
  },
  'dubai-hills-estate': {
    summary: 'A master-planned green community with villas, townhouses and apartments around an 18-hole golf course and Dubai Hills Mall.',
    goodFor: ['Families', 'Green spaces', 'Villas and townhouses'],
    nearby: ['Dubai Hills Mall', 'Dubai Hills Golf Club', 'Al Khail Road', 'Downtown Dubai'],
  },
  'al-barsha': {
    summary: 'An established residential area near Mall of the Emirates with apartments, villas, schools and Metro access.',
    goodFor: ['Families', 'Metro commuters', 'Schools nearby'],
    nearby: ['Mall of the Emirates', 'Dubai Metro', 'Sheikh Zayed Road', 'Barsha Heights'],
  },
  jumeirah: {
    summary: 'A coastal area of low-rise villas, public beaches and boutique shops, stretching along the Jumeirah Beach Road.',
    goodFor: ['Villa living', 'Beach access', 'Families'],
    nearby: ['Jumeirah Public Beach', 'La Mer', 'City Walk', 'Burj Al Arab'],
  },
  deira: {
    summary: 'One of the oldest parts of Dubai, on the creek, with busy markets, the gold and spice souks, affordable apartments and Metro links.',
    goodFor: ['Affordable rents', 'Traders', 'Metro commuters'],
    nearby: ['Dubai Creek', 'Gold Souk', 'Deira City Centre', 'Dubai International Airport'],
  },
  'al-quoz': {
    summary: 'A mainly industrial and commercial area with warehouses, workshops and showrooms, plus the Alserkal Avenue arts district.',
    goodFor: ['Warehouses and workshops', 'Businesses', 'Staff accommodation'],
    nearby: ['Alserkal Avenue', 'Sheikh Zayed Road', 'Al Khail Road', 'Al Barsha'],
  },
  'dubai-silicon-oasis': {
    summary: 'A technology park and residential community with apartments, villas and offices, known for reasonable rents.',
    goodFor: ['Good value rents', 'Tech workers', 'Families'],
    nearby: ['Dubai–Al Ain Road', 'Academic City', 'Mirdif', 'Dubailand'],
  },
  'al-reem-island': {
    summary: 'A high-rise residential island beside central Abu Dhabi, with waterfront apartments, Reem Central Park and quick bridges to the city and Al Maryah Island.',
    goodFor: ['Professionals', 'Apartment living', 'Short commute to the city'],
    nearby: ['Reem Mall', 'Al Maryah Island', 'Abu Dhabi city centre', 'Shams Boutik'],
  },
  'yas-island': {
    summary: 'A leisure island with theme parks, a Formula 1 circuit, golf, beaches and newer villa and apartment communities.',
    goodFor: ['Families', 'Leisure lovers', 'Newer homes'],
    nearby: ['Yas Mall', 'Ferrari World', 'Yas Marina Circuit', 'Yas Beach'],
  },
  'saadiyat-island': {
    summary: 'A cultural and beach district with museums, quiet beaches and premium villas and apartments.',
    goodFor: ['Premium living', 'Beach access', 'Families'],
    nearby: ['Louvre Abu Dhabi', 'Saadiyat Beach', 'Manarat Al Saadiyat', 'Abu Dhabi city centre'],
  },
  'al-raha-beach': {
    summary: 'A waterfront community of apartments and townhouses between the city and Yas Island, close to the airport.',
    goodFor: ['Waterfront living', 'Airport access', 'Professionals'],
    nearby: ['Yas Island', 'Abu Dhabi Airport', 'Al Bandar marina', 'Khalifa University'],
  },
  'khalifa-city': {
    summary: 'A suburban area of villas and low-rise apartments with schools and shops, near the airport and Yas Island.',
    goodFor: ['Families', 'Villa living', 'Schools nearby'],
    nearby: ['Abu Dhabi Airport', 'Yas Island', 'Masdar City', 'Al Raha Beach'],
  },
  'mohammed-bin-zayed-city': {
    summary: 'A large mainland residential area of villas and apartments with good value rents, schools and local malls.',
    goodFor: ['Families', 'Good value rents', 'Large villas'],
    nearby: ['Mazyad Mall', 'Musaffah', 'Sheikh Zayed Grand Mosque', 'Khalifa City'],
  },
  'al-majaz': {
    summary: 'A central Sharjah area of apartment towers around Khalid Lagoon and the Al Majaz Waterfront park.',
    goodFor: ['Families', 'Lagoon views', 'Central Sharjah'],
    nearby: ['Al Majaz Waterfront', 'Khalid Lagoon', 'Al Qasba', 'Al Ittihad Road'],
  },
  'al-nahda-sharjah': {
    summary: 'A busy area on the Dubai border, popular with people who work in Dubai and want lower rents.',
    goodFor: ['Dubai commuters', 'Good value rents', 'Shops nearby'],
    nearby: ['Sahara Centre', 'Al Nahda Park', 'Al Ittihad Road', 'Dubai Al Nahda'],
  },
  'al-taawun': {
    summary: 'A district of high-rise apartments near the Al Khan lagoon and Expo Centre Sharjah, with easy access to Dubai.',
    goodFor: ['Families', 'Apartment living', 'Dubai commuters'],
    nearby: ['Expo Centre Sharjah', 'Al Khan Lagoon', 'Al Taawun Mall', 'Al Ittihad Road'],
  },
  muwaileh: {
    summary: 'A growing residential area near University City with newer apartments, villas and affordable rents.',
    goodFor: ['Students and staff', 'Good value rents', 'Newer buildings'],
    nearby: ['University City', 'Sharjah Airport', 'Emirates Road', 'Aljada'],
  },
  aljada: {
    summary: 'A large new master-planned community with apartments and townhouses, parks and walkable streets.',
    goodFor: ['Families', 'New homes', 'Parks'],
    nearby: ['University City', 'Muwaileh', 'Sharjah Airport', 'Emirates Road'],
  },
  'al-khan': {
    summary: 'A coastal area on the Al Khan lagoon with apartments, a public beach and quick access to Dubai.',
    goodFor: ['Beach access', 'Dubai commuters', 'Apartment living'],
    nearby: ['Al Khan Beach', 'Sharjah Aquarium', 'Al Taawun', 'Al Ittihad Road'],
  },
};
