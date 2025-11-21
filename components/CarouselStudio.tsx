
import React, { useState, useRef } from 'react';
import { Upload, Package, AlignLeft, AlignCenter, AlignRight, Type, Palette, X, Download, Wand2, Layers, FileText, ToggleLeft, ToggleRight, Check } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface CarouselStudioProps {
  isSidebarOpen: boolean;
}

const SLIDE_COUNTS = [3, 5, 7];
const RATIOS = [
  { id: '1:1', label: 'Kotak (1:1)' },
  { id: '4:5', label: 'Potret (4:5)' },
  { id: '9:16', label: 'Story (9:16)' },
];
const STYLES = ["Minimalist", "Bold & Loud", "Luxury", "Playful", "Tech/Modern"];
const FONTS = ["Sans Serif", "Serif", "Display", "Handwritten"];
const ALIGNMENTS = [
  { id: 'left', icon: AlignLeft },
  { id: 'center', icon: AlignCenter },
  { id: 'right', icon: AlignRight },
];
const COLORS = [
  { id: 'auto', label: 'Auto (AI)', class: 'bg-gray-100 text-gray-600 border-gray-200' },
  { id: 'black', label: 'Hitam', class: 'bg-gray-900 text-white border-gray-900' },
  { id: 'gold', label: 'Emas / Kuning', class: 'bg-yellow-400 text-black border-yellow-400' },
  { id: 'white', label: 'Putih', class: 'bg-white text-gray-900 border-gray-200' },
];

