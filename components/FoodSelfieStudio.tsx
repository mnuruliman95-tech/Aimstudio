import React, { useState, useRef } from 'react';
import { Upload, Utensils, Image as ImageIcon, Camera, Home, Palmtree, Sparkles, Ban, Wand2, X, Download, Grid, Smartphone, ChefHat } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface FoodSelfieStudioProps {
  isSidebarOpen: boolean;
}

const THEME_OPTIONS = [
  { id: 'restaurant', label: 'Restoran', icon: ChefHat },
  { id: 'studio', label: 'Studio', icon: Camera },
  { id: 'thematic', label: 'Tematik', icon: Sparkles },
  { id: 'home', label: 'Rumahan', icon: Home },
  { id: 'picnic', label: 'Piknik', icon: Palmtree },
  { id: 'none', label: 'Tanpa Tema', icon: Ban },
];

const FoodSelfieStudio: React.FC<FoodSelfieStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [foodImage, setFoodImage] = useState<ProductImage | null>(null);
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [selectedTheme, setSelectedTheme] = useState('restaurant');
  const [refImage, setRefImage] = useState<ProductImage | null>(null);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const foodInputRef = useRef<HTMLInputElement>(null);
  const refInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerFoodUpload = () => foodInputRef.current?.click();
  const triggerRefUpload = () => refInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'food' | 'ref') => {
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

      if (type === 'food') setFoodImage(newImage);
      else setRefImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!foodImage) {
      alert("Mohon unggah foto makanan terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]); // Reset results to show placeholder/loading state if desired, or keep previous. Here we reset to match prompt flow.

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 6;
      
      const generateSingleImage = async (idx: number) => {
        try {
          // Construct Prompt
          let promptText = `Transform this food photo into a high-end professional food photography shot.
          Subject: The food from the uploaded image. Make it look appetizing, fresh, and perfectly plated.
          Orientation: ${orientation}.
          `;

          // Theme logic
          if (selectedTheme !== 'none') {
             const themeObj = THEME_OPTIONS.find(t => t.id === selectedTheme);
             promptText += `Theme/Setting: ${themeObj?.label} style. `;
             
             if (selectedTheme === 'restaurant') promptText += "Atmosphere of a fine dining or cozy restaurant with blurred background elements.";
             if (selectedTheme === 'studio') promptText += "Clean, neutral background, professional studio lighting, focus on texture.";
             if (selectedTheme === 'home') promptText += "Warm, cozy, homemade vibe with kitchen elements in background.";
             if (selectedTheme === 'picnic') promptText += "Natural daylight, outdoors, on a picnic blanket or wooden table.";
             if (selectedTheme === 'thematic') promptText += "Creative and artistic presentation with complementary props.";
          } else {
             promptText += "Keep the background simple and focus entirely on the food.";
          }

          // Reference Image logic
          if (refImage) {
             promptText += "Composition: Use the provided reference image for composition and plating arrangement style.";
          } else {
             // Variation logic for batch
             const angles = ["Top-down (Flat Lay)", "45-degree angle", "Side view (Eye level)", "Close-up macro", "Wide shot with props", "Artistic angle"];
             promptText += `Angle/Variation: ${angles[idx % angles.length]}.`;
          }

          const parts: any[] = [];
          
          // 1. Food Image
          parts.push({
            inlineData: {
              data: foodImage.base64!,
              mimeType: foodImage.mimeType || 'image/png'
            }
          });

          // 2. Reference Image (if any)
          if (refImage?.base64) {
             parts.push({
              inlineData: {
                data: refImage.base64!,
                mimeType: refImage.mimeType || 'image/png'
              }
            });
          }

          // 3. Text Prompt
          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: orientation === 'horizontal' ? '4:3' : '3:4'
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
               id: `food-${idx}-${Date.now()}`,
               title: `Food Selfie ${idx + 1}`,
               imageUrl: imageUrl,
               description: `${selectedTheme} - ${orientation}`,
               orientation: orientation
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Parallel generation
      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleImage(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Food generation error:", error);
      alert("Gagal membuat Food Selfie. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-slate-50 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
      {/* Dotted Pattern Background Overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.4]" style={{ backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
      
      <div className="max-w-md mx-auto px-4 py-8 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-6">
          <h2 className="text-sky-500 font-semibold text-sm tracking-wide uppercase">Selamat Datang</h2>
          <h1 className="text-blue-900 text-3xl font-bold mt-1">Food Selfie</h1>
          <p className="text-gray-500 text-xs mt-2">Ubah foto makanan biasa menjadi profesional dalam hitungan detik.</p>
        </div>

        {/* Preview Area (Top) */}
        <div className={`w-full mb-6 transition-all duration-500 ${results.length > 0 ? 'bg-transparent' : 'bg-blue-50 rounded-xl border-2 border-blue-100 min-h-[250px] flex flex-col items-center justify-center'}`}>
           {results.length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                  {results.map((res) => (
                      <div key={res.id} className="bg-white p-1.5 rounded-xl shadow-sm border border-gray-100 group relative">
                          <div className={`w-full rounded-lg overflow-hidden bg-gray-200 ${orientation === 'horizontal' ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}>
                              <img src={res.imageUrl} alt="Result" className="w-full h-full object-cover" />
                          </div>
                          <a 
                            href={res.imageUrl} 
                            download={`food-${res.id}.png`}
                            className="absolute bottom-3 right-3 bg-white text-blue-600 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                              <Download size={14} />
                          </a>
                      </div>
                  ))}
              </div>
           ) : (
             isGenerating ? (
                <div className="flex flex-col items-center text-blue-400">
                    <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mb-3"></div>
                    <p className="text-sm font-medium animate-pulse">Sedang meracik foto...</p>
                </div>
             ) : (
                <div className="text-center text-blue-300">
                    <ImageIcon size={48} className="mx-auto mb-3 opacity-50" />
                    <p className="text-sm font-medium">6 Pilihan gambar AI akan muncul di sini</p>
                    <p className="text-xs mt-1 opacity-70">( Hasil preview )</p>
                </div>
             )
           )}
        </div>

        {/* Form Container */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
           <div className="p-5 space-y-6">
              
              {/* Step 1: Upload */}
              <div>
                 <label className="block text-sm font-bold text-blue-900 mb-3">1. Unggah Foto Makanan <span className="text-red-500">*</span></label>
                 <input type="file" accept="image/*" ref={foodInputRef} className="hidden" onChange={(e) => handleUpload(e, 'food')} />
                 
                 {foodImage ? (
                    <div className="relative w-full h-32 bg-gray-50 rounded-lg border border-blue-200 overflow-hidden group">
                        <img src={foodImage.url} alt="Food" className="w-full h-full object-cover" />
                        <button onClick={(e) => { e.stopPropagation(); setFoodImage(null); }} className="absolute top-2 right-2 bg-white text-red-500 p-1 rounded shadow-sm">
                            <X size={14} />
                        </button>
                    </div>
                 ) : (
                    <div onClick={triggerFoodUpload} className="w-full h-24 border-2 border-dashed border-blue-200 rounded-lg bg-blue-50/30 flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50 transition-colors">
                        <Utensils size={20} className="text-blue-400 mb-1" />
                        <span className="text-xs text-blue-400 font-medium">Klik untuk upload foto</span>
                    </div>
                 )}
              </div>

              {/* Step 2: Orientation */}
              <div>
                  <label className="block text-sm font-bold text-blue-900 mb-3">2. Pilih Orientasi Foto</label>
                  <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setOrientation('horizontal')}
                        className={`py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                            orientation === 'horizontal' 
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                            : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                          <Grid size={16} className="rotate-90" /> Horizontal
                      </button>
                      <button 
                        onClick={() => setOrientation('vertical')}
                        className={`py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
                            orientation === 'vertical' 
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200' 
                            : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                          <Smartphone size={16} /> Vertikal
                      </button>
                  </div>
              </div>

              {/* Step 3: Theme */}
              <div>
                  <label className="block text-sm font-bold text-blue-900 mb-3">3. Pilih Tema <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
                  <div className="grid grid-cols-3 gap-2">
                      {THEME_OPTIONS.map((theme) => {
                          const Icon = theme.icon;
                          const isActive = selectedTheme === theme.id;
                          return (
                              <button
                                key={theme.id}
                                onClick={() => setSelectedTheme(theme.id)}
                                className={`p-2 rounded-lg flex flex-col items-center gap-1 transition-all border ${
                                    isActive 
                                    ? 'bg-blue-50 border-blue-200 text-blue-700' 
                                    : 'bg-white border-gray-100 text-gray-500 hover:bg-gray-50'
                                }`}
                              >
                                  <Icon size={18} className={isActive ? 'text-blue-500' : 'text-gray-400'} />
                                  <span className="text-[10px] font-medium">{theme.label}</span>
                              </button>
                          )
                      })}
                  </div>
              </div>

              {/* Step 4: Reference */}
              <div>
                 <label className="block text-sm font-bold text-blue-900 mb-3">4. Referensi Komposisi <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
                 <input type="file" accept="image/*" ref={refInputRef} className="hidden" onChange={(e) => handleUpload(e, 'ref')} />
                 
                 {refImage ? (
                    <div className="flex items-center gap-3 bg-gray-50 p-2 rounded-lg border border-gray-200">
                        <img src={refImage.url} alt="Ref" className="w-10 h-10 rounded object-cover" />
                        <span className="text-xs text-gray-600 flex-1 truncate">{refImage.name}</span>
                        <button onClick={() => setRefImage(null)} className="text-gray-400 hover:text-red-500"><X size={14}/></button>
                    </div>
                 ) : (
                    <div onClick={triggerRefUpload} className="w-full py-3 border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 text-gray-400 hover:text-gray-600 transition-colors">
                        <ImageIcon size={16} />
                        <span className="text-xs font-medium">Upload referensi gaya plating</span>
                    </div>
                 )}
              </div>

           </div>

           {/* Action Button */}
           <div className="p-5 pt-0">
               <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !foodImage}
                  className="w-full py-3.5 rounded-xl bg-indigo-400 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-200/50 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
               >
                   {isGenerating ? (
                       <span className="text-sm">Sedang Generate...</span>
                   ) : (
                       <>
                        <Wand2 size={18} />
                        <span className="text-sm">Generate 6 Gambar</span>
                       </>
                   )}
               </button>
           </div>
        </div>

      </div>
    </main>
  );
};

export default FoodSelfieStudio;