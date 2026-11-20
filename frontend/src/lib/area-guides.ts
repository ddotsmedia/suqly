// Short, general descriptions of Dubai areas for the area guide pages. Live prices and ads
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
};