const CarouselStudio: React.FC<CarouselStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [productImage, setProductImage] = useState<ProductImage | null>(null);
  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  
  const [slideCount, setSlideCount] = useState(5);
  const [aspectRatio, setAspectRatio] = useState("4:5");
  const [style, setStyle] = useState(STYLES[0]);
  
  const [useAiScript, setUseAiScript] = useState(true);
  const [scriptType, setScriptType] = useState("Showcase"); // Showcase, Educational, Storytelling
  
  const [alignment, setAlignment] = useState('left');
  const [font, setFont] = useState(FONTS[0]);
  const [colorTheme, setColorTheme] = useState(COLORS[0]); // Default Auto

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
      setProductImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!productImage) {
      alert("Mohon unggah foto produk terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Create promises for each slide
      const generateSlide = async (idx: number) => {
        try {
          let slideRole = "Body Content";
          if (idx === 0) slideRole = "Hook / Title Slide";
          else if (idx === slideCount - 1) slideRole = "Call to Action / Outro";

          let promptText = `Create a social media carousel slide image.
          Product: ${productName}.
          Context: Slide ${idx + 1} of ${slideCount}. Role: ${slideRole}.
          Style: ${style}.
          Layout: Product photography with space for text overlay. Text Alignment: ${alignment}.
          Color Theme: ${colorTheme.id === 'auto' ? 'Match product colors' : colorTheme.label}.
          Typography Style: ${font}.
          Script/Content Goal: ${useAiScript ? `Visuals supporting a ${scriptType} narrative` : 'Showcase the product clearly'}.
          Specifics: ${description}.
          `;
          
          const parts: any[] = [];
          
          parts.push({
            inlineData: {
              data: productImage.base64!,
              mimeType: productImage.mimeType || 'image/png'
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
               id: `slide-${idx}-${Date.now()}`,
               title: `Slide ${idx + 1}`,
               imageUrl: imageUrl,
               description: slideRole,
               orientation: aspectRatio === '9:16' ? 'vertical' : (aspectRatio === '4:5' ? 'vertical' : 'horizontal')
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Generate concurrently (limit batch size for safety if needed, but 5 is usually okay)
      const promises = Array.from({ length: slideCount }).map((_, i) => generateSlide(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Carousel generation error:", error);
      alert("Gagal membuat carousel.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center py-8`}>
      
      <div className="w-full max-w-2xl px-6">
        
        {/* Header */}
        <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Bikin Carousel Produk</h1>
            
            {/* Info Banner */}
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 flex items-start gap-3">
                <div className="bg-green-100 p-1.5 rounded-full">
                    <Layers size={16} className="text-green-600" />
                </div>
                <div>
                    <h4 className="text-sm font-bold text-green-800">Carousel Builder AI</h4>
                    <p className="text-xs text-green-700 mt-1">
                        Buat urutan slide Instagram/TikTok yang kohesif secara visual. AI akan menata layout produk dan ruang teks secara otomatis.
                    </p>
                </div>
            </div>
        </div>

        {/* Form Container */}
        <div className="space-y-8">
            
            {/* 1. Upload Section */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">1. Foto Produk Utama</label>
                <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                
                {productImage ? (
                    <div className="flex items-center gap-4 p-4 rounded-2xl border border-gray-200 bg-gray-50">
                        <div className="w-20 h-20 bg-white rounded-xl overflow-hidden border border-gray-200 shrink-0 relative group">
                             <img src={productImage.url} alt="Product" className="w-full h-full object-cover" />
                             <button onClick={() => setProductImage(null)} className="absolute inset-0 bg-black/40 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                <X size={20} />
                             </button>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-800 truncate">{productImage.name}</p>
                            <p className="text-xs text-gray-500">Siap diproses</p>
                        </div>
                        <button onClick={triggerUpload} className="text-xs font-bold text-teal-600 hover:underline">Ganti</button>
                    </div>
                ) : (
                    <div 
                        onClick={triggerUpload}
                        className="w-full h-32 border-2 border-dashed border-gray-300 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-teal-400 hover:bg-teal-50/30 transition-all group"
                    >
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mb-3 group-hover:bg-teal-100 transition-colors">
                            <Package size={24} className="text-gray-400 group-hover:text-teal-600" />
                        </div>
                        <span className="text-gray-500 font-medium text-sm group-hover:text-teal-600">Klik untuk unggah foto produk</span>
                    </div>
                )}
            </div>

            {/* 2. Product Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-bold text-gray-800 mb-2">Nama Produk</label>
                    <input 
                        type="text" 
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none text-sm transition-all"
                        placeholder="Contoh: Serum Wajah Glowing"
                    />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-800 mb-2">Deskripsi Singkat</label>
                    <input 
                        type="text" 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full p-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none text-sm transition-all"
                        placeholder="Manfaat utama, bahan, dll..."
                    />
                </div>
            </div>

            {/* 3. Settings (Slide Count, Ratio, Style) */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">3. Pengaturan Carousel</label>
                <div className="space-y-4 bg-gray-50 p-4 rounded-2xl border border-gray-200">
                    
                    {/* Slide Count */}
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-600">Jumlah Slide</span>
                        <div className="flex bg-white rounded-lg p-1 shadow-sm">
                            {SLIDE_COUNTS.map(num => (
                                <button
                                    key={num}
                                    onClick={() => setSlideCount(num)}
                                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${
                                        slideCount === num 
                                        ? 'bg-teal-500 text-white shadow-sm' 
                                        : 'text-gray-500 hover:bg-gray-100'
                                    }`}
                                >
                                    {num}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="h-px bg-gray-200"></div>

                    {/* Aspect Ratio */}
                    <div className="flex items-center justify-between">
                         <span className="text-sm font-medium text-gray-600">Rasio Gambar</span>
                         <select 
                            value={aspectRatio}
                            onChange={(e) => setAspectRatio(e.target.value)}
                            className="text-xs font-bold bg-white border border-gray-200 text-gray-700 py-1.5 px-3 rounded-lg outline-none focus:border-teal-500"
                         >
                             {RATIOS.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                         </select>
                    </div>
                </div>
            </div>

            {/* 4. Text Section (Toggle) */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                        <FileText size={16} className="text-teal-600" />
                        4. Naskah & Konten
                    </label>
                    <button 
                        onClick={() => setUseAiScript(!useAiScript)}
                        className="text-teal-600 transition-colors"
                    >
                        {useAiScript ? <ToggleRight size={28} className="fill-current" /> : <ToggleLeft size={28} className="text-gray-300" />}
                    </button>
                </div>

                {useAiScript && (
                    <div className="grid grid-cols-3 gap-2 animate-fadeIn">
                        {['Showcase', 'Edukasi', 'Storytelling'].map(type => (
                            <button
                                key={type}
                                onClick={() => setScriptType(type)}
                                className={`py-2 rounded-lg text-xs font-bold border transition-all ${
                                    scriptType === type 
                                    ? 'bg-teal-50 border-teal-500 text-teal-700' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                                }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* 5. Styling Section (Alignment, Color) */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-3">5. Gaya & Warna</label>
                <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-4">
                    
                    {/* Alignment */}
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-gray-500 uppercase w-16">Posisi Teks</span>
                        <div className="flex gap-2">
                            {ALIGNMENTS.map(align => {
                                const Icon = align.icon;
                                return (
                                    <button
                                        key={align.id}
                                        onClick={() => setAlignment(align.id)}
                                        className={`p-2 rounded-lg border transition-all ${
                                            alignment === align.id 
                                            ? 'bg-white border-teal-500 text-teal-600 shadow-sm' 
                                            : 'bg-transparent border-transparent text-gray-400 hover:bg-white hover:border-gray-200'
                                        }`}
                                    >
                                        <Icon size={18} />
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    {/* Color Swatches (Unique UI) */}
                    <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-gray-500 uppercase w-16">Warna Utama</span>
                        <div className="flex flex-wrap gap-3">
                            {COLORS.map(col => (
                                <button
                                    key={col.id}
                                    onClick={() => setColorTheme(col)}
                                    className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all flex items-center gap-2 ${col.class} ${
                                        colorTheme.id === col.id ? 'ring-2 ring-offset-2 ring-teal-500' : 'hover:opacity-80'
                                    }`}
                                >
                                    {col.label}
                                    {colorTheme.id === col.id && <Check size={12} />}
                                </button>
                            ))}
                        </div>
                    </div>

                </div>
            </div>

            {/* CTA Button */}
            <div className="pt-2">
                <button 
                  onClick={handleGenerate}
                  disabled={isGenerating || !productImage}
                  className="w-full py-4 rounded-xl bg-teal-600 text-white font-bold text-lg shadow-lg hover:bg-teal-700 hover:shadow-xl transform hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-3"
                >
                    {isGenerating ? (
                        <>
                           <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                           Merancang {slideCount} Slide...
                        </>
                    ) : (
                        <>
                           <Wand2 size={22} />
                           Buat Carousel
                        </>
                    )}
                </button>
            </div>

        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-16 animate-fadeIn">
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">Preview Carousel</h3>
                
                {/* Horizontal Scroll Container for Carousel Feel */}
                <div className="flex overflow-x-auto gap-4 pb-8 px-2 snap-x scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
                    {results.map((res, idx) => (
                        <div key={res.id} className="snap-center shrink-0 w-64 flex flex-col">
                            <div className="bg-white p-2 rounded-xl shadow-md border border-gray-100 group relative">
                                <div className={`w-full rounded-lg overflow-hidden bg-gray-100 border border-gray-100 ${
                                    aspectRatio === '9:16' ? 'aspect-[9/16]' : (aspectRatio === '4:5' ? 'aspect-[4/5]' : 'aspect-square')
                                }`}>
                                    <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                                </div>
                                <div className="absolute top-4 left-4 bg-black/50 text-white text-[10px] font-bold px-2 py-1 rounded backdrop-blur-sm">
                                    {idx + 1} / {results.length}
                                </div>
                                <a 
                                    href={res.imageUrl} 
                                    download={`slide-${idx+1}.png`}
                                    className="absolute bottom-4 right-4 bg-teal-600 text-white p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all hover:bg-teal-700 scale-90 group-hover:scale-100"
                                >
                                    <Download size={16} />
                                </a>
                            </div>
                            <p className="text-center text-xs font-bold text-gray-500 mt-3">{res.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </main>
  );
};

export default CarouselStudio;
