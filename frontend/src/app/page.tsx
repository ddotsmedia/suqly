import Header from '@/components/Header';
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
  alternates: { canonical: '/' },
};

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <Header />
      <Hero />
      <CategoriesGrid />
      <HomeFreshListings />
      <FeaturedListings />
      <HomeHowItWorks />
      <EmiratesGrid />
      <HomeBrowseByType />
      <HomeRecentlyViewed />
      <HomeTools />
      <HomeSellCta />
      <Footer />
    </main>
  );
}
