'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShoppingBag, Truck, MapPin, Package } from 'lucide-react';
import { apiFetch } from '@/lib/api';

const CONFETTI_DOTS = [
  { left: '8%', delay: '0ms', color: '#0180a1', size: 8 },
  { left: '16%', delay: '120ms', color: '#fde047', size: 10 },
  { left: '24%', delay: '60ms', color: '#15aec0', size: 7 },
  { left: '34%', delay: '180ms', color: '#10b981', size: 9 },
  { left: '46%', delay: '90ms', color: '#003a6c', size: 8 },
  { left: '56%', delay: '40ms', color: '#fde047', size: 10 },
  { left: '66%', delay: '160ms', color: '#0180a1', size: 8 },
  { left: '76%', delay: '110ms', color: '#15aec0', size: 9 },
  { left: '86%', delay: '70ms', color: '#10b981', size: 7 },
  { left: '92%', delay: '140ms', color: '#fde047', size: 9 },
];

export default function OrderConfirmationClient({ orderNumber }) {
  const [order, setOrder] = useState(null);

  useEffect(() => {
    let active = true;
    apiFetch(`/orders/${encodeURIComponent(orderNumber)}`)
      .then((res) => {
        if (active && res?.order) setOrder(res.order);
      })
      .catch(() => {
        // Gracefully keep basic confirmation if viewed without session
      });
    return () => {
      active = false;
    };
  }, [orderNumber]);

  const addr = order?.shippingAddressSnapshot;

  return (
    <div className="relative overflow-hidden section-padding bg-white min-h-[75vh] py-12 sm:py-16">
      <style jsx>{`
        @keyframes prasoPopIn {
          0% { transform: scale(0.4); opacity: 0; }
          70% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes prasoCheckDraw {
          from { stroke-dashoffset: 48; }
          to { stroke-dashoffset: 0; }
        }
        @keyframes prasoConfetti {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
          15% { opacity: 1; }
          100% { transform: translateY(220px) rotate(320deg); opacity: 0; }
        }
        .animate-praso-pop {
          animation: prasoPopIn 550ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-praso-check {
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: prasoCheckDraw 520ms 240ms ease-out forwards;
        }
        .animate-praso-confetti {
          animation: prasoConfetti 1800ms ease-out forwards;
        }
      `}</style>

      {/* Subtle Celebration Confetti Burst */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 overflow-hidden" aria-hidden="true">
        {CONFETTI_DOTS.map((dot, idx) => (
          <span
            key={idx}
            className="animate-praso-confetti absolute top-2 rounded-full opacity-0"
            style={{
              left: dot.left,
              width: dot.size,
              height: dot.size,
              backgroundColor: dot.color,
              animationDelay: dot.delay,
            }}
          />
        ))}
      </div>

      <div className="container-main max-w-2xl mx-auto text-center relative z-10">
        {/* Animated Success Checkmark */}
        <div className="animate-praso-pop w-22 h-22 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-emerald-200 shadow-md ring-8 ring-emerald-50/70">
          <svg className="w-11 h-11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path className="animate-praso-check" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-[#003a6c] bg-[#fef9c3] px-3.5 py-1 rounded-full border border-[#fde047] inline-block mb-3">
          Order Placed Successfully
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#003a6c] mb-3 tracking-tight">
          Thank you for trusting Praso!
        </h1>
        <p className="text-[#003a6c]/70 text-sm sm:text-base mb-2">
          Your order has been sent to our kitchen. We are preparing the freshest bowl for your furry companion.
        </p>
        <p className="text-[#003a6c]/70 text-xs sm:text-sm mb-8">
          Order reference: <span className="font-extrabold text-[#0180a1]">#{orderNumber}</span>
        </p>

        {/* Live Order Summary when available */}
        {order && (
          <div className="bg-white rounded-2xl border border-[#0180a1]/15 p-5 sm:p-6 mb-6 text-left shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#003a6c]/10">
              <div className="flex items-center gap-2 text-sm font-bold text-[#003a6c]">
                <Package className="w-4 h-4 text-[#0180a1]" />
                <span>Order Summary</span>
              </div>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {order.paymentMethod === 'RAZORPAY' ? 'Paid Online' : 'Cash on Delivery'}
              </span>
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-[#003a6c]">
                  <span>
                    <strong className="font-semibold">{item.productNameSnapshot}</strong>{' '}
                    <span className="text-[#003a6c]/60">({item.variantNameSnapshot} × {item.quantity})</span>
                  </span>
                  <span className="font-bold">₹{Number(item.total || 0).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#003a6c]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm">
              {addr?.addressLine1 && (
                <div className="flex items-start gap-1.5 text-[#003a6c]/70">
                  <MapPin className="w-3.5 h-3.5 text-[#0180a1] shrink-0 mt-0.5" />
                  <span>
                    {addr.fullName}, {addr.addressLine1}, {addr.city} – {addr.pincode}
                  </span>
                </div>
              )}
              <div className="font-extrabold text-base text-[#003a6c] sm:text-right shrink-0">
                Total: ₹{Number(order.total || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        )}

        {/* Steps Box */}
        <div className="bg-white rounded-2xl border border-[#0180a1]/15 p-6 sm:p-7 mb-8 text-left shadow-xs">
          <h2 className="font-bold text-[#003a6c] mb-4 text-sm sm:text-base flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#0180a1]" />
            <span>What happens next?</span>
          </h2>
          <ol className="space-y-3.5">
            {[
              { step: '1', title: 'Confirmation Email Sent', text: 'Your order receipt has been dispatched to your email.' },
              { step: '2', title: 'Cooked Fresh to Order', text: 'Our certified kitchen gently steam-cooks your recipes using human-grade meats & vegetables.' },
              { step: '3', title: 'Cold-Chain Packing', text: 'Meals are chilled and packed in insulated thermal boxes.' },
              { step: '4', title: 'Doorstep Delivery', text: 'Live courier tracking updates as soon as your box dispatches.' },
            ].map((item) => (
              <li key={item.step} className="flex items-start gap-3 text-xs sm:text-sm text-[#003a6c]/80">
                <span className="w-5 h-5 rounded-full bg-[#fef9c3] border border-[#fde047] text-[#003a6c] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                  {item.step}
                </span>
                <div>
                  <strong className="text-[#003a6c] block">{item.title}</strong>
                  <span className="text-[#003a6c]/65">{item.text}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/track-order?order=${encodeURIComponent(orderNumber)}`}
            className="inline-flex items-center justify-center gap-2 bg-[#0180a1] hover:bg-[#15aec0] active:scale-95 text-white px-7 py-3.5 rounded-xl font-bold text-sm shadow-md shadow-[#0180a1]/20 transition-all cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            <span>Track This Order</span>
          </Link>
          <Link
            href="/account"
            className="inline-flex items-center justify-center gap-2 bg-[#003a6c] hover:bg-[#0180a1] active:scale-95 text-white px-7 py-3.5 rounded-xl font-bold text-sm transition-all cursor-pointer"
          >
            <span>View My Orders</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 border border-[#003a6c]/15 bg-white text-[#003a6c] px-7 py-3.5 rounded-xl font-bold text-sm hover:bg-[#003a6c]/5 active:scale-95 transition-all cursor-pointer shadow-xs"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
