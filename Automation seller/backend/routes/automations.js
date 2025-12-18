const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const Automation = require('../models/Automation');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/json') {
      cb(null, true);
    } else {
      cb(new Error('Only JSON files are allowed'));
    }
  }
});

// Get all approved automations (public)
router.get('/', async (req, res) => {
  try {
    const { category, search, page = 1, limit = 12 } = req.query;

    let query = { status: 'approved', isActive: true };

    if (category && category !== 'all') {
      query.category = category;
    }

    if (search) {
      query.$text = { $search: search };
    }

    const automations = await Automation.find(query)
      .populate('seller', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('-workflowData'); // Don't send workflow data in list

    const total = await Automation.countDocuments(query);

    res.json({
      automations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get automations error:', error);
    res.status(500).json({ error: 'Failed to fetch automations' });
  }
});

// Get single automation details
router.get('/:id', async (req, res) => {
  try {
    const automation = await Automation.findById(req.params.id)
      .populate('seller', 'name email')
      .populate('reviews.user', 'name');

    if (!automation) {
      return res.status(404).json({ error: 'Automation not found' });
    }

    // Only approved automations are publicly visible
    if (automation.status !== 'approved' && !req.user) {
      return res.status(404).json({ error: 'Automation not found' });
    }

    res.json(automation);
  } catch (error) {
    console.error('Get automation error:', error);
    res.status(500).json({ error: 'Failed to fetch automation' });
  }
});

// Create new automation (sellers only)
router.post('/', authenticateToken, requireRole('seller'), upload.single('workflowFile'), [
  body('name').trim().isLength({ min: 3, max: 100 }),
  body('description').trim().isLength({ min: 10, max: 1000 }),
  body('category').isIn(['Communication', 'Marketing', 'Sales', 'Productivity', 'Other']),
  body('price').isNumeric().isFloat({ min: 0 }),
  body('requiredApps').isArray(),
  body('tags').optional().isArray()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Workflow file is required' });
    }

    let workflowData;
    try {
      workflowData = JSON.parse(req.file.buffer.toString());
    } catch (error) {
      return res.status(400).json({ error: 'Invalid JSON file' });
    }

    const automation = new Automation({
      name: req.body.name,
      description: req.body.description,
      category: req.body.category,
      price: req.body.price,
      seller: req.user._id,
      requiredApps: req.body.requiredApps,
      workflowData,
      tags: req.body.tags || [],
      images: req.body.images || [],
      demoVideo: req.body.demoVideo,
      documentation: req.body.documentation
    });

    await automation.save();

    res.status(201).json(automation);
  } catch (error) {
    console.error('Create automation error:', error);
    res.status(500).json({ error: 'Failed to create automation' });
  }
});

// Update automation (seller only)
router.put('/:id', authenticateToken, requireRole('seller'), async (req, res) => {
  try {
    const automation = await Automation.findById(req.params.id);

    if (!automation) {
      return res.status(404).json({ error: 'Automation not found' });
    }

    if (automation.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updates = {};
    const allowedFields = ['name', 'description', 'category', 'price', 'requiredApps', 'tags', 'images', 'demoVideo', 'documentation'];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const updatedAutomation = await Automation.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    res.json(updatedAutomation);
  } catch (error) {
    console.error('Update automation error:', error);
    res.status(500).json({ error: 'Failed to update automation' });
  }
});

// Delete automation (seller only)
router.delete('/:id', authenticateToken, requireRole('seller'), async (req, res) => {
  try {
    const automation = await Automation.findById(req.params.id);

    if (!automation) {
      return res.status(404).json({ error: 'Automation not found' });
    }

    if (automation.seller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    await Automation.findByIdAndDelete(req.params.id);
    res.json({ message: 'Automation deleted successfully' });
  } catch (error) {
    console.error('Delete automation error:', error);
    res.status(500).json({ error: 'Failed to delete automation' });
  }
});

// Get seller's automations
router.get('/seller/my-automations', authenticateToken, requireRole('seller'), async (req, res) => {
  try {
    const automations = await Automation.find({ seller: req.user._id })
      .sort({ createdAt: -1 });

    res.json(automations);
  } catch (error) {
    console.error('Get seller automations error:', error);
    res.status(500).json({ error: 'Failed to fetch automations' });
  }
});

// Admin: Get all automations (including pending)
router.get('/admin/all', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    let query = {};
    if (status) {
      query.status = status;
    }

    const automations = await Automation.find(query)
      .populate('seller', 'name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Automation.countDocuments(query);

    res.json({
      automations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Admin get automations error:', error);
    res.status(500).json({ error: 'Failed to fetch automations' });
  }
});

// Admin: Approve/reject automation
router.put('/admin/:id/status', authenticateToken, requireRole('admin'), [
  body('status').isIn(['approved', 'rejected', 'suspended']),
  body('rejectionReason').optional().trim()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, rejectionReason } = req.body;

    const automation = await Automation.findByIdAndUpdate(
      req.params.id,
      {
        status,
        ...(rejectionReason && { rejectionReason })
      },
      { new: true }
    ).populate('seller', 'name email');

    if (!automation) {
      return res.status(404).json({ error: 'Automation not found' });
    }

    res.json(automation);
  } catch (error) {
    console.error('Admin update automation status error:', error);
    res.status(500).json({ error: 'Failed to update automation status' });
  }
});

module.exports = router;
