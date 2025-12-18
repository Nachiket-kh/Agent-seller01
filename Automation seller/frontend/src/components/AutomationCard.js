import React, { useState } from 'react';
import { Star, Package } from 'lucide-react';
import AutomationModal from './AutomationModal';

function AutomationCard({ automation, darkMode }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <>
      <div className={`${darkMode ? 'bg-gray-800' : 'bg-white'} rounded-xl shadow-lg overflow-hidden border ${darkMode ? 'border-gray-700' : 'border-gray-200'} hover:shadow-xl transition-all cursor-pointer`}
        onClick={() => setShowDetails(true)}
      >
        <div className="relative h-48 overflow-hidden">
          <img src={automation.image} alt={automation.name} className="w-full h-full object-cover" />
          <div className="absolute top-3 right-3 bg-white dark:bg-gray-900 px-3 py-1 rounded-full text-sm font-semibold">
            ₹{automation.price.toLocaleString()}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-semibold px-2 py-1 rounded ${darkMode ? 'bg-blue-900 text-blue-200' : 'bg-blue-100 text-blue-800'}`}>
              {automation.category}
            </span>
            <div className="flex items-center space-x-1">
              <Star className="w-4 h-4 text-yellow-500 fill-current" />
              <span className={`text-sm font-semibold ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                {automation.rating}
              </span>
            </div>
          </div>

          <h3 className={`font-bold text-lg mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
            {automation.name}
          </h3>
          <p className={`text-sm mb-4 line-clamp-2 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
            {automation.description}
          </p>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold">
                {automation.seller.name[0]}
              </div>
              <span className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                {automation.seller.name}
              </span>
            </div>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-all">
              View Details
            </button>
          </div>
        </div>
      </div>

      {showDetails && (
        <AutomationModal automation={automation} onClose={() => setShowDetails(false)} darkMode={darkMode} />
      )}
    </>
  );
}

export default AutomationCard;
