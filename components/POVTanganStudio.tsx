import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, Hand, Wand2, X, Download, ChevronLeft, Loader2 } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface POVTanganStudioProps {
  isSidebarOpen: boolean;
}

const POVTanganStudio: React.FC<POVTanganStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [productImage, setProductImage] = useState<ProductImage | null>(null);
  const [bgImage, setBgImage] = useState<ProductImage | null>(null);
  const [description, setDescription] = useState("");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const productInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerProductUpload = () => productInputRef.current?.click();
  const triggerBgUpload = () => bgInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'product' | 'bg') => {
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

      if (type === 'product') setProductImage(newImage);
      else setBgImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!productImage) {
      alert("Mohon upload foto produk terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // We generate 5 variations to demonstrate
      const totalGenerations = 5; 
      const handVariations = [
        "Holding the product up against the sky/background.",
        "Holding the product casually in the palm.",
        "Holding the product firmly with fingers wrapped around.",
        "Holding the product slightly tilted to show the side profile.",
        "Holding the product as if offering it to the viewer."
      ];

      const generateSinglePOV = async (idx: number) => {
        try {
          const variation = handVariations[idx] || "Natural hand holding pose";
          
          let prompt = `Create a realistic First-Person Point of View (POV) photo.
          Task: Show a realistic human hand holding the provided PRODUCT object.
          
          Product: Use the visual details from the provided PRODUCT image.
          Hand: The hand should look hyper-realistic, with natural skin texture, lighting, and shadows.
          Pose: ${variation}
          `;

          if (bgImage) {
            prompt += `Background: Composite the hand and product realistically into the provided BACKGROUND image. Match the lighting of the hand to the background.`;
          } else {
            prompt += `Background: Use a blurred, aesthetic lifestyle background suitable for the product context.`;
          }

          if (description) {
            prompt += ` Context/Description: ${description}`;
          }

          const parts: any[] = [];
          
          // 1. Product Image
          parts.push({
            inlineData: {
              data: productImage.base64!,
              mimeType: productImage.mimeType || 'image/png'
            }
          });

          // 2. BG Image (if any)
          if (bgImage?.base64) {
             parts.push({
              inlineData: {
                data: bgImage.base64!,
                mimeType: bgImage.mimeType || 'image/png'
              }
            });
          }

          // 3. Text
          parts.push({ text: prompt });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '9:16' // POV shots are great in portrait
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
               id: `pov-${idx}-${Date.now()}`,
               title: `POV Shot ${idx + 1}`,
               imageUrl: imageUrl,
               description: variation,
               orientation: 'vertical'
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSinglePOV(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("POV generation error:", error);
      alert("Gagal membuat POV. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-gradient-to-b from-[#E0D4FC] to-[#F4F0FF] font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
      <div className="max-w-4xl mx-auto px-6 py-8 min-h-screen flex flex-col justify-center">
        
        {/* Header Text */}
        <div className="text-center mb-8 animate-fadeIn">
            <h1 className="text-3xl font-bold text-gray-800">Selamat Datang</h1>
            <p className="text-gray-500 text-sm mt-1">Kreasi foto POV tangan instan untuk produk Anda.</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-white/50 p-8 w-full max-w-2xl mx-auto animate-slideUp">
            
            {/* Title Section inside Card */}
            <div className="flex flex-col items-center mb-8">
                <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center mb-3 text-purple-600">
                    <Hand size={28} />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">POV Tangan Generator</h2>
                <p className="text-gray-400 text-sm text-center max-w-md">
                    Upload produk Anda dan biarkan AI membuat foto realistis seolah-olah sedang dipegang tangan.
                </p>
            </div>

            {/* Form Sections */}
            <div className="space-y-6">
                
                {/* 1. Upload Product */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Foto Produk</label>
                    <input 
                        type="file" 
                        accept="image/*"
                        ref={productInputRef}
                        className="hidden"
                        onChange={(e) => handleUpload(e, 'product')}
                    />
                    
                    {productImage ? (
                        <div className="relative w-full h-48 rounded-xl overflow-hidden border border-purple-200 group bg-purple-50">
                            <img src={productImage.url} alt="Product" className="w-full h-full object-contain p-4" />
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setProductImage(null);
                                }}
                                className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ) : (
                        <div 
                            onClick={triggerProductUpload}
                            className="w-full h-48 border-2 border-dashed border-blue-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50/50 hover:border-blue-400 transition-colors"
                        >
                            <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center mb-2 text-blue-500">
                                <ImageIcon size={20} />
                            </div>
                            <span className="text-gray-500 font-medium text-sm">Klik atau drag foto produk Anda di sini</span>
                        </div>
                    )}
                </div>

                {/* 2. Upload Background (Optional) */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Background Custom <span className="text-gray-400 font-normal text-xs">(Opsional)</span>
                    </label>
                    <input 
                        type="file" 
                        accept="image/*"
                        ref={bgInputRef}
                        className="hidden"
                        onChange={(e) => handleUpload(e, 'bg')}
                    />
                    
                    {bgImage ? (
                        <div className="relative w-full h-24 rounded-xl overflow-hidden border border-purple-200 group bg-purple-50">
                            <img src={bgImage.url} alt="Background" className="w-full h-full object-cover" />
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setBgImage(null);
                                }}
                                className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-md"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    ) : (
                        <div 
                            onClick={triggerBgUpload}
                            className="w-full h-24 border-2 border-dashed border-blue-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50/50 hover:border-blue-400 transition-colors"
                        >
                            <span className="text-gray-400 text-xs">Upload background (Opsional)</span>
                        </div>
                    )}
                </div>

                {/* 3. Description */}
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Deskripsi Produk <span className="text-gray-400 font-normal text-xs">(Opsional)</span>
                    </label>
                    <textarea 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Contoh: Botol minum olahraga berwarna biru, suasana outdoor yang cerah..."
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm text-gray-900 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-gray-50 h-24 resize-none"
                    />
                </div>

                {/* Generate Button */}
                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !productImage}
                    className="w-full py-4 mt-4 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isGenerating ? (
                        <>
                            <Loader2 size={20} className="animate-spin" />
                            Sedang Membuat POV...
                        </>
                    ) : (
                        <>
                            <Wand2 size={20} />
                            Generate 5 Foto POV Tangan
                        </>
                    )}
                </button>

            </div>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="mt-12 max-w-5xl mx-auto animate-slideUp">
                <h3 className="text-xl font-bold text-gray-800 mb-6 text-center">Hasil POV Tangan</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white rounded-xl p-2 shadow-md border border-purple-100 hover:-translate-y-1 transition-transform duration-300 group">
                            <div className="aspect-[9/16] w-full rounded-lg overflow-hidden bg-gray-100 relative">
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                                <a 
                                    href={res.imageUrl} 
                                    download={`pov-${res.id}.png`}
                                    className="absolute bottom-2 right-2 bg-white/90 p-1.5 rounded-full text-purple-600 shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Download size={14} />
                                </a>
                            </div>
                            <p className="text-[10px] text-gray-500 mt-2 line-clamp-2 text-center font-medium">{res.description}</p>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </main>
  );
};

export default POVTanganStudio;