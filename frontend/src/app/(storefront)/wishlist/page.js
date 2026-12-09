import WishlistClient from '@/components/wishlist/WishlistClient';

export const metadata = {
  title: 'Your Saved Recipes | Praso Wishlist',
  description:
    'View and order your dog’s favorite fresh meals saved to your Praso wishlist.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function WishlistPage() {
  return <WishlistClient />;
}
