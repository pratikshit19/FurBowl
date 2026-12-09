import ContactClient from '@/components/contact/ContactClient';

export const metadata = {
  title: 'Contact Us | Praso Customer Support',
  description:
    'Get in touch with Praso. Reach out for custom dog diets, batch ingredients, order tracking, and feeding consultations. Phone: +91 8076400762, Email: support.praso@gmail.com.',
  openGraph: {
    title: 'Contact Praso | Fresh Dog Food India',
    description: 'Reach our certified pet care team for feeding advice, order tracking, and custom nutrition.',
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
