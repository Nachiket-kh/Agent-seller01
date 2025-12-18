import React, { useState } from 'react';
import { X, Star } from 'lucide-react';
import api from '../utils/api';

export default function AutomationModal({ automation, onClose, darkMode }) {
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    try {
      const coupon = await api.validateCoupon(couponCode);
      setAppliedCoupon(coupon);
    } catch (error) {
      alert('Invalid coupon code');
    }
  };

  const handlePurchase = async () => {
    setLoading(true);
    try {
      const orderData = {
        automationId: automation.id,
        couponCode: appliedCoupon?.code
      };
      await api.createOrder(orderData);
      alert('Purchase successful!');
      onClose();
    } catch (error) {
      alert('Purchase failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const finalPrice = appliedCoupon
    ? appliedCoupon.type === 'percentage'
      ? automation.price * (1 - appliedCoupon.discount / 100)
      : automation.price - appliedCoupon.discount
    : automation.price;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 p-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">{automation.name}</h2>
          <button onClick={onClose} className="text-white hover:bg-white hover:bg-opacity-20 p-2 rounded-lg transition-all">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <img src={automation.image} alt={automation.name} className="w-full h-64 object-cover rounded-xl" />

          <div>
            <h3 className={`text-lg font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Description</h3>
            <p className={darkMode ? 'text-gray-300' : 'text-gray-700'}>{automation.description}</p>
          </div>

          <div>
            <h3 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Required Apps</h3>
            <div className="flex flex-wrap gap-2">
              {automation.requiredApps.map((app, idx) => (
                <span key={idx} className={`px-3 py-1 rounded-lg text-sm ${darkMode ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-700'}`}>
                  {app}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Seller Information</h3>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {automation.seller.name[0]}
              </div>
              <div>
                <p className={`font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{automation.seller.name}</p>
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-500 fill-current" />
                  <span className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {automation.seller.rating} ({automation.reviews} reviews)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className={`border-t ${darkMode ? 'border-gray-700' : 'border-gray-200'} pt-6`}>
            <h3 className={`text-lg font-semibold mb-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>Apply Coupon</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Enter coupon code"
                className={`flex-1 px-4 py-2 rounded-lg border ${darkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-white border-gray-300'} focus:ring-2 focus:ring-blue-500 outline-none`}
              />
              <button
                onClick={handleApplyCoupon}
                className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-all"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <p className="mt-2 text-green-600 text-sm font-semibold">
                ✓ Coupon applied! {appliedCoupon.discount}{appliedCoupon.type === 'percentage' ? '%' : '₹'} discount
              </p>
            )}
          </div>

          <div className={`bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-700 dark:to-gray-700 p-6 rounded-xl`}>
            <div className="flex items-center justify-between mb-4">
              <span className={`text-lg font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>Total Price</span>
              <div className="text-right">
                {appliedCoupon && (
                  <p className={`text-sm line-through ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                    ₹{automation.price.toLocaleString()}
                  </p>
                )}
                <p className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  ₹{finalPrice.toLocaleString()}
                </p>
              </div>
            </div>
            <button
              onClick={handlePurchase}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-lg font-bold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Purchase Automation'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
