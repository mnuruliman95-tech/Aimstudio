
import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import MockupStudio from './components/MockupStudio';
import POVTanganStudio from './components/POVTanganStudio';
import FoodSelfieStudio from './components/FoodSelfieStudio';
import ProductReviewStudio from './components/ProductReviewStudio';
import IklanProdukStudio from './components/IklanProdukStudio';
import FamilyPhotoStudio from './components/FamilyPhotoStudio';
import NewBornStudio from './components/NewBornStudio';
import KidsProfessionStudio from './components/KidsProfessionStudio';
import WeddingStudio from './components/WeddingStudio';
import UmrahHajiStudio from './components/UmrahHajiStudio';
import PasFotoStudio from './components/PasFotoStudio';
import HomeDesignStudio from './components/HomeDesignStudio';
import SketchToImageStudio from './components/SketchToImageStudio';
import CarouselStudio from './components/CarouselStudio';
import MiniatureMeStudio from './components/MiniatureMeStudio';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeSidebarItem, setActiveSidebarItem] = useState('affiliate');

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <Sidebar 
        isOpen={isSidebarOpen} 
        toggle={() => setIsSidebarOpen(!isSidebarOpen)} 
        activeId={activeSidebarItem}
        onSelect={setActiveSidebarItem}
      />
      <div className="flex-1">
        {activeSidebarItem === 'affiliate' && (
          <Dashboard isSidebarOpen={isSidebarOpen} />
        )}
        
        {activeSidebarItem === 'mockup' && (
          <MockupStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'pov' && (
          <POVTanganStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'food' && (
          <FoodSelfieStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'review' && (
          <ProductReviewStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'ads' && (
          <IklanProdukStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'family' && (
          <FamilyPhotoStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'newborn' && (
          <NewBornStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'kids' && (
          <KidsProfessionStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'wedding' && (
          <WeddingStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'umrah' && (
          <UmrahHajiStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'pasfoto' && (
          <PasFotoStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'home' && (
          <HomeDesignStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'sketch' && (
          <SketchToImageStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'carousel' && (
          <CarouselStudio isSidebarOpen={isSidebarOpen} />
        )}

        {activeSidebarItem === 'mini' && (
          <MiniatureMeStudio isSidebarOpen={isSidebarOpen} />
        )}

        {/* Fallback for other pages */}
        {!['affiliate', 'mockup', 'pov', 'food', 'review', 'ads', 'family', 'newborn', 'kids', 'wedding', 'umrah', 'pasfoto', 'home', 'sketch', 'carousel', 'mini'].includes(activeSidebarItem) && (
          <main className={`min-h-screen bg-gray-50 p-8 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex items-center justify-center`}>
             <div className="text-center max-w-md">
                <h2 className="text-2xl font-bold text-gray-800 mb-2 capitalize">Halaman {activeSidebarItem.replace('-', ' ')}</h2>
                <p className="text-gray-500">Halaman ini belum tersedia. Silakan kembali ke menu <span className="font-semibold text-cyan-600">AffiliateGo</span>, <span className="font-semibold text-purple-600">Mockup Studio</span>, atau <span className="font-semibold text-green-500">New Born Studio</span> untuk melihat fitur yang tersedia.</p>
             </div>
          </main>
        )}
      </div>
    </div>
  );
};

export default App;
