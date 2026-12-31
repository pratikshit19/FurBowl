import OrderConfirmationClient from '@/components/order/OrderConfirmationClient';

export const metadata = {
  title: 'Order Confirmed — Thank You! | Praso',
  description: 'Thank you for your order. We are preparing the freshest bowl for your pet.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function OrderConfirmationPage({ params }) {
  const { orderNumber } = await params;
  return <OrderConfirmationClient orderNumber={orderNumber} />;
}
