'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AuthForm from '@/components/AuthForm';

export default function AuthPage() {
  return (
    <>
      <Header />
      <AuthForm lang="en" />
      <Footer />
    </>
  );
}
