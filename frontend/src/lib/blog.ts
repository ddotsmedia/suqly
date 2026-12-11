// Blog articles. Content lives in code so it is reviewed like code, ships with the build and
// needs no CMS. Inline links use [text](/internal-path); only internal paths are turned into links.

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'tip'; text: string };

export interface Article {
  slug: string;
  title: string;
  question: string; // heading phrased as the question the article answers
  description: string;
  topic: 'Buying' | 'Selling' | 'Property' | 'Safety';
  published: string; // ISO date
  updated?: string;
  body: Block[];
}

export const ARTICLES: Article[] = [
  {
    slug: 'avoid-scams-buying-selling-online-uae',
    title: 'How to avoid scams when buying and selling online in the UAE',
    question: 'How do I avoid scams when buying and selling online in the UAE?',
    description: 'The common tricks used on classifieds sites, and the simple habits that keep your money and your details safe.',
    topic: 'Safety',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'Most people you meet on a classifieds site are genuine. The few who are not tend to use the same handful of tricks, and every one of them depends on you moving faster than you would like. Slow down, keep the conversation on Suqly, and you avoid almost all of them.' },
      { type: 'h2', text: 'The tricks to watch for' },
      { type: 'ul', items: [
        'Deposit before viewing. A "seller" asks for a deposit to hold an item, car or flat you have not seen. Once paid, they disappear. Never pay anything before you have seen the item and the seller in person.',
        'Fake payment proof. A "buyer" sends a screenshot or email showing a bank transfer that never arrived, then asks you to hand over the item. Check your own banking app; a screenshot proves nothing.',
        'Overpayment. A buyer "accidentally" sends too much and asks for the difference back. The original payment is later reversed and your refund is gone.',
        'Courier and shipping stories. The other person is abroad, or "can\'t meet", and offers a courier or a payment link. Fake delivery and payment pages are used to collect card details.',
        'Codes and verification messages. Nobody genuine needs a code sent to your phone. Sharing one-time passwords (OTPs) can hand over your accounts, including your Suqly or bank account.',
        'Prices that are too good. A late-model car or a flat in a prime area at a fraction of the usual price is bait. Compare it with the [price guide](/price-guide) before you get excited.',
      ] },
      { type: 'h2', text: 'Habits that keep you safe' },
      { type: 'ol', items: [
        'Keep chats on Suqly. Moving to another app early is a common first step in a scam, and our [messages](/messages) keep a record if something goes wrong.',
        'Meet in a busy public place in daylight: a mall, a café or a petrol station. For cars, meet where you can test-drive safely.',
        'Inspect before you pay. Switch electronics on, check serial numbers, and for cars and property see the documents (more on that in our [used car checklist](/blog/used-car-buying-checklist-uae) and [renting guide](/blog/renting-apartment-dubai-guide)).',
        'Pay or get paid in a way you can verify on the spot: cash you can count, or a transfer that shows in your own banking app before the item changes hands.',
        'Never share card details, PINs, passwords or OTPs, and never click payment links sent in a chat.',
        'Trust your instincts. Pressure, urgency and excuses are signs to walk away.',
      ] },
      { type: 'tip', text: 'Spotted something suspicious? Use "Report" on the listing or the chat. Our team reviews every report, and reporting helps protect the next person.' },
      { type: 'p', text: 'For more, see our [safety tips](/safety) and [community guidelines](/community-guidelines). If you have lost money, contact your bank straight away and report it to the police; the sooner a bank hears about a payment, the more it may be able to do.' },
    ],
  },
  {
    slug: 'used-car-buying-checklist-uae',
    title: 'Buying a used car in the UAE: a practical checklist',
    question: 'What should I check before buying a used car in the UAE?',
    description: 'What to check, what to ask and which documents to see before you pay for a second-hand car in the Emirates.',
    topic: 'Buying',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'A used car can be excellent value in the UAE, where many cars change hands after only a few years. The checks below take an afternoon and can save you from an expensive mistake.' },
      { type: 'h2', text: '1. Set a budget and know the going rate' },
      { type: 'p', text: 'Decide what you can spend in total, including insurance, registration transfer and a few months of running costs. Then look up the make and model in our [car price guide](/price-guide/motors) to see what sellers are asking. A price far below the typical range needs a good explanation.' },
      { type: 'h2', text: '2. Ask the right questions before you go' },
      { type: 'ul', items: [
        'Is it a GCC-spec car? Cars built for the region usually have cooling and air conditioning suited to the climate, and are easier to service and resell than imports.',
        'Has it had any accidents or major repairs? Ask directly, and ask for the paperwork.',
        'Is there a full service history, ideally from the dealer?',
        'Is the car still on finance? If so, the bank must release its hold before ownership can be transferred.',
        'Are there unpaid traffic fines? Fines are usually tied to the car and must be settled before transfer.',
      ] },
      { type: 'h2', text: '3. Check the documents' },
      { type: 'ul', items: [
        'The registration card (mulkiya): the name should match the seller\'s Emirates ID, and the chassis (VIN) number should match the car.',
        'Service records and any warranty or service contract that comes with the car.',
        'If the car was financed, a clearance letter from the bank.',
      ] },
      { type: 'h2', text: '4. Inspect and test-drive' },
      { type: 'ul', items: [
        'Look along the panels in daylight for uneven gaps or paint that does not match, which can point to accident repairs.',
        'Check tyres for uneven wear and for the manufacture date printed on the sidewall; old tyres are a safety risk in UAE heat.',
        'Start the engine from cold. Listen for knocks and watch for smoke.',
        'Drive at city and motorway speeds. The gearbox should shift smoothly and the car should brake in a straight line.',
        'Run the air conditioning on full for at least ten minutes.',
      ] },
      { type: 'tip', text: 'Book an independent pre-purchase inspection. Many garages and testing centres offer one for a modest fee, and it is the single best protection against hidden problems.' },
      { type: 'h2', text: '5. Pay and transfer safely' },
      { type: 'p', text: 'Buyer and seller normally complete the transfer together at an approved registration or testing centre in the emirate where the car is registered. You will need insurance in your name before the car can be registered to you, and depending on its age the car may need to pass a technical inspection. Requirements and fees change, so check the current rules with the relevant traffic authority (for example the RTA in Dubai) before the day.' },
      { type: 'p', text: 'Hand over money only once the transfer is complete or as part of it: a manager\'s cheque or a bank transfer you can confirm on the spot are both safer than a large amount of cash. Never pay a deposit to hold a car you have not seen.' },
      { type: 'p', text: 'Ready to look? Browse [cars for sale](/motors), and read [how to avoid scams](/blog/avoid-scams-buying-selling-online-uae) before you meet anyone.' },
    ],
  },
  {
    slug: 'sell-your-car-fast-uae',
    title: 'How to sell your car quickly, and for a fair price',
    question: 'How do I sell my car quickly and for a fair price?',
    description: 'Pricing, preparing, photographing and handing over your car, step by step.',
    topic: 'Selling',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'Selling privately usually gets you more than a trade-in, at the cost of a little effort. Here is how to keep that effort small and the sale smooth.' },
      { type: 'h2', text: 'Price it right from day one' },
      { type: 'p', text: 'Look up your make, model and year in the [car price guide](/price-guide/motors). Pricing near the typical asking price gets the most messages; pricing well above it means waiting, and cutting the price later often makes buyers wonder what is wrong. Leave a small margin if you are happy to negotiate.' },
      { type: 'h2', text: 'Prepare the car and the paperwork' },
      { type: 'ul', items: [
        'Clean it inside and out. A clean car photographs better and looks cared for.',
        'Fix small things that are cheap to fix: bulbs, wiper blades, a low tyre.',
        'Gather the registration card, service history and spare key.',
        'Check for unpaid fines and settle them; they must be cleared before transfer.',
        'If the car is on finance, ask your bank how to settle the loan and get a clearance letter.',
      ] },
      { type: 'h2', text: 'Write an ad that answers questions' },
      { type: 'p', text: 'Fill in the make, model, year, mileage, transmission and fuel fields on Suqly; buyers filter by them, so a complete ad shows up in more searches. In the description, mention GCC spec, service history, accident history (honestly), and why you are selling. Our guide to [writing a listing that sells](/blog/write-a-listing-that-sells) has more tips.' },
      { type: 'h2', text: 'Take great photos' },
      { type: 'p', text: 'Shoot in soft daylight, in an uncluttered spot, from all four corners plus the interior, dashboard (with the mileage showing) and engine bay. See [photos that sell](/blog/photos-that-sell) for a full shot list.' },
      { type: 'h2', text: 'Meet, test-drive and transfer' },
      { type: 'ul', items: [
        'Meet in daylight somewhere public. Check the buyer\'s driving licence before a test drive, and go with them.',
        'Agree the price and how it will be paid before you go to the registration centre.',
        'Complete the transfer together. Hand over the keys only once payment has cleared in your own account, or against a manager\'s cheque you have checked with the issuing bank.',
        'Cancel or transfer your insurance once the car is no longer yours.',
      ] },
      { type: 'tip', text: 'Never accept "proof of payment" screenshots or overpayments, and never share codes sent to your phone. Read [how to avoid scams](/blog/avoid-scams-buying-selling-online-uae).' },
      { type: 'p', text: 'Ready? [Post your car for free](/sell/new).' },
    ],
  },
  {
    slug: 'renting-apartment-dubai-guide',
    title: 'Renting a flat in Dubai: what to know before you sign',
    question: 'What should I know before renting a flat in Dubai?',
    description: 'Budgeting, viewing, the tenancy contract, Ejari and moving in: a plain-English guide for tenants.',
    topic: 'Property',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'Renting in Dubai follows a well-defined process, and knowing it in advance makes it much easier to spot a good deal and avoid a bad one. This guide covers the usual steps. Rules can change, so check anything important with the Dubai Land Department (DLD) or a registered agent.' },
      { type: 'h2', text: 'Budget for more than the rent' },
      { type: 'p', text: 'Rents are quoted per year. Check typical rents by area and number of bedrooms in our [rent price guide](/price-guide/property?purpose=rent&emirate=dubai). On top of the rent, budget for:' },
      { type: 'ul', items: [
        'A refundable security deposit, commonly around 5% of the annual rent for unfurnished homes and more for furnished ones.',
        'An agency fee if you rent through an agent, commonly around 5% of the annual rent.',
        'Ejari registration, and connection deposits for electricity and water (DEWA) and, where relevant, district cooling and gas.',
        'Moving costs and any furniture you need.',
      ] },
      { type: 'p', text: 'Landlords often accept rent in several post-dated cheques; one or two cheques can sometimes get you a lower rent, while more cheques spread the cost.' },
      { type: 'h2', text: 'View properly' },
      { type: 'ul', items: [
        'Visit at the time of day you would usually be home, to judge noise, traffic and sun.',
        'Run every tap, the air conditioning and the water heater. Look for damp around windows and in bathrooms.',
        'Ask what is included: chiller fees, parking spaces, maintenance and building facilities.',
        'Ask whether the person showing the flat is the owner or a registered agent, and see their ID or broker card.',
      ] },
      { type: 'tip', text: 'Never pay a deposit or rent before you have seen the property and checked who owns it. Paying a "holding fee" for a flat seen only in photos is one of the most common rental scams.' },
      { type: 'h2', text: 'The contract and Ejari' },
      { type: 'p', text: 'Your tenancy contract should name the landlord and tenant, the rent, payment schedule, deposit, the contract period and who is responsible for maintenance. Read it fully and ask about anything unclear before you sign. The tenancy then needs to be registered with Ejari, the DLD\'s system for registering leases; registration is needed to connect utilities and for many visa and residency services, and it helps protect both sides if there is a dispute.' },
      { type: 'h2', text: 'Renewals and rent increases' },
      { type: 'p', text: 'Rent increases on renewal in Dubai are regulated with reference to the DLD rental index, and notice periods apply to changes in terms. Check the current rules and the index for your building before agreeing to an increase.' },
      { type: 'h2', text: 'Moving in and out' },
      { type: 'p', text: 'Take dated photos of every room when you get the keys, and again when you leave. They are the best evidence if there is a disagreement about the deposit.' },
      { type: 'p', text: 'Start your search with [property for rent](/property/rent).' },
    ],
  },
  {
    slug: 'photos-that-sell',
    title: 'Photos that sell: a phone-only guide',
    question: 'How do I take listing photos that sell, using only a phone?',
    description: 'Simple ways to take clear, honest photos that get more clicks and fewer wasted messages.',
    topic: 'Selling',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'The first photo decides whether someone opens your ad at all. You do not need a camera or any editing skills, just a phone, some light and a few minutes.' },
      { type: 'h2', text: 'Light is everything' },
      { type: 'ul', items: [
        'Use daylight. Near a window indoors, or outside in the shade or in the early morning or late afternoon.',
        'Avoid harsh midday sun, which creates hard shadows and glare, and avoid the flash.',
        'Wipe your phone\'s lens. A smudge makes everything look soft.',
      ] },
      { type: 'h2', text: 'Keep the background simple' },
      { type: 'p', text: 'Clear the clutter. A plain wall, a clean table or an empty parking space lets the item stand out, and it looks more trustworthy.' },
      { type: 'h2', text: 'The shot list' },
      { type: 'ul', items: [
        'Everything: one clear front-on photo as your cover.',
        'Electronics: the item switched on, the back, any ports, the box and accessories, and the serial number (cover part of it if you prefer).',
        'Furniture: from the front and at an angle, close-ups of fabric and joints, and a photo with a tape measure for scale.',
        'Cars: all four corners, the front seats, rear seats, dashboard with the mileage showing, the boot, the engine bay and each wheel.',
        'Property: each room from the doorway, kitchen, bathrooms, the view, and building facilities.',
      ] },
      { type: 'tip', text: 'Photograph any scratches or faults. Buyers trust honest ads, and showing flaws up front means fewer people back out when they see the item in person.' },
      { type: 'h2', text: 'Before you upload' },
      { type: 'ul', items: [
        'Shoot horizontally for cars and rooms; it fits the listing gallery better.',
        'Do not use filters that change colours, and do not use photos from the internet.',
        'Check nothing private is visible: number plates (if you prefer), documents, family photos or a screen with your details.',
      ] },
      { type: 'h2', text: 'Common mistakes' },
      { type: 'ul', items: [
        'Only one photo. Ads with several clear photos look more genuine and answer questions before they are asked.',
        'A cover photo taken from too far away. Fill most of the frame with the item.',
        'Dark, yellow-tinted photos taken under indoor lights at night. Wait for daylight.',
        'Reflections of you, or of a messy room, in screens, mirrors and car paint. Change the angle slightly until they disappear.',
      ] },
      { type: 'p', text: 'Suqly compresses your photos automatically, so upload them at full quality. Then pair them with a [listing that sells](/blog/write-a-listing-that-sells).' },
    ],
  },
  {
    slug: 'write-a-listing-that-sells',
    title: 'How to write a listing that sells',
    question: 'How do I write a listing that sells?',
    description: 'Titles, descriptions and prices that bring serious buyers and fewer time-wasters.',
    topic: 'Selling',
    published: '2026-11-16',
    body: [
      { type: 'p', text: 'A good listing does two jobs: it gets found, and it answers the questions buyers would otherwise message you about. Here is a simple formula.' },
      { type: 'h2', text: 'A title that matches how people search' },
      { type: 'p', text: 'Start with what it is, then the details buyers filter on: brand, model, size or capacity, and condition.' },
      { type: 'ul', items: [
        'Good: "iPhone 15 Pro 256GB, Natural Titanium, battery 92%"',
        'Good: "2BR Dubai Marina, sea view, furnished, chiller free"',
        'Not so good: "Urgent sale!!! Must go"',
      ] },
      { type: 'h2', text: 'A description that answers questions' },
      { type: 'ol', items: [
        'What it is and its condition, honestly. Mention faults.',
        'Age, and how and how much it has been used.',
        'What is included: box, charger, accessories, warranty, receipts.',
        'Why you are selling (optional, but it reassures buyers).',
        'Where you are and when you can meet.',
      ] },
      { type: 'p', text: 'For cars and property, fill in the details fields (make, year and mileage; bedrooms, size and furnishing). Buyers filter on them, so a complete ad shows up in more searches.' },
      { type: 'h2', text: 'A price that gets messages' },
      { type: 'p', text: 'Check what similar items are listed for. For cars and property, our [price guide](/price-guide) shows the typical asking price and range. Price a little above what you would accept if you are open to offers; buyers can [make offers](/offers) in chat, and you can accept, counter or decline.' },
      { type: 'tip', text: 'Keep contact in Suqly chat at first. Putting your phone number in the description invites spam and scam calls.' },
      { type: 'h2', text: 'After you post' },
      { type: 'ul', items: [
        'Reply quickly. Fast replies get more sales, and your response rate is shown on your profile.',
        'If there is little interest after a week, improve the cover photo or adjust the price.',
        'Mark the item as sold when it goes, so buyers are not left waiting.',
      ] },
      { type: 'h2', text: 'Things to leave out' },
      { type: 'ul', items: [
        'All capitals and rows of exclamation marks. They read as shouting and look like spam.',
        'Long lists of unrelated keywords. They make ads harder to read and can get them flagged.',
        'Vague claims such as "like new" with no detail. Say what that means: no scratches, battery health, months used.',
        'Anything not allowed on Suqly. Check the [prohibited items](/prohibited-items) list before you post.',
      ] },
      { type: 'p', text: 'Ready? [Post a free ad](/sell/new).' },
    ],
  },
];

