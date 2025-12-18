const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const Automation = require('../models/Automation');
const Coupon = require('../models/Coupon');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Create new order
router.post('/', authenticateToken, [
  body('automationId').isMongoId(),
  body('couponCode').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { automationId, couponCode } = req.body;

    // Get automation details
    const automation = await Automation.findById(automationId);
    if (!automation || automation.status !== 'approved') {
      return res.status(404).json({ error: 'Automation not found or not available' });
    }

    let discount = 0;
    let couponData = null;

    // Validate coupon if provided
    if (couponCode) {
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase(),
        active: true,
        expiry: { $gte: new Date() }
      });

      if (!coupon || coupon.uses >= coupon.limit) {
        return res.status(400).json({ error: 'Invalid or expired coupon' });
      }

      couponData = {
        code: coupon.code,
        discount: coupon.discount,
        type: coupon.type
      };

      discount = coupon.type === 'percentage'
        ? automation.price * (coupon.discount / 100)
        : coupon.discount;
    }

    const finalAmount = Math.max(0, automation.price - discount);

    // Create order
    const order = new Order({
      buyer: req.user._id,
      seller: automation.seller,
      automation: automationId,
      amount: finalAmount,
      originalAmount: automation.price,
      coupon: couponData
    });

    await order.save();

    // Increment coupon usage
    if (couponData) {
      await Coupon.findOneAndUpdate(
        { code: couponCode.toUpperCase() },
        { $inc: { uses: 1 } }
      );
    }

    // Populate order details
    await order.populate([
      { path: 'buyer', select: 'name email' },
      { path: 'seller', select: 'name email' },
      { path: 'automation', select: 'name description' }
    ]);

    res.status(201).json(order);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// Get user's orders
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    let query = {};
    if (req.user.role === 'buyer') {
      query.buyer = req.user._id;
    } else if (req.user.role === 'seller') {
      query.seller = req.user._id;
    } // Admin can see all

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate('buyer', 'name email')
      .populate('seller', 'name email')
      .populate('automation', 'name description category')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Order.countDocuments(query);

    res.json({
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// Get single order
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name email')
      .populate('seller', 'name email')
      .populate('automation');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check permissions
    if (req.user.role !== 'admin' &&
        order.buyer.toString() !== req.user._id.toString() &&
        order.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

// Update order status (admin/seller)
router.put('/:id/status', authenticateToken, [
  body('status').isIn(['paid', 'active', 'cancelled', 'refunded'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Check permissions
    if (req.user.role !== 'admin' && order.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    order.status = req.body.status;
    await order.save();

    // Update automation sales count if order becomes active
    if (req.body.status === 'active') {
      await Automation.findByIdAndUpdate(order.automation, { $inc: { 'stats.sales': 1 } });
    }

    res.json(order);
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
});

// Configure automation (buyer)
router.put('/:id/configure', authenticateToken, requireRole('buyer'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    if (order.status !== 'active') {
      return res.status(400).json({ error: 'Order must be active to configure' });
    }

    // Here you would integrate with n8n API to deploy/configure the workflow
    // For now, just mark as configured
    order.configuration.isConfigured = true;
    order.configuration.configData = req.body.configData;
    order.configuration.deployedAt = new Date();

    await order.save();

    res.json(order);
  } catch (error) {
    console.error('Configure automation error:', error);
    res.status(500).json({ error: 'Failed to configure automation' });
  }
});

// Process refund (admin only)
router.post('/:id/refund', authenticateToken, requireRole('admin'), [
  body('amount').isNumeric().isFloat({ min: 0 }),
  body('reason').trim().isLength({ min: 1 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    order.status = 'refunded';
    order.refund = {
      amount: req.body.amount,
      reason: req.body.reason,
      processedAt: new Date()
    };

    await order.save();

    res.json(order);
  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({ error: 'Failed to process refund' });
  }
});

module.exports = router;
