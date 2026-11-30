// Category-specific wording for the post-an-ad form, so a job or service ad
// isn't given tips meant for selling a phone.
export interface SellCopy {
  titlePlaceholder: string;
  titleHint: string;
  descPlaceholder: string;
  previewTitle: string;
  tipsTitle: string;
  tips: string[];
}

const GOODS: SellCopy = {
  titlePlaceholder: 'e.g. iPhone 14 Pro 256GB, Deep Purple',
  titleHint: 'Brand, model and key detail work best.',
  descPlaceholder: "Age, condition, what's included, reason for selling…",
  previewTitle: 'Your listing title',
  tipsTitle: 'Tips for a quick sale',
  tips: ['Use daylight photos from several angles.', 'Price close to similar ads.', 'Mention defects up front; it builds trust.'],
};

const COPY: Record<string, SellCopy> = {
  jobs: {
    titlePlaceholder: 'e.g. Accountant with VAT experience',
    titleHint: 'The job title and level work best, e.g. Senior sales executive.',
    descPlaceholder: 'Duties, requirements, working hours, benefits and how to apply…',
    previewTitle: 'Your job title',
    tipsTitle: 'Tips to get good applicants',
    tips: [
      'Give a salary range if the pay depends on experience.',
      'List the main duties and the must-have requirements.',
      'Say if a visa is provided and where the job is.',
      'Never ask candidates to pay for a job, visa or training.',
    ],
  },
  services: {
    titlePlaceholder: 'e.g. AC servicing and repair, all Dubai',
    titleHint: 'Say the service and the areas you cover.',
    descPlaceholder: "What you do, areas covered, timings, what's included in the price…",
    previewTitle: 'Your service',
    tipsTitle: 'Tips to win more customers',
    tips: ['Add photos of your past work.', 'Show a starting price or say "on quote".', 'Mention your licence, experience and response time.'],
  },
  property: {
    titlePlaceholder: 'e.g. 2BR apartment with balcony, Dubai Marina',
    titleHint: 'Bedrooms, property type and area work best.',
    descPlaceholder: 'Size, floor, view, amenities, parking, availability, cheques…',
    previewTitle: 'Your property title',
    tipsTitle: 'Tips to rent or sell faster',
    tips: ['Use bright photos of every room.', 'Price close to similar homes in the area.', 'Mention parking, amenities and availability.'],
  },
  motors: {
    titlePlaceholder: 'e.g. Toyota Land Cruiser 2019, GCC specs',
    titleHint: 'Make, model, year and specs work best.',
    descPlaceholder: 'Mileage, service history, accidents, specs, warranty…',
    previewTitle: 'Your vehicle title',
    tipsTitle: 'Tips for a quick sale',
    tips: ['Photograph all four corners, the interior and the dashboard.', 'Price close to similar vehicles.', 'Share the service history and any accidents up front.'],
  },
};

export const sellCopy = (category: string): SellCopy => COPY[category] ?? GOODS;
