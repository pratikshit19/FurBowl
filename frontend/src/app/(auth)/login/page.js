'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import useAuthStore from '@/store/authStore';
import AuthFlow from '@/components/auth/AuthFlow';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/account';
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    useAuthStore.persist?.rehydrate?.();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectUrl);
    }
  }, [isAuthenticated, redirectUrl, router]);

  return (
    <AuthFlow
      eyebrow="Welcome to Praso"
      headingSize="page"
      showLegalFooter={false}
      onSuccess={() => router.push(redirectUrl)}
    />
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#003a6c]/50">Loading…</div>}>
      <LoginContent />
    </Suspense>
  );
}
