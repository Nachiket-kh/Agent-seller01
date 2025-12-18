const express = require('express');
const { body, validationResult } = require('express-validator');
const Coupon = require('../models/Coupon');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Validate coupon (public)
router.post('/validate', async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Coupon code is required' });
    }

    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      active: true,
      expiry: { $gte: new Date() }
    });

    if (!coupon) {
      return res.status(404).json({ error: 'Invalid or expired coupon' });
    }

    if (coupon.uses >= coupon.limit) {
      return res.status(400).json({ error: 'Coupon usage limit exceeded' });
    }

    res.json({
      code: coupon.code,
      discount: coupon.discount,
      type: coupon.type,
      description: `${coupon.discount}${coupon.type === 'percentage' ? '%' : '₹'} off`
    });
  } catch (error) {
    console.error('Validate coupon error:', error);
    res.status(500).json({ error: 'Failed to validate coupon' });
  }
});

// Get all coupons (admin only)
router.get('/', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, active } = req.query;

    let query = {};
    if (active !== undefined) {
      query.active = active === 'true';
    }

    const coupons = await Coupon.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Coupon.countDocuments(query);

    res.json({
      coupons,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get coupons error:', error);
    res.status(500).json({ error: 'Failed to fetch coupons' });
  }
});

// Create coupon (admin only)
router.post('/', authenticateToken, requireRole('admin'), [
  body('code').trim().isLength({ min: 3, max: 20 }).isAlphanumeric(),
  body('discount').isNumeric().isFloat({ min: 0 }),
  body('type').isIn(['percentage', 'fixed']),
  body('limit').isNumeric().isInt({ min: 1 }),
  body('expiry').isISO8601()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    // Check if coupon code already exists
    const existingCoupon = await Coupon.findOne({ code: req.body.code.toUpperCase() });
    if (existingCoupon) {
      return res.status(400).json({ error: 'Coupon code already exists' });
    }

    // Validate discount limits
    if (req.body.type === 'percentage' && req.body.discount > 100) {
      return res.status(400).json({ error: 'Percentage discount cannot exceed 100%' });
    }

    const coupon = new Coupon({
      code: req.body.code.toUpperCase(),
      discount: req.body.discount,
      type: req.body.type,
      limit: req.body.limit,
      expiry: new Date(req.body.expiry),
      active: req.body.active !== undefined ? req.body.active : true
    });

    await coupon.save();
    res.status(201).json(coupon);
  } catch (error) {
    console.error('Create coupon error:', error);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// Update coupon (admin only)
router.put('/:id', authenticateToken, requireRole('admin'), [
  body('discount').optional().isNumeric().isFloat({ min: 0 }),
  body('type').optional().isIn(['percentage', 'fixed']),
  body('limit').optional().isNumeric().isInt({ min: 1 }),
  body('expiry').optional().isISO8601(),
  body('active').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ error: 'Coupon not found' });
    }

    // Validate discount limits
    if (req.body.type === 'percentage' && req.body.discount > 100) {
      return res.status(400).json({ error: 'Percentage discount cannot exceed 100%' });
    }

    const updates = {};
    const allowedFields = ['discount', 'type', 'limit', 'expiry', 'active'];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = field === 'expiry' ? new Date(req.body[field]) : req.body[field];
      }
    });

    const updatedCoupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(updatedCoupon);
  } catch (error) {
    console.error('Update coupon error:', error);
    res.status(500).json({ error: 'Failed to update coupon' });
  }
});

// Delete coupon (admin only)
router.delete('/:id', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ error: 'Coupon not found' });
    }

    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: 'Coupon deleted successfully' });
  } catch (error) {
    console.error('Delete coupon error:', error);
    res.status(500).json({ error: 'Failed to delete coupon' });
  }
});

// Toggle coupon active status (admin only)
router.put('/:id/toggle', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ error: 'Coupon not found' });
    }

    coupon.active = !coupon.active;
    await coupon.save();

    res.json(coupon);
  } catch (error) {
    console.error('Toggle coupon error:', error);
    res.status(500).json({ error: 'Failed to toggle coupon status' });
  }
});

module.exports = router;
