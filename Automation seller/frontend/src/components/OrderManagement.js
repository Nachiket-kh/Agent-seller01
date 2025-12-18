import React, { useState, useEffect } from 'react';
import api from '../utils/api';

export default function OrderManagement({ currentUser, darkMode }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const data = await api.getOrders(currentUser.id, currentUser.role);
        setOrders(data);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [currentUser]);

  if (loading) return <div className="text-center py-12">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
        {currentUser.role === 'buyer' ? 'My Orders' : 'Order Management'}
      </h1>

      <div className="space-y-4">
        {orders.map(order => (
          <div key={order.id} className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg p-6 border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="flex-1">
                <h3 className={`font-bold text-lg mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {order.automationName}
                </h3>
                <p className={`text-sm ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  Order ID: {order.id} • Date: {order.date}
                </p>
                {order.couponUsed && (
                  <p className={`text-sm mt-1 ${darkMode ? 'text-green-400' : 'text-green-600'}`}>
                    Coupon applied: {order.couponUsed}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  {order.couponUsed && (
                    <p className={`text-sm line-through ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      ₹{order.originalAmount}
                    </p>
                  )}
                  <p className={`text-xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    ₹{order.amount.toLocaleString()}
                  </p>
                </div>

                <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                  order.status === 'active' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                  order.status === 'pending_setup' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                  'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                }`}>
                  {order.status.replace('_', ' ')}
                </span>

                {currentUser.role === 'buyer' && !order.configured && (
                  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all font-semibold">
                    Configure
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
