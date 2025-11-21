
import React from 'react';
import { Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';
import { MENU_CATEGORIES } from '../constants';

interface SidebarProps {
  isOpen: boolean;
  toggle: () => void;
  activeId: string;
  onSelect: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, toggle, activeId, onSelect }) => {
  return (
    <aside 
      className={`fixed left-0 top-0 h-screen bg-white border-r border-gray-200 flex flex-col z-30 transition-all duration-300 ${
        isOpen ? 'w-64' : 'w-20'
      }`}
    >
      {/* Header */}
      <div className={`flex items-center h-20 border-b border-gray-100 transition-all duration-300 ${isOpen ? 'px-6 justify-between' : 'px-0 justify-center flex-col gap-2'}`}>
        <div className="flex items-center gap-2">
          <div 
            className="w-8 h-8 min-w-[2rem] bg-cyan-500 rounded-lg flex items-center justify-center text-white cursor-pointer hover:bg-cyan-600 transition-colors"
            onClick={!isOpen ? toggle : undefined}
          >
            <Sparkles size={18} fill="white" />
          </div>
          <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'w-auto opacity-100' : 'w-0 opacity-0 hidden'}`}>
             <h1 className="font-bold text-xl text-gray-800 tracking-tight whitespace-nowrap leading-none">AI Photo</h1>
             <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap block mt-0.5">created by iman.mn</span>
          </div>
        </div>
        
        <button 
          onClick={toggle}
          className={`p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors ${isOpen ? '' : 'mt-1'}`}
        >
          {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
        </button>
      </div>

      {/* Scrollable Menu */}
      <div className="flex-1 overflow-y-auto scrollbar-hide py-4 px-3 space-y-6">
        {MENU_CATEGORIES.map((category, idx) => (
          <div key={idx} className={isOpen ? '' : 'flex flex-col items-center'}>
            {isOpen ? (
              <h3 className="px-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 truncate">
                {category.title}
              </h3>
            ) : (
              <div className="w-8 h-px bg-gray-100 my-2"></div>
            )}
            
            <div className="space-y-1 w-full">
              {category.items.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => onSelect(item.id)}
                    className={`w-full flex items-center ${isOpen ? 'justify-between px-3' : 'justify-center px-0'} py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative ${
                      isActive
                        ? 'bg-cyan-50 text-cyan-600 shadow-sm border border-cyan-100'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                  >
                    <div className={`flex items-center ${isOpen ? 'gap-3' : 'gap-0'}`}>
                      {item.icon && (
                        <item.icon
                          size={isOpen ? 18 : 20}
                          className={isActive ? 'text-cyan-500' : 'text-gray-400 group-hover:text-gray-600'}
                        />
                      )}
                      {isOpen && <span className="truncate">{item.label}</span>}
                    </div>
                    {isOpen && isActive && <ChevronRight size={14} className="text-cyan-400" />}
                    
                    {/* Tooltip for collapsed state */}
                    {!isOpen && (
                      <div className="absolute left-full ml-3 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50 transition-opacity duration-200">
                        {item.label}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Footer User Profile */}
      <div className={`p-4 border-t border-gray-100 bg-gray-50 transition-all duration-300 ${isOpen ? '' : 'flex justify-center'}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 min-w-[2rem] rounded-full bg-gradient-to-tr from-purple-400 to-cyan-400 shrink-0"></div>
          {isOpen && (
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-gray-700 truncate">User Premium</p>
              <p className="text-xs text-gray-500 truncate">Pro Plan Active</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
