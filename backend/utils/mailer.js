const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

function sendOwnerOrderEmail(order, { recovered = false } = {}) {
  const scheduleText = order.orderType === 'scheduled'
    ? `Scheduled: ${order.deliveryDate || 'N/A'} — ${order.deliveryTimeSlot || 'N/A'}`
    : 'Scheduled: ASAP (min. 24hrs notice)';

  const mailOptions = {
    from: process.env.GMAIL_USER,
    to: process.env.OWNER_EMAIL,
    subject: recovered
      ? `⚠️ Payment received, order details missing — ${order.customerName}`
      : `New Casa Misu Order from ${order.customerName}`,
    text: `${recovered ? 'A payment came in but the order details were not saved automatically. Please contact the customer to confirm what they ordered.\n\n' : ''}Name: ${order.customerName}\nPhone: ${order.customerPhone}\nEmail: ${order.customerEmail || 'N/A'}\nItems: ${order.items}\nDelivery: ${order.deliveryType || 'pickup'}${order.address ? `\nAddress: ${order.address}` : ''}${order.deliveryFee ? `\nDelivery Fee: ₹${order.deliveryFee}` : ''}\n${scheduleText}\nTotal: ₹${order.totalAmount || 'N/A'}\nPayment Method: ${order.paymentMethod || 'UPI'}\nTransaction ID: ${order.transactionId || order.razorpayPaymentId || 'N/A'}\nSpecial Requests: ${order.specialRequests || 'None'}`,
  };

  transporter.sendMail(mailOptions, (error) => {
    if (error) console.error('Email error:', error);
  });
}

module.exports = { sendOwnerOrderEmail };
