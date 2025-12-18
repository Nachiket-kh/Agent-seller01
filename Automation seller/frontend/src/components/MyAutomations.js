import React from 'react';
import { Package, Plus } from 'lucide-react';

export default function MyAutomations({ currentUser, darkMode }) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className={`text-3xl font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          My Automations
        </h1>
        <button className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-all">
          <Plus className="w-5 h-5" />
          <span>Upload New</span>
        </button>
      </div>

      <div className={`${darkMode ? 'bg-gray-800 text-gray-300' : 'bg-white text-gray-700'} rounded-xl shadow-lg p-8 text-center border ${darkMode ? 'border-gray-700' : 'border-gray-200'}`}>
        <Package className={`w-16 h-16 mx-auto mb-4 ${darkMode ? 'text-gray-600' : 'text-gray-400'}`} />
        <h3 className={`text-xl font-semibold mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
          No automations yet
        </h3>
        <p className={darkMode ? 'text-gray-400' : 'text-gray-600'}>
          Start by uploading your first automation to the marketplace
        </p>
      </div>
    </div>
  );
}
