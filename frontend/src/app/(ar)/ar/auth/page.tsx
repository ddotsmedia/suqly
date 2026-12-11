'use client';

import ArHeader from '@/components/ar/ArHeader';
import ArFooter from '@/components/ar/ArFooter';
import AuthForm from '@/components/AuthForm';

export default function ArabicAuthPage() {
  return (
    <>
      <ArHeader />
      <AuthForm lang="ar" />
      <ArFooter />
    </>
  );
}
