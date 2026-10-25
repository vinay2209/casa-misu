const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const Razorpay = require('razorpay');
const dotenv = require('dotenv');
const Settings = require('../models/Settings');
const Order = require('../models/Order');
const { hasValidRazorpaySignature } = require('../utils/razorpay');
const { sendOwnerOrderEmail } = require('../utils/mailer');
dotenv.config();

function getClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

// POST /api/payment/create-order  { amount: <rupees> }
router.post('/create-order', async (req, res) => {
  try {
    const settings = await Settings.findOne();
    if (settings && settings.acceptingOrders === false) {
      return res.status(503).json({ message: 'We are not currently accepting orders. Please check back soon.' });
    }
    const client = getClient();
    if (!client) {
      return res.status(503).json({ message: 'Payment gateway is not configured yet' });
    }
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Invalid amount' });
    }
    const { customerName, customerPhone, customerEmail } = req.body;
    const order = await client.orders.create({
      amount: Math.round(amount * 100), // paise
      currency: 'INR',
      receipt: `casamisu_${Date.now()}`,
      // Kept small on purpose (Razorpay notes have a size limit). This is
      // only a backstop so the webhook can still identify the customer and
      // notify the owner if the browser never makes it back to /api/orders
      // after payment (closed mid-checkout, app-switch during UPI, etc).
      notes: {
        customerName: String(customerName || '').slice(0, 255),
        customerPhone: String(customerPhone || '').slice(0, 255),
        customerEmail: String(customerEmail || '').slice(0, 255),
      },
    });
    return res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Could not start payment' });
  }
});

// POST /api/payment/verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
router.post('/verify', async (req, res) => {
  try {
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ message: 'Payment gateway is not configured yet' });
    }
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: 'Missing payment details' });
    }
    const verified = hasValidRazorpaySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    return res.json({ verified });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Could not verify payment' });
  }
});

// Razorpay webhook — a server-to-server backstop so a payment is never lost
// just because the customer's browser didn't make it back to /api/orders
// (closed the tab, app-switched to pay via UPI and never returned, etc).
// Mounted in server.js with a raw body parser (needed for signature
// verification) *before* the global express.json() middleware.
async function webhookHandler(req, res) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    if (!secret || !signature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({ message: 'Webhook not configured' });
    }

    const expected = crypto.createHmac('sha256', secret).update(req.body).digest('hex');
    const sigBuf = Buffer.from(signature, 'hex');
    const expectedBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return res.status(400).json({ message: 'Invalid signature' });
    }

    const payload = JSON.parse(req.body.toString('utf8'));
    if (payload.event !== 'payment.captured') {
      return res.json({ received: true });
    }

    const payment = payload.payload.payment.entity;
    const razorpayOrderId = payment.order_id;
    const razorpayPaymentId = payment.id;

    const existing = await Order.findOne({ razorpayOrderId });
    if (existing) {
      if (existing.paymentStatus !== 'verified') {
        existing.paymentStatus = 'verified';
        existing.razorpayPaymentId = razorpayPaymentId;
        await existing.save();
        sendOwnerOrderEmail(existing);
      }
      return res.json({ received: true });
    }

    // No order row yet — recover what we can from the order's own notes
    // (set at /create-order time) so the payment isn't silently lost.
    let notes = {};
    try {
      const client = getClient();
      if (client) {
        const rpOrder = await client.orders.fetch(razorpayOrderId);
        notes = rpOrder.notes || {};
      }
    } catch (fetchErr) {
      console.error('Webhook: could not fetch Razorpay order notes', fetchErr);
    }

    const recovered = new Order({
      customerName: notes.customerName || 'Unknown (recovered from payment)',
      customerPhone: notes.customerPhone || 'Unknown',
      customerEmail: notes.customerEmail || '',
      items: JSON.stringify([]),
      totalAmount: payment.amount / 100,
      paymentMethod: 'Razorpay',
      paymentStatus: 'verified',
      razorpayOrderId,
      razorpayPaymentId,
      specialRequests: 'Payment received but order details were not saved automatically — contact the customer to confirm their order.',
    });
    await recovered.save();
    sendOwnerOrderEmail(recovered, { recovered: true });

    return res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ message: 'Webhook error' });
  }
}

module.exports = router;
module.exports.webhookHandler = webhookHandler;
