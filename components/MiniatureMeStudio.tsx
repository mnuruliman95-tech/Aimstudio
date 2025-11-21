
import React, { useState, useRef } from 'react';
import { Upload, User, Image as ImageIcon, X, Download, Wand2, Smartphone, Grid, Sparkles, Rocket } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface MiniatureMeStudioProps {
  isSidebarOpen: boolean;
}

const MiniatureMeStudio: React.FC<MiniatureMeStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [userImage, setUserImage] = useState<ProductImage | null>(null);
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  const [customPrompt, setCustomPrompt] = useState("");
  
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
      alert("Mohon unggah fotomu terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 6;

      const generateSingleMini = async (idx: number) => {
        try {
          let promptText = `Create a 3D Miniature / Chibi character.
          Subject: The person from the uploaded photo. Capture their key features (hair, glasses, clothing style) but stylized as a cute miniature.
          Style: 3D Clay Render, Isometric view, plastic/toy texture, soft studio lighting, cute proportions (big head, small body).
          Variation: ${idx + 1} - Different pose or slight outfit variation.
          Custom Detail: ${customPrompt || "Standard cute 3D avatar style"}.
          Background: Clean, solid soft pastel color or simple 3D platform.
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
               id: `mini-${idx}-${Date.now()}`,
               title: `Miniature #${idx + 1}`,
               imageUrl: imageUrl,
               description: customPrompt || "3D Clay Style",
               orientation: orientation
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleMini(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Miniature generation error:", error);
      alert("Gagal membuat miniatur.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center py-10 relative overflow-hidden`}>
      
      {/* Dotted Grid Background */}
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#ddd6fe 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

      <div className="w-full max-w-3xl px-6 relative z-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-violet-500 font-semibold text-sm tracking-widest uppercase mb-1">Selamat Datang</h2>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">Miniature Me</h1>
          <p className="text-gray-500 text-sm">Ubah foto selfie kamu menjadi karakter 3D miniatur yang menggemaskan.</p>
        </div>

        {/* Preview Area (Top) */}
        <div className={`w-full mb-8 transition-all duration-500 ${results.length > 0 ? 'bg-transparent' : 'bg-violet-50 rounded-3xl border-2 border-violet-100 min-h-[300px] flex flex-col items-center justify-center'}`}>
           {results.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {results.map((res) => (
                      <div key={res.id} className="bg-white p-2 rounded-2xl shadow-lg shadow-violet-100 border border-violet-50 group relative hover:-translate-y-1 transition-transform">
                          <div className={`w-full rounded-xl overflow-hidden bg-gray-100 ${orientation === 'horizontal' ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}>
                              <img src={res.imageUrl} alt="Result" className="w-full h-full object-cover" />
                          </div>
                          <a 
                            href={res.imageUrl} 
                            download={`mini-${res.id}.png`}
                            className="absolute bottom-4 right-4 bg-white text-violet-600 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-violet-50"
                          >
                              <Download size={16} />
                          </a>
                      </div>
                  ))}
              </div>
           ) : (
             isGenerating ? (
                <div className="flex flex-col items-center text-violet-400">
                    <div className="w-16 h-16 border-4 border-violet-200 border-t-violet-500 rounded-full animate-spin mb-4"></div>
                    <p className="text-sm font-bold animate-pulse">Sedang Mencetak Miniatur...</p>
                </div>
             ) : (
                <div className="text-center text-violet-300">
                    <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                        <Rocket size={32} className="text-violet-400" />
                    </div>
                    <p className="text-lg font-bold text-violet-400">20 Pilihan miniatur AI akan muncul di sini</p>
                    <p className="text-xs mt-2 opacity-70 max-w-xs mx-auto">Hasil generasi akan ditampilkan di area ini dengan resolusi tinggi.</p>
                </div>
             )
           )}
        </div>

        {/* Form Input (Card Style) */}
        <div className="bg-white rounded-3xl shadow-xl shadow-violet-100 border border-violet-50 p-8">
            <div className="space-y-8">
                
                {/* 1. Upload */}
                <div>
                   <label className="block text-sm font-bold text-gray-800 mb-3">1. Unggah Fotomu <span className="text-red-500">*</span></label>
                   <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                   
                   {userImage ? (
                      <div className="relative w-full h-40 rounded-2xl border-2 border-violet-100 bg-violet-50 overflow-hidden group">
                          <img src={userImage.url} alt="User" className="w-full h-full object-contain" />
                          <button onClick={(e) => { e.stopPropagation(); setUserImage(null); }} className="absolute top-3 right-3 bg-white text-red-500 p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                              <X size={16} />
                          </button>
                      </div>
                   ) : (
                      <div 
                        onClick={triggerUpload}
                        className="w-full h-32 border-2 border-dashed border-violet-200 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-violet-50 transition-colors group"
                      >
                          <div className="w-10 h-10 bg-violet-100 rounded-full flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                              <User size={20} className="text-violet-500" />
                          </div>
                          <span className="text-violet-600 font-medium text-sm">Klik atau seret fotomu ke sini</span>
                      </div>
                   )}
                </div>

                {/* 2. Orientation */}
                <div>
                   <label className="block text-sm font-bold text-gray-800 mb-3">2. Pilih Orientasi Foto</label>
                   <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => setOrientation('horizontal')}
                        className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all border ${
                            orientation === 'horizontal' 
                            ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-200' 
                            : 'bg-white text-gray-500 border-gray-200 hover:border-violet-200 hover:text-violet-500'
                        }`}
                      >
                          <Grid size={16} /> Horizontal
                      </button>
                      <button 
                        onClick={() => setOrientation('vertical')}
                        className={`py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all border ${
                            orientation === 'vertical' 
                            ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-200' 
                            : 'bg-white text-gray-500 border-gray-200 hover:border-violet-200 hover:text-violet-500'
                        }`}
                      >
                          <Smartphone size={16} /> Vertikal
                      </button>
                   </div>
                </div>

                {/* 3. Custom Prompt */}
                <div>
                   <label className="block text-sm font-bold text-gray-800 mb-3">3. Tulis Prompt Manual <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
                   <div className="relative">
                       <textarea 
                           value={customPrompt}
                           onChange={(e) => setCustomPrompt(e.target.value)}
                           placeholder="Contoh: cute chibi style, ultra realistic, 8k, wearing a spacesuit..."
                           className="w-full p-4 rounded-2xl border border-gray-200 bg-gray-50 text-sm focus:ring-2 focus:ring-violet-500 focus:border-transparent outline-none resize-none h-24"
                       />
                       <Sparkles className="absolute right-4 bottom-4 text-violet-300" size={16} />
                   </div>
                </div>

                {/* Action Button */}
                <div>
                    <button 
                      onClick={handleGenerate}
                      disabled={isGenerating || !userImage}
                      className="w-full py-4 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-lg shadow-xl shadow-violet-300/50 transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                    >
                        {isGenerating ? (
                            <>
                               <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                               Generating...
                            </>
                        ) : (
                            <>
                               <Wand2 size={20} />
                               Generate 6 Miniatur
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>

      </div>
    </main>
  );
};

export default MiniatureMeStudio;
