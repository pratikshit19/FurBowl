import CheckoutClient from '@/components/checkout/CheckoutClient';

export const metadata = {
  title: 'Checkout | Praso Secure Payment',
  description:
    'Complete your Praso fresh dog food order with nationwide delivery and secure payment via UPI, Cards, or NetBanking.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
