import { Router } from 'express';
import prisma from '../config/database.js';
import { authenticate } from '../middleware/auth.js';
import { createOrderFromItems, computeAndSyncUserOrderStats } from '../services/orders.js';
import { sendOrderConfirmationEmail } from '../utils/email.js';

const router = Router();

function buildTrackingTimeline(order) {
  const createdAt = order.createdAt ? new Date(order.createdAt) : new Date();
  const updatedAt = order.updatedAt ? new Date(order.updatedAt) : createdAt;
  const status = (order.fulfillmentStatus || 'PENDING').toUpperCase();
  const fmt = (d) => d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  if (status === 'CANCELLED' || status === 'RETURNED') {
    const label = status === 'CANCELLED' ? 'Order Cancelled' : 'Order Returned';
    return {
      carrier: order.trackingNumber ? 'Cold-Chain Courier' : null,
      trackingNumber: order.trackingNumber || null,
      trackingUrl: order.trackingUrl || null,
      currentStep: 1,
      statusText: label,
      isCancelled: status === 'CANCELLED',
      isReturned: status === 'RETURNED',
      timeline: [
        {
          step: 1,
          title: 'Order Placed',
          description: 'Your order was received by Praso.',
          timestamp: fmt(createdAt),
          completed: true,
          current: false,
        },
        {
          step: 2,
          title: label,
          description:
            status === 'CANCELLED'
              ? 'This order was cancelled and any reserved items were released.'
              : 'This shipment was marked as returned.',
          timestamp: fmt(updatedAt),
          completed: true,
          current: true,
        },
      ],
    };
  }

  let currentStep = 1;
  let statusText = 'Order Received';
  if (status === 'DELIVERED') {
    currentStep = 5;
    statusText = 'Delivered Fresh';
  } else if (status === 'OUT_FOR_DELIVERY') {
    currentStep = 4;
    statusText = 'Out for Delivery';
  } else if (status === 'SHIPPED') {
    currentStep = 3;
    statusText = 'Dispatched / In Transit';
  } else if (status === 'PROCESSING') {
    currentStep = 2;
    statusText = 'Preparing Fresh in Kitchen';
  }

  const timeline = [
    {
      step: 1,
      title: 'Order Confirmed',
      description: 'Your fresh meal order was received and confirmed.',
      timestamp: fmt(createdAt),
      completed: currentStep >= 1,
      current: currentStep === 1,
    },
    {
      step: 2,
      title: 'Chef-Cooked in Certified Kitchen',
      description: 'Human-grade whole proteins & fresh veggies gently steam-cooked.',
      timestamp: currentStep === 2 ? fmt(updatedAt) : currentStep > 2 ? 'Completed' : 'Next stage',
      completed: currentStep >= 2,
      current: currentStep === 2,
    },
    {
      step: 3,
      title: 'Cold-Chain Packed & Dispatched',
      description: 'Sealed pouches packed with thermal insulation and handed to courier.',
      timestamp: currentStep === 3 ? fmt(updatedAt) : currentStep > 3 ? 'Completed' : 'Upcoming',
      completed: currentStep >= 3,
      current: currentStep === 3,
    },
    {
      step: 4,
      title: 'Out for Delivery',
      description: 'With local delivery partner heading to your address.',
      timestamp: currentStep === 4 ? fmt(updatedAt) : currentStep > 4 ? 'Completed' : 'Upcoming',
      completed: currentStep >= 4,
      current: currentStep === 4,
    },
    {
      step: 5,
      title: 'Delivered Fresh to Your Doorstep',
      description: 'Fresh bowl meals delivered ready to serve or refrigerate.',
      timestamp: currentStep === 5 ? fmt(updatedAt) : 'Estimated 24–48 hrs after dispatch',
      completed: currentStep >= 5,
      current: currentStep === 5,
    },
  ];

  return {
    carrier: order.trackingNumber ? 'Cold-Chain Courier Partner' : 'Praso Fresh Kitchen Dispatch',
    trackingNumber: order.trackingNumber || null,
    trackingUrl: order.trackingUrl || null,
    currentStep,
    statusText,
    timeline,
  };
}

