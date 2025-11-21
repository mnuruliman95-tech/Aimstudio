import React, { useState, useRef } from 'react';
import { Plus, Image as ImageIcon, X, Download, Wand2, Users, Check, Grid, Smartphone, User } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface FamilyPhotoStudioProps {
  isSidebarOpen: boolean;
}

const THEME_GROUPS = [
  {
    title: "Tema Keluarga Populer",
    items: ['Pantai', 'Piknik di Taman', 'Gunung', 'Ruang Tamu', 'Halaman Belakang', 'Pusat Kota', 'Studio Foto', 'Ibadah Haji/Umroh', 'Dapur']
  },
  {
    title: "Tema Laga & Fantasi",
    items: ['Gaya Mafia', 'Gaya Yakuza', 'Agen Rahasia', 'Pejuang Abad Pertengahan', 'Prajurit Romawi', 'Bajak Laut', 'Zombi Apocalypse', 'Ksatria Fantasi', 'Robot Futuristik', 'Pahlawan Super']
  },
  {
    title: "Tema Hits Lainnya",
    items: ['Cyberpunk', 'Detektif Noir', 'Petualang', 'Astronot', 'Raja dan Ratu', 'Vampir Aristokrat', 'Steampunk', 'Pembalap F1', 'Bintang Rock', 'Ninja', 'Tema Acak']
  }
];

