
import React, { useState, useRef } from 'react';
import { Upload, PenTool, Image as ImageIcon, X, Download, Wand2, Layout, Grid, Smartphone, PenLine, MousePointer2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface SketchToImageStudioProps {
  isSidebarOpen: boolean;
}

const CATEGORY_ROW_1 = [
  { id: 'logo', label: 'Logo' },
  { id: 'icon', label: 'Ikon' },
  { id: 'ilustrasi', label: 'Ilustrasi' },
  { id: 'batik', label: 'Batik' },
];

const CATEGORY_ROW_2 = [
  { id: 'banner', label: 'Banner / Poster' },
  { id: 'produk', label: 'Foto Produk' },
];

const RATIOS = [
  { id: '1:1', label: '1:1' },
  { id: '4:3', label: '4:3' },
  { id: '16:9', label: '16:9' },
];

const SketchToImageStudio: React.FC<SketchToImageStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [sketchImage, setSketchImage] = useState<ProductImage | null>(null);
  const [category, setCategory] = useState('logo');
  const [instructions, setInstructions] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  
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
      setSketchImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!sketchImage) {
      alert("Mohon unggah gambar sketsa terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 4;

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Transform this sketch into a high-quality finished image.
          Input: A rough sketch/line art.
          Output Task: Colorize, shade, and render the sketch into a final ${category} style.
          Category: ${category}.
          Specific Instructions: ${instructions || 'Make it look professional and polished'}.
          Variation: ${idx + 1}.
          Style: ${category === 'logo' ? 'Vector art, clean lines' : 'Photorealistic or High Quality Digital Art'}.
          `;
          
          const parts: any[] = [];
          
          parts.push({
            inlineData: {
              data: sketchImage.base64!,
              mimeType: sketchImage.mimeType || 'image/png'
            }
          });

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
               id: `sketch-${idx}-${Date.now()}`,
               title: `${category} #${idx + 1}`,
               imageUrl: imageUrl,
               description: instructions || `Rendered from sketch`,
               orientation: aspectRatio === '1:1' ? 'horizontal' : (aspectRatio === '16:9' ? 'horizontal' : 'vertical') // Simplified orientation logic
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
      console.error("Sketch generation error:", error);
      alert("Gagal mengubah sketsa.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center py-10`}>
      
      <div className="w-full max-w-2xl px-6">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h2 className="text-teal-500 font-semibold mb-2">Selamat Datang</h2>
          <div className="flex items-center justify-center gap-3">
             <div className="bg-teal-50 p-3 rounded-xl">
                <PenTool className="text-teal-600" size={28} />
             </div>
             <h1 className="text-3xl font-bold text-gray-900">Ubah Sketsa Jadi Gambar</h1>
          </div>
          <p className="text-gray-400 mt-2 text-sm">Warnai ide kasar Anda menjadi karya seni digital profesional.</p>
        </div>

        <div className="space-y-8">
            
            {/* 1. Upload Section */}
            <div>
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                
                {sketchImage ? (
                    <div className="relative w-full h-64 rounded-2xl border-2 border-teal-100 bg-gray-50 overflow-hidden group">
                        <img src={sketchImage.url} alt="Sketch" className="w-full h-full object-contain p-4" />
                        <button 
                          onClick={() => setSketchImage(null)}
                          className="absolute top-3 right-3 bg-white text-red-500 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50"
                        >
                          <X size={18} />
                        </button>
                    </div>
                ) : (
                    <div 
                      onClick={triggerUpload}
                      className="w-full h-64 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-all group"
                    >
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-teal-100 transition-colors">
                           <PenLine size={32} className="text-gray-400 group-hover:text-teal-500" />
                        </div>
                        <span className="text-gray-600 font-medium group-hover:text-teal-600">Unggah Sketsa Kasar</span>
                        <span className="text-gray-400 text-xs mt-1">Foto kertas atau digital drawing</span>
                    </div>
                )}
            </div>

            {/* 2. Style Selector (Mixed Grid) */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">2. Tujuan Gambar</label>
                <div className="space-y-3">
                    {/* Row 1: 4 items */}
                    <div className="grid grid-cols-4 gap-3">
                        {CATEGORY_ROW_1.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setCategory(cat.id)}
                                className={`py-2.5 px-1 rounded-xl text-xs font-bold transition-all border-2 truncate ${
                                    category === cat.id 
                                    ? 'bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-200' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                    
                    {/* Row 2: 2 items */}
                    <div className="grid grid-cols-2 gap-3">
                        {CATEGORY_ROW_2.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => setCategory(cat.id)}
                                className={`py-3 px-2 rounded-xl text-sm font-bold transition-all border-2 ${
                                    category === cat.id 
                                    ? 'bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-200' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>

                    {/* Row 3: 1 item */}
                    <button
                        onClick={() => setCategory('kustom')}
                        className={`w-full py-3 rounded-xl text-sm font-bold transition-all border-2 ${
                            category === 'kustom' 
                            ? 'bg-teal-500 border-teal-500 text-white shadow-md shadow-teal-200' 
                            : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                    >
                        Gaya Kustom (Tulis Sendiri)
                    </button>
                </div>
            </div>

            {/* 3. Instruction Input */}
            <div className="relative">
                <label className="block text-sm font-bold text-gray-800 mb-3">3. Instruksi Tambahan</label>
                <div className="relative">
                    <input 
                        type="text"
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Contoh: Gunakan warna pastel, buat lebih futuristik..."
                        className="w-full pl-4 pr-12 py-4 rounded-xl border-2 border-gray-200 focus:border-teal-500 focus:ring-0 outline-none text-sm bg-white text-black"
                    />
                    <Wand2 className="absolute right-4 top-4 text-teal-500" size={20} />
                </div>
            </div>

            {/* 4. Ratio Selector */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">4. Ukuran Canvas</label>
                <div className="flex gap-3">
                    {RATIOS.map((r) => (
                        <button
                            key={r.id}
                            onClick={() => setAspectRatio(r.id)}
                            className={`px-5 py-2 rounded-lg text-xs font-bold border-2 transition-all ${
                                aspectRatio === r.id 
                                ? 'bg-teal-50 border-teal-500 text-teal-700' 
                                : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300'
                            }`}
                        >
                            {r.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* CTA Button */}
            <div className="pt-4">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !sketchImage}
                  className="w-full py-4 rounded-xl bg-gradient-to-r from-teal-400 to-teal-600 text-white font-bold text-lg shadow-lg shadow-teal-200/50 hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                >
                    {isGenerating ? (
                        <>
                           <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                           Melukis Sketsa...
                        </>
                    ) : (
                        <>
                           <MousePointer2 size={22} className="fill-white" />
                           Buat 4 Gambar
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-16 animate-fadeIn">
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">Hasil Transformasi</h3>
                <div className="grid grid-cols-2 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white p-2 rounded-xl shadow-lg border border-teal-50 group relative hover:-translate-y-1 transition-transform">
                            <div className={`w-full rounded-lg overflow-hidden bg-gray-100 ${aspectRatio === '16:9' ? 'aspect-video' : (aspectRatio === '4:3' ? 'aspect-[4/3]' : 'aspect-square')}`}>
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                            </div>
                            <div className="mt-2 px-1">
                                <p className="text-xs font-bold text-gray-600 uppercase">{res.title}</p>
                            </div>
                            <a 
                                href={res.imageUrl} 
                                download={`sketch-art-${res.id}.png`}
                                className="absolute top-3 right-3 bg-white text-teal-600 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all hover:bg-teal-50 scale-90 group-hover:scale-100"
                            >
                                <Download size={16} />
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

export default SketchToImageStudio;