function formatPublicTrackedOrder(order) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    fulfillmentStatus: order.fulfillmentStatus,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discountAmount),
    shippingAmount: Number(order.shippingAmount),
    total: Number(order.total),
    trackingNumber: order.trackingNumber || null,
    trackingUrl: order.trackingUrl || null,
    items: (order.items || []).map((it) => ({
      id: it.id,
      productNameSnapshot: it.productNameSnapshot,
      variantNameSnapshot: it.variantNameSnapshot,
      priceSnapshot: Number(it.priceSnapshot),
      quantity: it.quantity,
      total: Number(it.total),
    })),
    shippingAddressSnapshot: order.shippingAddressSnapshot || order.shippingAddress || null,
  };
}

// ─── Public Tracking Endpoint ───────────────────────────────────────────────
router.post('/track', async (req, res, next) => {
  try {
    const { orderNumber, phoneOrEmail } = req.body;
    if (!orderNumber && !phoneOrEmail) {
      return res.status(400).json({ error: 'Please enter your Order Number or Phone / Email.' });
    }

    const cleanOrderNumber = (orderNumber || '').trim().replace(/^#/, '').toUpperCase();
    const cleanContact = (phoneOrEmail || '').trim().toLowerCase();

    let order = null;
    if (cleanOrderNumber) {
      order = await prisma.order.findFirst({
        where: {
          OR: [
            { orderNumber: cleanOrderNumber },
            { orderNumber: { contains: cleanOrderNumber, mode: 'insensitive' } },
          ],
        },
        include: { items: true, shippingAddress: true },
      });
    }

    if (!order && cleanContact) {
      order = await prisma.order.findFirst({
        where: {
          OR: [
            { guestEmail: { equals: cleanContact, mode: 'insensitive' } },
            { guestPhone: { contains: cleanContact } },
            { user: { email: { equals: cleanContact, mode: 'insensitive' } } },
            { user: { phone: { contains: cleanContact } } },
          ],
        },
        orderBy: { createdAt: 'desc' },
        include: { items: true, shippingAddress: true },
      });
    }

    if (!order) {
      return res.status(404).json({
        error: 'No order found matching those details. Please double-check your Order Number, mobile number, or email.',
      });
    }

    const tracking = buildTrackingTimeline(order);
    return res.json({ order: formatPublicTrackedOrder(order), tracking });
  } catch (error) {
    next(error);
  }
});

router.get('/track/:orderNumber', async (req, res, next) => {
  try {
    const cleanOrderNumber = (req.params.orderNumber || '').trim().replace(/^#/, '').toUpperCase();
    const order = await prisma.order.findFirst({
      where: {
        OR: [
          { orderNumber: cleanOrderNumber },
          { orderNumber: { contains: cleanOrderNumber, mode: 'insensitive' } },
        ],
      },
      include: { items: true, shippingAddress: true },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const tracking = buildTrackingTimeline(order);
    return res.json({ order: formatPublicTrackedOrder(order), tracking });
  } catch (error) {
    next(error);
  }
});

// ─── Authenticated Orders Endpoints ──────────────────────────────────────────
router.get('/stats', authenticate, async (req, res, next) => {
  try {
    const stats = await computeAndSyncUserOrderStats(req.userId);
    res.json({ stats });
  } catch (error) { next(error); }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { items, address, couponCode, paymentMethod } = req.body;
    if (paymentMethod !== 'COD') return res.status(400).json({ error: 'Use the online payment endpoint for card, UPI, and wallet payments.' });
    const order = await createOrderFromItems({ userId: req.userId, items, address, couponCode, paymentMethod });

    if (req.userId) {
      prisma.user.findUnique({ where: { id: req.userId }, select: { email: true } })
        .then((u) => {
          const to = u?.email || order.guestEmail || address?.email;
          if (to) return sendOrderConfirmationEmail(to, order);
        })
        .catch(() => {});
    }

    res.status(201).json({ orderNumber: order.orderNumber, orderId: order.id, total: Number(order.total) });
  } catch (error) { next(error); }
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({ where: { userId: req.userId }, orderBy: { createdAt: 'desc' }, include: { items: true } });
    res.json({ orders });
  } catch (error) { next(error); }
});

router.get('/:orderNumber', authenticate, async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({ where: { orderNumber: req.params.orderNumber, userId: req.userId }, include: { items: true } });
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json({ order });
  } catch (error) { next(error); }
});

export default router;
