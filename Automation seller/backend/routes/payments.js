const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create payment order
router.post('/create-order', authenticateToken, [
  body('orderId').isMongoId()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const order = await Order.findById(req.body.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({ error: 'Order is not in pending state' });
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(order.amount * 100), // Amount in paisa
      currency: order.currency,
      receipt: order.orderId,
      payment_capture: 1 // Auto capture
    });

    // Update order with Razorpay order ID
    order.paymentId = razorpayOrder.id;
    await order.save();

    res.json({
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Create payment order error:', error);
    res.status(500).json({ error: 'Failed to create payment order' });
  }
});

// Verify payment
router.post('/verify', authenticateToken, [
  body('orderId').isMongoId(),
  body('paymentId').isString(),
  body('signature').isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { orderId, paymentId, signature } = req.body;

    // Verify signature
    const sign = paymentId + '|' + orderId;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest('hex');

    if (signature !== expectedSign) {
      return res.status(400).json({ error: 'Invalid payment signature' });
    }

    // Update order status
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    order.status = 'paid';
    order.paymentId = paymentId;
    await order.save();

    // Here you could trigger email notifications, n8n workflow deployment, etc.

    res.json({ success: true, order });
  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({ error: 'Failed to verify payment' });
  }
});

// Webhook for payment events (from Razorpay)
router.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    // Verify webhook signature
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(req.body)
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).send('Invalid signature');
    }

    const event = JSON.parse(req.body);
    console.log('Payment webhook received:', event.event);

    // Handle different webhook events
    switch (event.event) {
      case 'payment.captured':
        // Payment was successfully captured
        handlePaymentCaptured(event.data);
        break;
      case 'payment.failed':
        // Payment failed
        handlePaymentFailed(event.data);
        break;
      default:
        console.log('Unhandled webhook event:', event.event);
    }

    res.json({ status: 'ok' });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// Handle successful payment capture
async function handlePaymentCaptured(paymentData) {
  try {
    const orderId = paymentData.order_id;
    const order = await Order.findOne({ paymentId: orderId });

    if (order && order.status === 'pending') {
      order.status = 'paid';
      await order.save();
      console.log(`Order ${order._id} marked as paid`);
    }
  } catch (error) {
    console.error('Handle payment captured error:', error);
  }
}

// Handle failed payment
async function handlePaymentFailed(paymentData) {
  try {
    const orderId = paymentData.order_id;
    const order = await Order.findOne({ paymentId: orderId });

    if (order && order.status === 'pending') {
      order.status = 'cancelled';
      await order.save();
      console.log(`Order ${order._id} marked as cancelled`);
    }
  } catch (error) {
    console.error('Handle payment failed error:', error);
  }
}

// Get payment status
router.get('/status/:orderId', authenticateToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json({
      orderId: order._id,
      status: order.status,
      paymentId: order.paymentId,
      amount: order.amount
    });
  } catch (error) {
    console.error('Get payment status error:', error);
    res.status(500).json({ error: 'Failed to get payment status' });
  }
});

module.exports = router;
