import Header from '@/components/Header';
import { bilingualAlternates } from '@/i18n/meta';
import Hero from '@/components/Hero';
import HomeFreshListings from '@/components/HomeFreshListings';
import HomeHowItWorks from '@/components/HomeHowItWorks';
import HomeSellCta from '@/components/HomeSellCta';
import FeaturedListings from '@/components/FeaturedListings';
import CategoriesGrid from '@/components/CategoriesGrid';
import EmiratesGrid from '@/components/EmiratesGrid';
import HomeTools from '@/components/HomeTools';
import HomeBrowseByType from '@/components/HomeBrowseByType';
import HomeRecentlyViewed from '@/components/HomeRecentlyViewed';
import Footer from '@/components/Footer';
import HomeBanner from '@/components/HomeBanner';
import { fetchHomepageSettings, type SectionKey } from '@/lib/homepage';
import type { Metadata } from 'next';
import { keywordsFor } from '@/lib/seo';

export const metadata: Metadata = {
  title: { absolute: 'UAE Classifieds: Buy & Sell Cars, Property & More | Suqly' },
  description:
    'Free classifieds in Dubai, Abu Dhabi, Sharjah and across the UAE. Buy and sell used cars, rent apartments, find second-hand furniture and phones, jobs and services on Suqly.',
  keywords: keywordsFor(
    'buy and sell Dubai',
    'free classifieds UAE',
    'post free ads UAE',
    'used cars for sale UAE',
    'apartments for rent Dubai',
    'second hand items Dubai',
    'used furniture UAE',
    'used mobile phones Dubai',
    'jobs in UAE',
    'services UAE',
    'businesses for sale UAE',
  ),
  alternates: bilingualAlternates('/', 'en'),
};

export default async function Home() {
  const settings = await fetchHomepageSettings();
  const on = (k: SectionKey) => settings?.sections?.[k] !== false;
  return (
    <main className="min-h-screen bg-white">
      <Header />
      <HomeBanner banner={settings?.banner} />
      <Hero content={settings?.hero} />
      {on('categories') && <CategoriesGrid />}
      {on('fresh') && <HomeFreshListings />}
      {on('featured') && <FeaturedListings />}
      {on('howItWorks') && <HomeHowItWorks />}
      {on('emirates') && <EmiratesGrid />}
      {on('browseByType') && <HomeBrowseByType />}
      {on('recentlyViewed') && <HomeRecentlyViewed />}
      {on('tools') && <HomeTools />}
      {on('sellCta') && <HomeSellCta />}
      <Footer />
    </main>
  );
}
