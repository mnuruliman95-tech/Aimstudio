
import React, { useState, useRef } from 'react';
import { Upload, Baby, Calendar, User, Wand2, Download, X, Sparkles, CheckCircle2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface NewBornStudioProps {
  isSidebarOpen: boolean;
}

const NewBornStudio: React.FC<NewBornStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [babyImage, setBabyImage] = useState<ProductImage | null>(null);
  const [gender, setGender] = useState<'boy' | 'girl'>('boy');
  const [babyName, setBabyName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressCount, setProgressCount] = useState(0);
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
      setBabyImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!babyImage) {
      alert("Mohon pilih foto bayi terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);
    setProgressCount(0);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 20;
      const batchSize = 4;
      
      // Define magical themes for newborn photography
      const magicalThemes = [
        "Sleeping on a fluffy cloud in the sky",
        "Curled up in a crescent moon nest",
        "Wrapped in a cocoon hanging from a magical tree",
        "Floating in a basket on a calm starry lake",
        "Dressed as a tiny wizard/fairy in an enchanted forest",
        "Surrounded by soft glowing fireflies",
        "Lying on a bed of giant flower petals",
        "Inside a cozy pumpkin carriage",
        "On a pile of vintage books",
        "With angel wings on a soft white background",
        "In a hot air balloon basket",
        "Underwater mermaid/merman fantasy style",
        "Snowy winter wonderland theme",
        "Autumn leaves and warm cozy knitwear",
        "Spring garden with butterflies",
        "Royal prince/princess crown theme",
        "Pilot aviator theme with clouds",
        "Safari jungle theme with plush animals",
        "Vintage rustic wooden crate setup",
        "Minimalist pure white high-key style"
      ];

      const generateSingleImage = async (idx: number) => {
        try {
          const theme = magicalThemes[idx % magicalThemes.length];
          
          let promptText = `Create a professional, magical newborn photography art.
          Subject: The baby from the provided image. Maintain facial features but apply the newborn artistic style (sleeping, peaceful).
          Theme: ${theme}.
          Gender Context: ${gender === 'boy' ? 'Baby Boy colors (Blues, Greens, Neutrals)' : 'Baby Girl colors (Pinks, Purples, Pastels)'}.
          Style: Anne Geddes style, high quality, soft lighting, dreamy atmosphere, 8k resolution.
          `;
          
          if (babyName) promptText += ` Context: The photo celebrates baby "${babyName}".`;

          const parts: any[] = [];
          
          // Baby Image
          parts.push({
            inlineData: {
              data: babyImage.base64!,
              mimeType: babyImage.mimeType || 'image/png'
            }
          });

          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '1:1' // Square is classic for newborn art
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
               id: `newborn-${idx}-${Date.now()}`,
               title: `Magic #${idx + 1}`,
               imageUrl: imageUrl,
               description: theme,
               orientation: 'horizontal' // Square actually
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
      console.error("Newborn generation error:", error);
      alert("Gagal membuat foto ajaib. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-gray-100 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} pb-20`}>
      <div className="max-w-5xl mx-auto px-4 py-10">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h3 className="text-blue-500 font-semibold text-sm uppercase tracking-wide">Selamat Datang</h3>
          <h1 className="text-4xl font-bold text-gray-900 mt-1">Editor Foto Bayi Ajaib</h1>
          <p className="text-gray-500 mt-2">Ubah foto bayi Anda menjadi karya seni magis dalam hitungan detik.</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-200">
           <div className="grid grid-cols-1 lg:grid-cols-2">
              
              {/* Kolom Kiri: Preview & Upload */}
              <div className="p-8 bg-gray-50 border-r border-gray-100 flex flex-col">
                  <h3 className="font-bold text-gray-700 mb-4">Area Pratinjau</h3>
                  
                  <div className="flex-1 bg-gray-200 rounded-xl flex items-center justify-center overflow-hidden relative aspect-square mb-6 border-2 border-dashed border-gray-300">
                      {babyImage ? (
                          <>
                            <img src={babyImage.url} alt="Baby" className="w-full h-full object-contain" />
                            <button 
                                onClick={() => setBabyImage(null)}
                                className="absolute top-3 right-3 bg-white p-2 rounded-full shadow-md hover:bg-red-50 text-red-500"
                            >
                                <X size={20} />
                            </button>
                          </>
                      ) : (
                          <div className="text-center text-gray-400">
                              <Baby size={64} className="mx-auto mb-3 opacity-50" />
                              <p className="font-medium">Pratinjau Gambar</p>
                              <p className="text-xs mt-1">Belum ada foto dipilih</p>
                          </div>
                      )}
                  </div>

                  <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                  
                  <button 
                    onClick={triggerUpload}
                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-200"
                  >
                      <Upload size={20} />
                      {babyImage ? "Ganti Foto Bayi" : "Pilih Foto Bayi"}
                  </button>
              </div>

              {/* Kolom Kanan: Formulir */}
              <div className="p-8 flex flex-col">
                  <div className="space-y-8 flex-1">
                      
                      {/* Input 1: Gender */}
                      <div>
                          <label className="block text-sm font-bold text-gray-800 mb-3">1. Pilih Gender</label>
                          <div className="grid grid-cols-2 gap-4">
                              <div 
                                onClick={() => setGender('boy')}
                                className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${
                                    gender === 'boy' 
                                    ? 'border-blue-500 bg-blue-50' 
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                              >
                                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                      gender === 'boy' ? 'border-blue-500' : 'border-gray-300'
                                  }`}>
                                      {gender === 'boy' && <div className="w-2.5 h-2.5 bg-blue-500 rounded-full"></div>}
                                  </div>
                                  <span className={`font-medium ${gender === 'boy' ? 'text-blue-700' : 'text-gray-600'}`}>Laki-laki</span>
                              </div>

                              <div 
                                onClick={() => setGender('girl')}
                                className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${
                                    gender === 'girl' 
                                    ? 'border-pink-500 bg-pink-50' 
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                              >
                                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                                      gender === 'girl' ? 'border-pink-500' : 'border-gray-300'
                                  }`}>
                                      {gender === 'girl' && <div className="w-2.5 h-2.5 bg-pink-500 rounded-full"></div>}
                                  </div>
                                  <span className={`font-medium ${gender === 'girl' ? 'text-pink-700' : 'text-gray-600'}`}>Perempuan</span>
                              </div>
                          </div>
                      </div>

                      {/* Input 2: Nama */}
                      <div>
                          <label className="block text-sm font-bold text-gray-800 mb-3">2. Nama Bayi <span className="font-normal text-gray-400 text-xs">(Opsional)</span></label>
                          <div className="relative">
                              <User className="absolute left-4 top-3.5 text-gray-400" size={18} />
                              <input 
                                type="text" 
                                value={babyName}
                                onChange={(e) => setBabyName(e.target.value)}
                                placeholder="Contoh: Budi"
                                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white text-black"
                              />
                          </div>
                      </div>

                      {/* Input 3: Tanggal */}
                      <div>
                          <label className="block text-sm font-bold text-gray-800 mb-3">3. Tanggal Lahir <span className="font-normal text-gray-400 text-xs">(Opsional)</span></label>
                          <div className="relative">
                              <input 
                                type="date" 
                                value={birthDate}
                                onChange={(e) => setBirthDate(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-600 focus:ring-2 focus:ring-blue-500 outline-none"
                              />
                          </div>
                      </div>

                      {/* Info Text */}
                      <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100">
                          <h4 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-1">
                              <Sparkles size={16} className="text-yellow-500" />
                              4. Mulai Keajaiban!
                          </h4>
                          <p className="text-xs text-gray-500">
                              AI akan memproses foto bayi Anda menjadi 20 variasi tema magis seperti dongeng, alam, dan fantasi.
                          </p>
                      </div>

                  </div>

                  {/* CTA Button */}
                  <div className="mt-8">
                      <button 
                        onClick={handleGenerate}
                        disabled={isGenerating || !babyImage}
                        className="w-full py-4 bg-green-500 hover:bg-green-600 text-white font-bold rounded-xl transition-all shadow-lg shadow-green-200 hover:shadow-xl transform hover:-translate-y-1 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                      >
                          {isGenerating ? (
                              <>
                                <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                                Memproses ({progressCount}/20)...
                              </>
                          ) : (
                              <>
                                <Wand2 size={20} />
                                Generate 20 Foto Ajaib
                              </>
                          )}
                      </button>
                  </div>
              </div>
           </div>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-16 animate-fadeIn">
                <h2 className="text-2xl font-bold text-center text-gray-900 mb-8">Hasil Foto Ajaib</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white p-2 rounded-xl shadow-sm hover:shadow-md transition-all group relative">
                            <div className="aspect-square w-full rounded-lg overflow-hidden bg-gray-100">
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="mt-2 px-1">
                                <p className="text-[10px] font-medium text-gray-500 truncate">{res.description}</p>
                            </div>
                            <a 
                                href={res.imageUrl} 
                                download={`magic-baby-${res.id}.png`}
                                className="absolute top-3 right-3 bg-white/90 text-green-600 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Download size={16} />
                            </a>
                        </div>
                    ))}
                    
                    {/* Loading placeholders if still generating */}
                    {isGenerating && results.length < 20 && (
                        [...Array(4)].map((_, i) => (
                            <div key={`loading-${i}`} className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 animate-pulse">
                                <div className="aspect-square w-full bg-gray-200 rounded-lg mb-2"></div>
                                <div className="h-3 w-3/4 bg-gray-200 rounded"></div>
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

export default NewBornStudio;