// Direct answer for the quick-answer block: the opening text, cut at sentence ends to 15-80 words.
export function directAnswer(a: Article): string {
  const body = a.body
    .filter((b): b is { type: 'p'; text: string } => b.type === 'p')
    .map((b) => b.text.trim())
    .join(' ');
  const source = body.split(/\s+/).filter(Boolean).length >= 15 ? body : a.description;
  let out = '';
  for (const sen of source.split(/(?<=[.!?])\s+/)) {
    const next = [out, sen].filter(Boolean).join(' ');
    if (next.split(/\s+/).length > 80) break;
    out = next;
  }
  return out.split(/\s+/).length >= 15 ? out : source.split(/\s+/).slice(0, 80).join(' ');
}

export function findArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function sortedArticles(): Article[] {
  return [...ARTICLES].sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
}

// Rough reading time at 200 words a minute.
export function readingMinutes(a: Article): number {
  const words = a.body
    .flatMap((b) => ('items' in b ? b.items : [b.text]))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export type InlinePart = { text: string; href?: string };

// Splits "[text](/path)" into parts. Only paths starting with a single "/" become links.
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index! > last) parts.push({ text: text.slice(last, m.index) });
    const internal = m[2].startsWith('/') && !m[2].startsWith('//');
    parts.push(internal ? { text: m[1], href: m[2] } : { text: m[0] });
    last = m.index! + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

export function articleLinks(a: Article): string[] {
  return a.body.flatMap((b) => ('items' in b ? b.items : [b.text])).flatMap((t) => parseInline(t).filter((p) => p.href).map((p) => p.href!));
}

export function relatedArticles(a: Article, n = 3): Article[] {
  const others = sortedArticles().filter((x) => x.slug !== a.slug);
  return [...others.filter((x) => x.topic === a.topic), ...others.filter((x) => x.topic !== a.topic)].slice(0, n);
}