const FamilyPhotoStudio: React.FC<FamilyPhotoStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [familyImages, setFamilyImages] = useState<ProductImage[]>([]);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [selectedTheme, setSelectedTheme] = useState('Studio Foto');
  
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
    if (event.target.files && event.target.files.length > 0) {
      const newImages: ProductImage[] = [];
      for (let i = 0; i < event.target.files.length; i++) {
        const file = event.target.files[i];
        const base64 = await fileToBase64(file);
        newImages.push({
          id: Math.random().toString(36).substr(2, 9),
          url: URL.createObjectURL(file),
          name: file.name,
          base64: base64,
          mimeType: file.type
        });
      }
      setFamilyImages(prev => [...prev, ...newImages]);
    }
  };

  const removeImage = (id: string) => {
    setFamilyImages(prev => prev.filter(img => img.id !== id));
  };

  const handleGenerate = async () => {
    if (familyImages.length === 0) {
      alert("Mohon unggah foto anggota keluarga terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 6;

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Create a realistic family group photo.
          Subject: Combine the people from the uploaded images into a single cohesive group photo. 
          Theme: ${selectedTheme}.
          Orientation: ${orientation}.
          Style: High quality photorealistic, consistent lighting, natural interactions between family members.
          Variation: ${idx + 1} - Make unique poses and arrangements for each shot.
          `;
          
          const parts: any[] = [];
          
          // Add all uploaded images
          familyImages.forEach(img => {
             parts.push({
                inlineData: {
                  data: img.base64!,
                  mimeType: img.mimeType || 'image/png'
                }
             });
          });

          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: orientation === 'portrait' ? '3:4' : '4:3'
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
               id: `family-${idx}-${Date.now()}`,
               title: `${selectedTheme} #${idx + 1}`,
               imageUrl: imageUrl,
               description: `Family photo in ${selectedTheme} style`,
               orientation: orientation === 'portrait' ? 'vertical' : 'horizontal'
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Parallel generation (limit concurrency slightly if needed, but 6 is usually fine)
      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleImage(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Family generation error:", error);
      alert("Gagal membuat foto keluarga.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-gray-50 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} pb-20`}>
      <div className="max-w-3xl mx-auto px-6 py-8">
        
        {/* 2. Header (Outside Card) */}
        <div className="text-center mb-6">
           <h3 className="text-sky-500 font-medium text-sm mb-1">Selamat Datang</h3>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            
            {/* Header (Inside Card) */}
            <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-teal-700 flex items-center justify-center gap-2">
                   <Users size={24} />
                   Family Photo Generator
                </h1>
                <p className="text-gray-400 text-sm mt-2">Gabungkan foto individu menjadi momen keluarga yang indah.</p>
            </div>

            {/* 3. Bagian Upload */}
            <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Upload Foto Anggota Keluarga</label>
                <input 
                    type="file" 
                    multiple 
                    accept="image/*" 
                    ref={fileInputRef} 
                    className="hidden" 
                    onChange={handleUpload} 
                />
                
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                    {/* Render uploaded images */}
                    {familyImages.map((img) => (
                        <div key={img.id} className="aspect-square relative rounded-xl overflow-hidden border border-gray-200 group bg-gray-50">
                            <img src={img.url} alt="Family Member" className="w-full h-full object-cover" />
                            <button 
                                onClick={() => removeImage(img.id)}
                                className="absolute top-1 right-1 bg-red-500 text-white p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ))}

                    {/* Placeholder Boxes (always show at least 2 empty ones initially if no images, or just the add button) */}
                    {familyImages.length === 0 && (
                        <>
                            <div className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center bg-gray-50 text-gray-400">
                                <User size={20} className="mb-1 opacity-50" />
                                <span className="text-[10px] font-medium">Foto 1</span>
                            </div>
                             <div className="aspect-square border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center bg-gray-50 text-gray-400">
                                <User size={20} className="mb-1 opacity-50" />
                                <span className="text-[10px] font-medium">Foto 2</span>
                            </div>
                        </>
                    )}

                    {/* Add Button (Green Box) */}
                    <button 
                        onClick={triggerUpload}
                        className="aspect-square bg-green-100 rounded-xl flex flex-col items-center justify-center hover:bg-green-200 transition-colors border border-green-200 group"
                    >
                        <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm mb-1 group-hover:scale-110 transition-transform">
                             <Plus size={18} className="text-green-600" />
                        </div>
                        <span className="text-[10px] font-bold text-green-700">Tambah</span>
                    </button>
                </div>
            </div>

            {/* 4. Pilihan Orientasi */}
            <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Pilih Orientasi</label>
                <div className="flex gap-3">
                    <button 
                        onClick={() => setOrientation('portrait')}
                        className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                            orientation === 'portrait' 
                            ? 'bg-green-500 text-white shadow-md shadow-green-200' 
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                    >
                        <Smartphone size={16} /> Potret
                    </button>
                    <button 
                        onClick={() => setOrientation('landscape')}
                        className={`px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                            orientation === 'landscape' 
                            ? 'bg-green-500 text-white shadow-md shadow-green-200' 
                            : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                        }`}
                    >
                        <Grid size={16} /> Lanskap
                    </button>
                </div>
            </div>

            {/* 5. Pilihan Tema (Chips) */}
            <div className="mb-10">
                <label className="block text-sm font-semibold text-gray-700 mb-4">Pilih Tema Foto</label>
                
                <div className="space-y-6">
                    {THEME_GROUPS.map((group, idx) => (
                        <div key={idx}>
                            <h4 className="text-xs font-bold text-gray-400 text-center uppercase tracking-wider mb-3">{group.title}</h4>
                            <div className="flex flex-wrap justify-center gap-2">
                                {group.items.map((item) => {
                                    const isActive = selectedTheme === item;
                                    return (
                                        <button
                                            key={item}
                                            onClick={() => setSelectedTheme(item)}
                                            className={`px-4 py-2 rounded-full text-sm transition-all border ${
                                                isActive
                                                ? 'bg-green-100 border-green-300 text-green-800 font-semibold shadow-sm'
                                                : 'bg-gray-50 border-gray-100 text-gray-600 hover:bg-gray-100'
                                            }`}
                                        >
                                            {item}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 6. Tombol Aksi (CTA) */}
            <div className="flex justify-center">
                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || familyImages.length === 0}
                    className="px-10 py-4 rounded-full bg-slate-800 text-white font-bold shadow-lg hover:bg-slate-900 hover:shadow-xl transition-all transform hover:-translate-y-1 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center gap-3"
                >
                    {isGenerating ? (
                        <>
                           <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                           Sedang Memproses...
                        </>
                    ) : (
                        <>
                           <Wand2 size={20} />
                           Buat 6 Foto Keluarga
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-12 animate-fadeIn">
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">Hasil Foto Keluarga</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 group relative hover:-translate-y-1 transition-transform duration-300">
                            <div className={`w-full rounded-lg overflow-hidden bg-gray-100 ${orientation === 'portrait' ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}>
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="mt-2 px-1">
                                <p className="text-xs font-bold text-gray-700">{res.title}</p>
                            </div>
                            <a 
                                href={res.imageUrl} 
                                download={`family-${res.id}.png`}
                                className="absolute top-3 right-3 bg-white/90 text-green-600 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Download size={14} />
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

export default FamilyPhotoStudio;