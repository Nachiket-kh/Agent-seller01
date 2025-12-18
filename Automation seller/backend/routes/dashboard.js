const express = require('express');
const User = require('../models/User');
const Automation = require('../models/Automation');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Admin dashboard stats
router.get('/admin/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const [
      totalUsers,
      totalAutomations,
      totalRevenue,
      activeOrders,
      pendingApprovals,
      couponUsage
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      Automation.countDocuments({ isActive: true }),
      Order.aggregate([
        { $match: { status: { $in: ['paid', 'active'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Order.countDocuments({ status: 'active' }),
      Automation.countDocuments({ status: 'pending' }),
      Coupon.aggregate([
        { $group: { _id: null, total: { $sum: '$uses' } } }
      ])
    ]);

    res.json({
      totalUsers,
      totalAutomations,
      totalRevenue: totalRevenue[0]?.total || 0,
      activeOrders,
      pendingApprovals,
      couponUsage: couponUsage[0]?.total || 0,
      qrScans: 0 // Placeholder for QR scan analytics
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

// Seller dashboard stats
router.get('/seller/stats', authenticateToken, requireRole('seller'), async (req, res) => {
  try {
    const sellerId = req.user._id;

    const [
      totalSales,
      totalRevenue,
      activeAutomations,
      averageRating
    ] = await Promise.all([
      Order.countDocuments({ seller: sellerId, status: { $in: ['paid', 'active'] } }),
      Order.aggregate([
        { $match: { seller: sellerId, status: { $in: ['paid', 'active'] } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Automation.countDocuments({ seller: sellerId, status: 'approved', isActive: true }),
      Automation.aggregate([
        { $match: { seller: sellerId, status: 'approved', isActive: true } },
        { $group: { _id: null, avgRating: { $avg: '$stats.rating' } } }
      ])
    ]);

    res.json({
      totalSales,
      totalRevenue: totalRevenue[0]?.total || 0,
      activeAutomations,
      averageRating: Math.round((averageRating[0]?.avgRating || 0) * 10) / 10
    });
  } catch (error) {
    console.error('Seller stats error:', error);
    res.status(500).json({ error: 'Failed to fetch seller stats' });
  }
});

// Admin: Top sellers
router.get('/admin/top-sellers', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const topSellers = await Order.aggregate([
      { $match: { status: { $in: ['paid', 'active'] } } },
      {
        $group: {
          _id: '$seller',
          sales: { $sum: 1 },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { revenue: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'seller'
        }
      },
      { $unwind: '$seller' },
      {
        $project: {
          name: '$seller.name',
          sales: 1,
          revenue: 1
        }
      }
    ]);

    res.json(topSellers);
  } catch (error) {
    console.error('Top sellers error:', error);
    res.status(500).json({ error: 'Failed to fetch top sellers' });
  }
});

// Recent activity (admin)
router.get('/admin/recent-activity', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const recentOrders = await Order.find()
      .populate('buyer', 'name')
      .populate('automation', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
      .select('status createdAt buyer automation amount');

    const activities = recentOrders.map(order => ({
      type: order.status === 'paid' ? 'success' : order.status === 'pending' ? 'warning' : 'info',
      message: `Order ${order._id} - ${order.automation.name} (${order.buyer.name})`,
      amount: order.amount,
      time: order.createdAt
    }));

    res.json(activities);
  } catch (error) {
    console.error('Recent activity error:', error);
    res.status(500).json({ error: 'Failed to fetch recent activity' });
  }
});

module.exports = router;
