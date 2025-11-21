
import React, { useState, useRef } from 'react';
import { Upload, User, MapPin, Image as ImageIcon, X, Download, Wand2, Landmark, MoonStar, Sun } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface UmrahHajiStudioProps {
  isSidebarOpen: boolean;
}

const LOCATIONS = [
  { id: 'kaaba', label: 'Depan Ka\'bah (Masjidil Haram)', icon: Landmark },
  { id: 'nabawi', label: 'Masjid Nabawi (Payung)', icon: Landmark },
  { id: 'safa', label: 'Sa\'i (Safa & Marwah)', icon: MoonStar },
  { id: 'arafah', label: 'Jabal Rahmah (Arafah)', icon: Sun },
  { id: 'quba', label: 'Masjid Quba', icon: Landmark },
  { id: 'hotel', label: 'View Hotel Mekkah', icon: Landmark },
];

const UmrahHajiStudio: React.FC<UmrahHajiStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [userImage, setUserImage] = useState<ProductImage | null>(null);
  const [gender, setGender] = useState<'pria' | 'wanita'>('pria');
  const [clothing, setClothing] = useState<'ihram' | 'muslim'>('ihram');
  const [location, setLocation] = useState('kaaba');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape' | 'square'>('portrait');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerUpload = () => fileInputRef.current?.click();

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const base64 = await fileToBase64(file);
      const newImage: ProductImage = {
        id: Math.random().toString(36).substr(2, 9),
        url: URL.createObjectURL(file),
        name: file.name,
        base64: base64,
        mimeType: file.type
      };
      setUserImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!userImage) {
      alert("Mohon unggah foto wajah Anda terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 4;
      
      // Define prompt details based on selection
      const locationObj = LOCATIONS.find(l => l.id === location);
      const locationName = locationObj?.label || "Holy City of Mecca";
      
      const clothingDesc = clothing === 'ihram' 
        ? (gender === 'pria' ? "wearing white Ihram clothing (two white unstitched sheets)" : "wearing white Ihram/Mukena suitable for women")
        : (gender === 'pria' ? "wearing stylish modest Muslim Gamis/Thobe" : "wearing beautiful modest Abaya/Hijab");

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Create a realistic, spiritual travel photography shot.
          Subject: The person from the uploaded photo. Maintain facial identity perfectly.
          Location: ${locationName}. Background must be authentic to the holy site.
          Attire: ${clothingDesc}.
          Gender: ${gender === 'pria' ? 'Male' : 'Female'}.
          Mood: Spiritual, peaceful, blessed, bright daylight or soft golden hour.
          Style: High quality religious travel photography, 8k resolution.
          Variation: ${idx + 1} (Different angle/pose).
          `;
          
          const parts: any[] = [];
          
          parts.push({
            inlineData: {
              data: userImage.base64!,
              mimeType: userImage.mimeType || 'image/png'
            }
          });

          parts.push({ text: promptText });

          // Map orientation to aspect ratio
          let aspectRatio = '3:4';
          if (orientation === 'landscape') aspectRatio = '4:3';
          if (orientation === 'square') aspectRatio = '1:1';

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: aspectRatio
              }
            }
          });

          let imageUrl = '';
          if (response.candidates && response.candidates[0].content.parts) {
            for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                imageUrl = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
                break;
              }
            }
          }

          if (imageUrl) {
             return {
               id: `umrah-${idx}-${Date.now()}`,
               title: `${locationName} #${idx + 1}`,
               imageUrl: imageUrl,
               description: `${clothing === 'ihram' ? 'Ihram' : 'Busana Muslim'} - ${orientation}`,
               orientation: orientation === 'portrait' ? 'vertical' : 'horizontal'
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleImage(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Umrah generation error:", error);
      alert("Gagal membuat foto Umrah/Haji.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center py-10`}>
      
      <div className="w-full max-w-2xl px-6">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h2 className="text-indigo-500 font-semibold mb-2">Selamat Datang</h2>
          <div className="flex items-center justify-center gap-3">
             <div className="bg-teal-50 p-2 rounded-lg">
                <Landmark className="text-teal-500" size={32} />
             </div>
             <h1 className="text-4xl font-bold text-gray-800">Foto Umrah/Haji</h1>
          </div>
          <p className="text-gray-400 mt-2 text-sm">Abadikan kerinduan Tanah Suci dengan teknologi AI.</p>
        </div>

        {/* Form Container */}
        <div className="space-y-8">
            
            {/* 1. Upload Photo */}
            <div>
               <label className="block text-sm font-bold text-gray-700 mb-3">1. Foto Wajah Anda</label>
               <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
               
               {userImage ? (
                  <div className="relative w-full h-48 rounded-2xl border-2 border-teal-100 bg-teal-50 overflow-hidden group">
                      <img src={userImage.url} alt="User" className="w-full h-full object-contain" />
                      <button 
                        onClick={() => setUserImage(null)}
                        className="absolute top-3 right-3 bg-white text-red-500 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                  </div>
               ) : (
                  <div 
                    onClick={triggerUpload}
                    className="w-full h-48 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-teal-400 hover:bg-teal-50 transition-all group"
                  >
                      <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-teal-100 transition-colors">
                         <User size={28} className="text-gray-400 group-hover:text-teal-500" />
                      </div>
                      <span className="text-gray-500 font-medium group-hover:text-teal-600">Unggah Foto Selfie</span>
                  </div>
               )}
            </div>

            {/* 2. Gender Selection */}
            <div>
               <label className="block text-sm font-bold text-gray-700 mb-3">2. Jenis Kelamin</label>
               <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setGender('pria')}
                    className={`py-3 rounded-xl font-medium transition-all border-2 ${
                        gender === 'pria' 
                        ? 'bg-teal-50 border-teal-400 text-teal-700' 
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                     Pria (Ikhwan)
                  </button>
                  <button 
                    onClick={() => setGender('wanita')}
                    className={`py-3 rounded-xl font-medium transition-all border-2 ${
                        gender === 'wanita' 
                        ? 'bg-teal-50 border-teal-400 text-teal-700' 
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                     Wanita (Akhwat)
                  </button>
               </div>
            </div>

            {/* 3. Clothing Selection */}
            <div>
               <label className="block text-sm font-bold text-gray-700 mb-3">3. Pakaian</label>
               <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={() => setClothing('ihram')}
                    className={`py-3 rounded-xl font-medium transition-all border-2 ${
                        clothing === 'ihram' 
                        ? 'bg-teal-50 border-teal-400 text-teal-700' 
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                     Pakaian Ihram
                  </button>
                  <button 
                    onClick={() => setClothing('muslim')}
                    className={`py-3 rounded-xl font-medium transition-all border-2 ${
                        clothing === 'muslim' 
                        ? 'bg-teal-50 border-teal-400 text-teal-700' 
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}
                  >
                     Busana Muslim/Gamis
                  </button>
               </div>
            </div>

            {/* 4. Location Selection */}
            <div>
               <label className="block text-sm font-bold text-gray-700 mb-3">4. Lokasi Latar Belakang</label>
               <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {LOCATIONS.map((loc) => {
                      const Icon = loc.icon;
                      const isActive = location === loc.id;
                      return (
                          <button
                            key={loc.id}
                            onClick={() => setLocation(loc.id)}
                            className={`p-3 rounded-xl flex flex-col items-center gap-2 text-center transition-all border-2 ${
                                isActive
                                ? 'bg-teal-50 border-teal-400 text-teal-700 shadow-sm'
                                : 'bg-white border-gray-200 text-gray-500 hover:border-teal-200'
                            }`}
                          >
                              <Icon size={20} className={isActive ? 'text-teal-500' : 'text-gray-400'} />
                              <span className="text-xs font-medium">{loc.label}</span>
                          </button>
                      )
                  })}
               </div>
            </div>

            {/* 5. Orientation */}
            <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">5. Ukuran Foto</label>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setOrientation('portrait')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${orientation === 'portrait' ? 'bg-teal-500 text-white border-teal-500' : 'bg-white border-gray-300 text-gray-600'}`}
                    >
                        Potret (3:4)
                    </button>
                    <button 
                        onClick={() => setOrientation('landscape')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${orientation === 'landscape' ? 'bg-teal-500 text-white border-teal-500' : 'bg-white border-gray-300 text-gray-600'}`}
                    >
                        Lanskap (4:3)
                    </button>
                    <button 
                        onClick={() => setOrientation('square')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium border transition-all ${orientation === 'square' ? 'bg-teal-500 text-white border-teal-500' : 'bg-white border-gray-300 text-gray-600'}`}
                    >
                        Kotak (1:1)
                    </button>
                </div>
            </div>

            {/* CTA Button */}
            <div className="mt-8">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !userImage}
                  className="w-full py-4 bg-gradient-to-r from-teal-400 to-teal-600 text-white text-lg font-bold rounded-xl shadow-lg shadow-teal-200 hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                >
                    {isGenerating ? (
                        <>
                          <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                          Sedang Berdoa & Memproses...
                        </>
                    ) : (
                        <>
                          <Wand2 size={22} />
                          Buat Foto Umrah/Haji
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-12 animate-fadeIn">
                <div className="flex items-center justify-center gap-2 mb-6">
                   <MoonStar className="text-teal-500" size={24} />
                   <h3 className="text-2xl font-bold text-gray-800">Hasil Foto Ibadah</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white p-2 rounded-xl shadow-sm hover:shadow-lg transition-all group relative border border-teal-50">
                            <div className="aspect-[3/4] w-full rounded-lg overflow-hidden bg-gray-100">
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="mt-2 px-1">
                                <p className="text-xs font-bold text-gray-700">{res.title}</p>
                            </div>
                            <a 
                                href={res.imageUrl} 
                                download={`umrah-${res.id}.png`}
                                className="absolute top-3 right-3 bg-white/90 text-teal-600 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-teal-50"
                            >
                                <Download size={16} />
                            </a>
                        </div>
                    ))}
                    
                    {isGenerating && results.length < 4 && (
                        [...Array(2)].map((_, i) => (
                            <div key={`loading-${i}`} className="bg-white p-2 rounded-xl shadow-sm border border-teal-50 animate-pulse">
                                <div className="aspect-[3/4] w-full bg-gray-200 rounded-lg mb-2"></div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        )}

      </div>

    </main>
  );
};

export default UmrahHajiStudio;
