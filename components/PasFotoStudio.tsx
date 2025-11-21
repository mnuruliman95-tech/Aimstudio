
import React, { useState, useRef } from 'react';
import { Upload, User, Image as ImageIcon, X, Download, Wand2, UserSquare2, Check } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface PasFotoStudioProps {
  isSidebarOpen: boolean;
}

const BACKGROUND_COLORS = [
  { id: 'merah', label: 'Merah', hex: '#db0000', class: 'bg-red-600' },
  { id: 'biru', label: 'Biru', hex: '#0056b3', class: 'bg-blue-600' },
  { id: 'putih', label: 'Putih', hex: '#ffffff', class: 'bg-white border border-gray-200' },
  { id: 'abu', label: 'Abu-abu', hex: '#808080', class: 'bg-gray-500' },
];

const OUTFITS = [
  { id: 'jas_dasi', label: 'Jas + Dasi (Pria)' },
  { id: 'blazer', label: 'Blazer (Wanita)' },
  { id: 'kemeja', label: 'Kemeja Putih' },
  { id: 'sekolah', label: 'Seragam Sekolah' },
];

const SIZES = [
  { id: '2x3', label: '2x3 cm', ratio: '2:3' },
  { id: '3x4', label: '3x4 cm', ratio: '3:4' },
  { id: '4x6', label: '4x6 cm', ratio: '2:3' }, // 4x6 is same ratio as 2x3 roughly (2:3)
];

const PasFotoStudio: React.FC<PasFotoStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [userImage, setUserImage] = useState<ProductImage | null>(null);
  const [bgColor, setBgColor] = useState(BACKGROUND_COLORS[0]);
  const [outfit, setOutfit] = useState(OUTFITS[0]);
  const [size, setSize] = useState(SIZES[1]); // Default 3x4
  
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
      alert("Mohon unggah foto wajah terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 4; // Generate a sheet of 4 options

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Create a professional ID/Passport photo (Pas Foto).
          Subject: The person from the uploaded photo. Maintain facial features and identity strictly.
          Action: Replace background with a solid ${bgColor.label} color (Hex Code: ${bgColor.hex}).
          Outfit: Change clothing to ${outfit.label}. Ensure it looks formal, fitted, and high quality.
          Style: ID Photo, flat lighting, front-facing, neutral expression, sharp focus.
          Variation: ${idx + 1}.
          `;
          
          const parts: any[] = [];
          
          parts.push({
            inlineData: {
              data: userImage.base64!,
              mimeType: userImage.mimeType || 'image/png'
            }
          });

          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '3:4' // Standard ID ratio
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
               id: `pasfoto-${idx}-${Date.now()}`,
               title: `Pas Foto ${size.label} #${idx + 1}`,
               imageUrl: imageUrl,
               description: `${outfit.label} - Background ${bgColor.label}`,
               orientation: 'vertical'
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
      console.error("Pas Foto generation error:", error);
      alert("Gagal membuat pas foto.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} py-10 flex flex-col items-center`}>
      
      <div className="w-full max-w-3xl px-6">
        
        {/* Header */}
        <div className="mb-10">
          <h2 className="text-blue-600 font-semibold mb-1">Selamat Datang</h2>
          <div className="flex items-center gap-3">
             <UserSquare2 size={36} className="text-gray-800" />
             <h1 className="text-4xl font-bold text-gray-900">Pas Foto Warna</h1>
          </div>
          <p className="text-gray-500 mt-2 text-sm max-w-lg">
            Buat pas foto formal profesional untuk ijazah, KTP, visa, atau buku nikah. Ganti background dan pakaian otomatis dengan AI.
          </p>
        </div>

        <div className="space-y-8">
            
            {/* 1. Upload Section */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">1. Upload Foto</label>
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                
                {userImage ? (
                    <div className="w-full max-w-xs h-64 rounded-xl border border-gray-200 overflow-hidden relative group bg-gray-50">
                        <img src={userImage.url} alt="User" className="w-full h-full object-contain" />
                        <button 
                          onClick={() => setUserImage(null)}
                          className="absolute top-2 right-2 bg-white text-red-500 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={16} />
                        </button>
                    </div>
                ) : (
                    <div 
                      onClick={triggerUpload}
                      className="w-full max-w-md h-40 border-2 border-dashed border-gray-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-teal-500 hover:bg-teal-50/30 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-2 group-hover:bg-teal-100 transition-colors">
                            <User size={24} className="text-gray-400 group-hover:text-teal-600" />
                        </div>
                        <span className="text-gray-500 font-medium text-sm group-hover:text-teal-700">Klik atau seret foto close-up</span>
                    </div>
                )}
            </div>

            {/* 2. Background Color Selection */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">2. Pilih Warna Background</label>
                <div className="flex flex-wrap gap-3">
                    {BACKGROUND_COLORS.map((bg) => {
                        const isActive = bgColor.id === bg.id;
                        return (
                            <button
                                key={bg.id}
                                onClick={() => setBgColor(bg)}
                                className={`px-4 py-2 rounded-lg border transition-all flex items-center gap-2 text-sm font-medium ${
                                    isActive 
                                    ? 'border-teal-500 bg-teal-50 text-teal-700' 
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                <div className={`w-4 h-4 rounded-full shadow-sm ${bg.class}`}></div>
                                {bg.label}
                                {isActive && <Check size={14} className="text-teal-600 ml-1" />}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* 3. Clothing Mode */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">3. Mode Pakaian Otomatis</label>
                <div className="flex flex-wrap gap-3">
                    {OUTFITS.map((item) => {
                        const isActive = outfit.id === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setOutfit(item)}
                                className={`px-5 py-2.5 rounded-lg border transition-all text-sm font-medium ${
                                    isActive 
                                    ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm' 
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                {item.label}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* 4. Size Selection */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">4. Ukuran Output</label>
                <div className="flex flex-wrap gap-3">
                    {SIZES.map((item) => {
                        const isActive = size.id === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => setSize(item)}
                                className={`w-24 py-2.5 rounded-lg border transition-all text-sm font-medium text-center ${
                                    isActive 
                                    ? 'border-teal-500 bg-teal-50 text-teal-700 shadow-sm' 
                                    : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                                }`}
                            >
                                {item.label}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* CTA Button */}
            <div className="pt-4">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !userImage}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-teal-400 to-teal-600 text-white font-bold shadow-lg hover:shadow-xl hover:shadow-teal-200/50 transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                >
                    {isGenerating ? (
                        <>
                           <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                           Memproses Foto...
                        </>
                    ) : (
                        <>
                           <Wand2 size={20} />
                           Buat Pas Foto
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-12 pt-10 border-t border-gray-100 animate-fadeIn">
                <h3 className="text-xl font-bold text-gray-800 mb-6">Hasil Pas Foto</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {results.map((res) => (
                        <div key={res.id} className="flex flex-col items-center group">
                            <div className="bg-white p-2 rounded-xl shadow-md border border-gray-100 relative hover:shadow-xl transition-all duration-300">
                                <div className="aspect-[3/4] w-40 rounded overflow-hidden bg-gray-50">
                                    <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                                </div>
                                <a 
                                    href={res.imageUrl} 
                                    download={`pasfoto-${res.id}.png`}
                                    className="absolute -bottom-3 -right-3 bg-teal-500 text-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-teal-600 scale-0 group-hover:scale-100"
                                >
                                    <Download size={16} />
                                </a>
                            </div>
                            <p className="mt-3 text-xs font-medium text-gray-500">{res.title}</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </main>
  );
};

export default PasFotoStudio;
