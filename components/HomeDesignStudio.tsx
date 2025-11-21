
import React, { useState, useRef } from 'react';
import { Upload, Home, Image as ImageIcon, X, Download, Wand2, Layout, Sofa, Plus, AlertCircle, ArrowRight, Trees, Check } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface HomeDesignStudioProps {
  isSidebarOpen: boolean;
}

const RATIOS = [
  { id: '1:1', label: '1:1 (Kotak)' },
  { id: '4:3', label: '4:3 (Standar)' },
  { id: '16:9', label: '16:9 (Lebar)' },
];

const EXTERIOR_STYLES = [
  "Modern Minimalist", 
  "Taman Hijau (Garden)", 
  "Industrial", 
  "Klasik Eropa", 
  "Tropis Modern", 
  "Scandinavia", 
  "American Classic", 
  "Japandi (Japan-Scandi)"
];

const HomeDesignStudio: React.FC<HomeDesignStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [roomImage, setRoomImage] = useState<ProductImage | null>(null);
  const [furnitureRef, setFurnitureRef] = useState<ProductImage | null>(null);
  
  const [mode, setMode] = useState<'interior' | 'exterior'>('interior');
  const [furnitureStyle, setFurnitureStyle] = useState("");
  const [exteriorStyle, setExteriorStyle] = useState(EXTERIOR_STYLES[0]);
  const [instructions, setInstructions] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const roomInputRef = useRef<HTMLInputElement>(null);
  const furnitureInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerRoomUpload = () => roomInputRef.current?.click();
  const triggerFurnitureUpload = () => furnitureInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'room' | 'furniture') => {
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

      if (type === 'room') setRoomImage(newImage);
      else setFurnitureRef(newImage);
    }
  };

  const handleModeSwitch = (newMode: 'interior' | 'exterior') => {
      setMode(newMode);
      // Reset or set defaults based on mode
      if (newMode === 'exterior') {
          setAspectRatio('16:9'); // Default landscape for exterior
      } else {
          setAspectRatio('1:1'); // Default square for interior
      }
  };

  const handleGenerate = async () => {
    if (!roomImage) {
      alert("Mohon unggah foto ruangan atau rumah terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 4;

      const generateSingleDesign = async (idx: number) => {
        try {
          const selectedStyle = mode === 'interior' ? (furnitureStyle || 'Modern Minimalist') : exteriorStyle;
          
          let promptText = `Redesign this ${mode === 'interior' ? 'room interior' : 'house exterior'}.
          Task: Keep the structural layout (walls, windows, ceiling/roof/main shape) exactly the same, but change the style, materials, and details.
          Mode: ${mode === 'interior' ? 'Interior Design' : 'Exterior Architecture'}.
          Style: ${selectedStyle}.
          Specific Instructions: ${instructions || 'Make it look high-end and professional'}.
          Variation: ${idx + 1}.
          Quality: Photorealistic, 8k render, architectural visualization.
          `;
          
          const parts: any[] = [];
          
          // Room Image
          parts.push({
            inlineData: {
              data: roomImage.base64!,
              mimeType: roomImage.mimeType || 'image/png'
            }
          });

          // Furniture Ref (Optional - Interior only)
          if (mode === 'interior' && furnitureRef?.base64) {
             parts.push({
              inlineData: {
                data: furnitureRef.base64!,
                mimeType: furnitureRef.mimeType || 'image/png'
              }
            });
            promptText += " Reference: Incorporate the style/color/texture from the provided reference image.";
          }

          parts.push({ text: promptText });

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
               id: `design-${idx}-${Date.now()}`,
               title: `ReDesain #${idx + 1}`,
               imageUrl: imageUrl,
               description: `${mode === 'interior' ? 'Interior' : 'Exterior'} - ${selectedStyle}`,
               orientation: aspectRatio === '16:9' ? 'horizontal' : 'vertical'
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Parallel generation
      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleDesign(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Design generation error:", error);
      alert("Gagal mendesain ulang.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center py-8`}>
      
      <div className="w-full max-w-3xl px-6">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-3 bg-teal-50 rounded-2xl">
                <Home size={32} className="text-teal-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 tracking-tight">ReDesain Rumah</h1>
          </div>
          
          {/* Toggle Interior/Exterior */}
          <div className="inline-flex bg-gray-100 p-1 rounded-xl shadow-inner">
              <button 
                onClick={() => handleModeSwitch('interior')}
                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${
                    mode === 'interior' 
                    ? 'bg-white text-teal-700 shadow-sm border border-gray-100' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                  Interior
              </button>
              <button 
                onClick={() => handleModeSwitch('exterior')}
                className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                    mode === 'exterior' 
                    ? 'bg-white text-teal-700 shadow-sm border border-teal-100' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                  Exterior
                  <span className="px-1.5 py-0.5 bg-red-500 text-white text-[9px] rounded uppercase tracking-wider">New</span>
              </button>
          </div>
        </div>

        {/* Info Box */}
        <div className="mb-8 bg-teal-50 border border-teal-100 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle size={20} className="text-teal-600 shrink-0 mt-0.5" />
            <div>
                <h4 className="text-sm font-bold text-teal-800">AI Architect Assistant</h4>
                <p className="text-xs text-teal-700 mt-1 leading-relaxed">
                    {mode === 'interior' 
                        ? "Unggah foto ruangan kosong atau yang sudah ada. AI akan mendesain ulang interior sesuai gaya yang Anda inginkan."
                        : "Unggah foto tampak depan rumah. AI akan merenovasi fasad/eksterior bangunan dengan gaya arsitektur baru."
                    }
                </p>
            </div>
        </div>

        {/* Form Container */}
        <div className="space-y-8">
            
            {/* 1. Upload Room */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">
                    {mode === 'interior' ? "1. Unggah Foto Ruangan" : "1. Unggah Foto Luar Rumah"}
                </label>
                <input type="file" accept="image/*" ref={roomInputRef} className="hidden" onChange={(e) => handleUpload(e, 'room')} />
                
                {roomImage ? (
                    <div className="relative w-full h-64 rounded-2xl border border-gray-200 overflow-hidden group bg-gray-50 shadow-sm">
                        <img src={roomImage.url} alt="Room" className="w-full h-full object-cover" />
                        <button 
                            onClick={() => setRoomImage(null)}
                            className="absolute top-3 right-3 bg-white text-red-500 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                        >
                            <X size={18} />
                        </button>
                    </div>
                ) : (
                    <div 
                        onClick={triggerRoomUpload}
                        className="w-full h-64 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-all group"
                    >
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <ImageIcon size={32} className="text-gray-400 group-hover:text-teal-500" />
                        </div>
                        <span className="text-gray-600 font-medium">
                            {mode === 'interior' ? "Klik untuk unggah foto ruangan" : "Klik untuk unggah tampak depan rumah"}
                        </span>
                        <span className="text-gray-400 text-xs mt-1">JPG, PNG (Max 10MB)</span>
                    </div>
                )}
            </div>

            {/* 2. Style Selection (Conditional Layout) */}
            {mode === 'interior' ? (
                /* INTERIOR MODE: Split Input & Ref */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                            <Sofa size={16} className="text-teal-600" />
                            2. Gaya Interior
                        </label>
                        <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 focus-within:ring-2 focus-within:ring-teal-500 focus-within:border-transparent transition-all">
                            <input 
                                type="text"
                                value={furnitureStyle}
                                onChange={(e) => setFurnitureStyle(e.target.value)}
                                className="w-full bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                                placeholder="Cth: Sofa kulit coklat, meja kayu..."
                            />
                        </div>
                        <p className="text-[10px] text-gray-400 mt-1.5 ml-1">Jelaskan gaya furnitur</p>
                    </div>

                    <div>
                        <label className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                            <Plus size={16} className="text-teal-600" />
                            Referensi (Opsional)
                        </label>
                        <input type="file" accept="image/*" ref={furnitureInputRef} className="hidden" onChange={(e) => handleUpload(e, 'furniture')} />
                        {furnitureRef ? (
                             <div className="bg-white rounded-xl p-2 border border-gray-200 flex items-center gap-3 shadow-sm">
                                 <img src={furnitureRef.url} alt="Ref" className="w-10 h-10 rounded-lg object-cover" />
                                 <span className="text-xs text-gray-600 flex-1 truncate">{furnitureRef.name}</span>
                                 <button onClick={() => setFurnitureRef(null)} className="text-gray-400 hover:text-red-500"><X size={16} /></button>
                             </div>
                        ) : (
                            <button 
                                onClick={triggerFurnitureUpload}
                                className="w-full py-3 px-4 bg-white border border-gray-300 border-dashed rounded-xl text-sm font-medium text-gray-500 hover:border-teal-400 hover:text-teal-600 transition-all flex items-center justify-center gap-2"
                            >
                                <Plus size={16} />
                                Unggah Furnitur
                            </button>
                        )}
                    </div>
                </div>
            ) : (
                /* EXTERIOR MODE: Style Grid */
                <div>
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-800 mb-3">
                        <Trees size={16} className="text-teal-600" />
                        2. Pilih Gaya Renovasi
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {EXTERIOR_STYLES.map((style) => {
                            const isActive = exteriorStyle === style;
                            return (
                                <button
                                    key={style}
                                    onClick={() => setExteriorStyle(style)}
                                    className={`p-3 rounded-xl text-xs font-bold transition-all border-2 text-center relative ${
                                        isActive 
                                        ? 'bg-teal-50 border-teal-400 text-teal-700 shadow-sm' 
                                        : 'bg-white border-gray-100 text-gray-500 hover:border-gray-200 hover:bg-gray-50'
                                    }`}
                                >
                                    {style}
                                    {isActive && (
                                        <div className="absolute top-1 right-1 w-2 h-2 bg-teal-500 rounded-full"></div>
                                    )}
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}

            {/* Instructions & Aspect Ratio */}
            <div>
                 <div className="flex justify-between items-end mb-3">
                    <label className="text-sm font-bold text-gray-800">Instruksi Tambahan</label>
                    <div className="flex bg-gray-100 rounded-lg p-1 gap-1">
                        {RATIOS.map(r => (
                            <button
                                key={r.id}
                                onClick={() => setAspectRatio(r.id)}
                                className={`px-3 py-1 rounded-md text-[10px] font-bold transition-all ${
                                    aspectRatio === r.id 
                                    ? 'bg-white text-teal-700 shadow-sm' 
                                    : 'text-gray-400 hover:text-gray-600'
                                }`}
                            >
                                {r.id}
                            </button>
                        ))}
                    </div>
                 </div>
                 <textarea 
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="Tambahkan detail khusus, misal: 'Ganti cat dinding menjadi putih' atau 'Tambahkan pagar kayu minimalis'..."
                    className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none resize-none h-24"
                 />
            </div>

            {/* CTA Button */}
            <div className="pt-4">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !roomImage}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-teal-400 to-teal-600 text-white font-bold text-lg shadow-lg shadow-teal-200/50 hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                >
                    {isGenerating ? (
                        <>
                           <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                           {mode === 'interior' ? 'Mendesain Interior...' : 'Merancang Eksterior...'}
                        </>
                    ) : (
                        <>
                           <Wand2 size={22} />
                           {mode === 'interior' ? 'Desain Ruangan' : 'Redesain Rumah'}
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-16 animate-fadeIn">
                <div className="flex items-center justify-center gap-3 mb-8">
                    <Layout size={24} className="text-teal-600" />
                    <h3 className="text-2xl font-bold text-gray-800">Hasil Desain {mode === 'interior' ? 'Interior' : 'Eksterior'}</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {results.map((res) => (
                        <div key={res.id} className="group relative bg-white p-3 rounded-2xl shadow-lg hover:shadow-xl transition-all border border-gray-100">
                            <div className={`w-full rounded-xl overflow-hidden bg-gray-100 ${aspectRatio === '16:9' ? 'aspect-video' : (aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-square')}`}>
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            
                            <div className="mt-3 flex justify-between items-center px-1">
                                <span className="text-xs font-bold text-gray-600 uppercase tracking-wide">{res.title}</span>
                                <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-1 rounded-full">{res.description}</span>
                            </div>

                            <a 
                                href={res.imageUrl} 
                                download={`design-${res.id}.png`}
                                className="absolute top-5 right-5 bg-white/90 text-teal-600 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all hover:bg-teal-50 scale-90 group-hover:scale-100"
                            >
                                <Download size={18} />
                            </a>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </main>
  );
};

export default HomeDesignStudio;
