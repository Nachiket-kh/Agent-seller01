const mongoose = require('mongoose');

const automationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['Communication', 'Marketing', 'Sales', 'Productivity', 'Other']
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'suspended'],
    default: 'pending'
  },
  requiredApps: [{
    type: String,
    trim: true
  }],
  workflowData: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  images: [{
    url: String,
    alt: String
  }],
  demoVideo: String,
  documentation: String,
  tags: [{
    type: String,
    trim: true
  }],
  stats: {
    sales: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 }
  },
  reviews: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rating: { type: Number, min: 1, max: 5 },
    comment: String,
    createdAt: { type: Date, default: Date.now }
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for search
automationSchema.index({ name: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Automation', automationSchema);
