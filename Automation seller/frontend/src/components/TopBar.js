import React from 'react';
import { Menu } from 'lucide-react';

export default function TopBar({ currentUser, darkMode, setDarkMode, setSidebarOpen, sidebarOpen }) {
  return (
    <header className={`${darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border-b py-4 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-40`}>
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className={`p-2 rounded-lg ${darkMode ? 'hover:bg-gray-700' : 'hover:bg-gray-100'}`}
      >
        <Menu className={`w-6 h-6 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`} />
      </button>

      <div className="flex items-center space-x-4">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`p-2 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>

        <div className={`flex items-center space-x-3 px-4 py-2 rounded-lg ${darkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold">
            {currentUser.name[0].toUpperCase()}
          </div>
          <div>
            <p className={`text-sm font-semibold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
              {currentUser.name}
            </p>
            <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              {currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
