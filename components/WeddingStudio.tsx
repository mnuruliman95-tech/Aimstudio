
import React, { useState, useRef } from 'react';
import { Upload, User, Heart, Wand2, Image as ImageIcon, X, Download } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface WeddingStudioProps {
  isSidebarOpen: boolean;
}

const WeddingStudio: React.FC<WeddingStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [manImage, setManImage] = useState<ProductImage | null>(null);
  const [womanImage, setWomanImage] = useState<ProductImage | null>(null);
  const [theme, setTheme] = useState("");
  const [photoType, setPhotoType] = useState<'wedding' | 'prewedding'>('wedding');
  const [orientation, setOrientation] = useState<'vertical' | 'horizontal'>('vertical');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressCount, setProgressCount] = useState(0);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const manInputRef = useRef<HTMLInputElement>(null);
  const womanInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerManUpload = () => manInputRef.current?.click();
  const triggerWomanUpload = () => womanInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'man' | 'woman') => {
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

      if (type === 'man') setManImage(newImage);
      else setWomanImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!manImage || !womanImage) {
      alert("Mohon unggah foto Pria dan Wanita.");
      return;
    }

    setIsGenerating(true);
    setResults([]);
    setProgressCount(0);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 20;
      const batchSize = 4;

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Create a romantic, high-quality ${photoType} photography shot.
          Subjects: A couple.
          Groom/Man: Use the face/features from the uploaded MAN photo.
          Bride/Woman: Use the face/features from the uploaded WOMAN photo.
          Outfit: ${photoType === 'wedding' ? 'Traditional or modern Wedding attire (Suit & Gown)' : 'Casual but stylish Pre-wedding attire'}.
          Theme: ${theme || 'Romantic, dreamy, soft lighting, elegant'}.
          Setting: Beautiful wedding venue or scenic outdoor location.
          Style: Photorealistic, cinematic lighting, 8k resolution.
          Pose: Couple interacting lovingly (holding hands, looking at each other, embracing). Variation #${idx + 1}.
          `;

          const parts: any[] = [];
          
          // Man Image
          parts.push({
            inlineData: {
              data: manImage.base64!,
              mimeType: manImage.mimeType || 'image/png'
            }
          });

          // Woman Image
          parts.push({
            inlineData: {
              data: womanImage.base64!,
              mimeType: womanImage.mimeType || 'image/png'
            }
          });

          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: orientation === 'vertical' ? '9:16' : '16:9'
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
               id: `wedding-${idx}-${Date.now()}`,
               title: `${photoType === 'wedding' ? 'Wedding' : 'Pre-wedding'} #${idx + 1}`,
               imageUrl: imageUrl,
               description: theme || 'Romantic Moment',
               orientation: orientation
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Batch processing
      let completed = 0;
      for (let i = 0; i < totalGenerations; i += batchSize) {
         const batchPromises = [];
         for (let j = 0; j < batchSize && i + j < totalGenerations; j++) {
             batchPromises.push(generateSingleImage(i + j));
         }
         
         const batchResults = await Promise.all(batchPromises);
         const validResults = batchResults.filter((r): r is GeneratedResult => r !== null);
         
         setResults(prev => [...prev, ...validResults]);
         completed += batchPromises.length;
         setProgressCount(Math.min(completed, totalGenerations));
      }

    } catch (error) {
      console.error("Wedding generation error:", error);
      alert("Gagal membuat foto wedding.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-[#FFF0F5] font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} pb-20`}>
      
      <div className="max-w-2xl mx-auto px-6 py-10">
        
        {/* Header Luar */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-500 mb-1">Selamat Datang</h1>
          <p className="text-gray-400 text-sm">Semua kebutuhan kreasi foto AI Anda dalam satu tempat</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-lg p-8 border border-white/50">
          
          {/* Judul Dalam Kartu */}
          <div className="text-center mb-10">
            <h2 className="font-cursive text-4xl md:text-5xl text-pink-600 mb-3 drop-shadow-sm">
              Wedding & Pre-wedding Photo Generator
            </h2>
            <p className="text-gray-500 font-medium italic">
              Ciptakan momen impian Anda dengan AI
            </p>
          </div>

          {/* Bagian Upload (Grid 2 Kolom) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            
            {/* Kolom Pria */}
            <div className="flex flex-col items-center">
               <label className="text-sm font-bold text-gray-700 mb-3 block w-full text-left">Foto Pria</label>
               <input type="file" accept="image/*" ref={manInputRef} className="hidden" onChange={(e) => handleUpload(e, 'man')} />
               
               {manImage ? (
                  <div className="w-full aspect-[3/4] rounded-xl bg-blue-50 border-2 border-blue-200 overflow-hidden relative group mb-3">
                      <img src={manImage.url} alt="Man" className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setManImage(null)}
                        className="absolute top-2 right-2 bg-white/90 text-red-500 p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                  </div>
               ) : (
                  <div className="w-full aspect-[3/4] rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center bg-gray-50 mb-3">
                      <User size={48} className="text-gray-300 mb-2" />
                      <span className="text-gray-400 text-xs">Foto Wajah Pria</span>
                  </div>
               )}
               
               <button 
                  onClick={triggerManUpload}
                  className="w-full py-3 rounded-xl bg-[#4285F4] hover:bg-blue-600 text-white font-semibold transition-colors shadow-md shadow-blue-200 flex items-center justify-center gap-2"
               >
                  <Upload size={18} /> Unggah Foto
               </button>
            </div>

            {/* Kolom Wanita */}
            <div className="flex flex-col items-center">
               <label className="text-sm font-bold text-gray-700 mb-3 block w-full text-left">Foto Wanita</label>
               <input type="file" accept="image/*" ref={womanInputRef} className="hidden" onChange={(e) => handleUpload(e, 'woman')} />
               
               {womanImage ? (
                  <div className="w-full aspect-[3/4] rounded-xl bg-pink-50 border-2 border-pink-200 overflow-hidden relative group mb-3">
                      <img src={womanImage.url} alt="Woman" className="w-full h-full object-cover" />
                      <button 
                        onClick={() => setWomanImage(null)}
                        className="absolute top-2 right-2 bg-white/90 text-red-500 p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                  </div>
               ) : (
                  <div className="w-full aspect-[3/4] rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center bg-gray-50 mb-3">
                      <User size={48} className="text-gray-300 mb-2" />
                      <span className="text-gray-400 text-xs">Foto Wajah Wanita</span>
                  </div>
               )}
               
               <button 
                  onClick={triggerWomanUpload}
                  className="w-full py-3 rounded-xl bg-[#E91E63] hover:bg-pink-600 text-white font-semibold transition-colors shadow-md shadow-pink-200 flex items-center justify-center gap-2"
               >
                  <Upload size={18} /> Unggah Foto
               </button>
            </div>

          </div>

          {/* Form Input: Tema */}
          <div className="mb-6">
             <label className="text-sm font-bold text-gray-700 mb-2 block">Tema Foto <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
             <input 
                type="text" 
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="Contoh: Sunset di Pantai, Adat Jawa Modern, Minimalis Korea..."
                className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 text-gray-800 focus:ring-2 focus:ring-pink-300 focus:border-transparent outline-none placeholder-gray-400"
             />
          </div>

          {/* Radio Buttons Groups */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
             
             {/* Jenis Foto */}
             <div>
                <label className="text-sm font-bold text-gray-700 mb-3 block">Jenis Foto</label>
                <div className="flex gap-4">
                   <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${photoType === 'wedding' ? 'border-[#E91E63]' : 'border-gray-300'}`}>
                         {photoType === 'wedding' && <div className="w-2.5 h-2.5 bg-[#E91E63] rounded-full"></div>}
                      </div>
                      <input type="radio" checked={photoType === 'wedding'} onChange={() => setPhotoType('wedding')} className="hidden" />
                      <span className={`${photoType === 'wedding' ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>Wedding</span>
                   </label>

                   <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${photoType === 'prewedding' ? 'border-[#E91E63]' : 'border-gray-300'}`}>
                         {photoType === 'prewedding' && <div className="w-2.5 h-2.5 bg-[#E91E63] rounded-full"></div>}
                      </div>
                      <input type="radio" checked={photoType === 'prewedding'} onChange={() => setPhotoType('prewedding')} className="hidden" />
                      <span className={`${photoType === 'prewedding' ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>Pre-wedding</span>
                   </label>
                </div>
             </div>

             {/* Ukuran Foto */}
             <div>
                <label className="text-sm font-bold text-gray-700 mb-3 block">Ukuran Foto</label>
                <div className="flex gap-4">
                   <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${orientation === 'vertical' ? 'border-[#E91E63]' : 'border-gray-300'}`}>
                         {orientation === 'vertical' && <div className="w-2.5 h-2.5 bg-[#E91E63] rounded-full"></div>}
                      </div>
                      <input type="radio" checked={orientation === 'vertical'} onChange={() => setOrientation('vertical')} className="hidden" />
                      <span className={`${orientation === 'vertical' ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>Vertikal (9:16)</span>
                   </label>

                   <label className="flex items-center gap-2 cursor-pointer group">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${orientation === 'horizontal' ? 'border-[#E91E63]' : 'border-gray-300'}`}>
                         {orientation === 'horizontal' && <div className="w-2.5 h-2.5 bg-[#E91E63] rounded-full"></div>}
                      </div>
                      <input type="radio" checked={orientation === 'horizontal'} onChange={() => setOrientation('horizontal')} className="hidden" />
                      <span className={`${orientation === 'horizontal' ? 'text-gray-800 font-medium' : 'text-gray-500'}`}>Horizontal (16:9)</span>
                   </label>
                </div>
             </div>

          </div>

          {/* Tombol Aksi */}
          <button 
            onClick={handleGenerate}
            disabled={isGenerating || !manImage || !womanImage}
            className="w-full py-5 rounded-2xl bg-gradient-to-r from-[#FF4081] to-[#F50057] text-white text-lg font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
          >
             {isGenerating ? (
               <>
                 <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                 Generate 20 Foto ({progressCount}/20)...
               </>
             ) : (
               <>
                 <Heart fill="white" size={20} />
                 = Generate 20 Foto =
               </>
             )}
          </button>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-12 animate-fadeIn">
                <h3 className="text-2xl font-bold text-center text-gray-800 mb-2 font-cursive">Hasil {photoType === 'wedding' ? 'Wedding' : 'Pre-wedding'}</h3>
                <p className="text-center text-gray-400 mb-8 text-sm">Klik tombol download untuk menyimpan momen indah ini.</p>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white p-2 rounded-xl shadow-sm hover:shadow-lg transition-all group relative border border-pink-100">
                            <div className={`w-full rounded-lg overflow-hidden bg-gray-100 ${orientation === 'vertical' ? 'aspect-[9/16]' : 'aspect-video'}`}>
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            <a 
                                href={res.imageUrl} 
                                download={`wedding-${res.id}.png`}
                                className="absolute bottom-4 right-4 bg-white text-[#E91E63] p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-pink-50"
                            >
                                <Download size={16} />
                            </a>
                        </div>
                    ))}
                    
                    {isGenerating && results.length < 20 && (
                        [...Array(4)].map((_, i) => (
                            <div key={`loading-${i}`} className="bg-white p-2 rounded-xl shadow-sm border border-pink-50 animate-pulse">
                                <div className={`w-full bg-gray-200 rounded-lg ${orientation === 'vertical' ? 'aspect-[9/16]' : 'aspect-video'}`}></div>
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

export default WeddingStudio;
