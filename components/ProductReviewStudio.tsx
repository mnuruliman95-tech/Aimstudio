import React, { useState, useRef } from 'react';
import { Image as ImageIcon, User, HelpCircle, Download, X, Wand2, Grid, Smartphone } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface ProductReviewStudioProps {
  isSidebarOpen: boolean;
}

const ProductReviewStudio: React.FC<ProductReviewStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [productImage, setProductImage] = useState<ProductImage | null>(null);
  const [modelImage, setModelImage] = useState<ProductImage | null>(null);
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState("");
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);

  // Refs
  const productInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerProductUpload = () => productInputRef.current?.click();
  const triggerModelUpload = () => modelInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'product' | 'model') => {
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
      else setModelImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!productImage) {
      alert("Mohon pilih gambar produk terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalScenes = 10;

      // Define 10 distinct review scenarios
      const scenarios = [
        "Unboxing shot: The product sitting in its open packaging on a table.",
        "Close-up texture shot: Focusing on the material details of the product.",
        "Hand-held shot: A first-person view of holding the product.",
        "Lifestyle usage: The product being used in a natural, everyday setting.",
        "Flat lay: The product arranged neatly with related accessories on a surface.",
        "Side profile: Showing the product from a distinct angle to reveal depth.",
        "In-context shot: The product placed in its intended environment (e.g., shelf, desk, outdoors).",
        "With Model: A person interacting naturally with the product (smiling/reviewing).",
        "Detail highlight: Zoomed in on a specific feature or logo.",
        "Aesthetic blur: Product in sharp focus with a beautiful blurred background."
      ];

      const generateScene = async (idx: number) => {
        try {
          const scenario = scenarios[idx] || "General product review shot";
          
          let promptText = `Create a realistic product review photo.
          Subject: The provided PRODUCT.
          Scenario: ${scenario}
          Orientation: ${orientation}.
          Style: Social media product review style, authentic, high quality.
          `;

          if (description) promptText += ` Product Description: ${description}`;
          if (theme) promptText += ` Theme/Vibe: ${theme}`;
          if (modelImage) promptText += ` Model: Use the provided MODEL image for any human elements.`;

          const parts: any[] = [];
          
          // Product
          parts.push({
            inlineData: {
              data: productImage.base64!,
              mimeType: productImage.mimeType || 'image/png'
            }
          });

          // Model (Optional)
          if (modelImage?.base64) {
             parts.push({
              inlineData: {
                data: modelImage.base64!,
                mimeType: modelImage.mimeType || 'image/png'
              }
            });
          }

          // Prompt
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
               id: `review-${idx}-${Date.now()}`,
               title: `Scene ${idx + 1}`,
               imageUrl: imageUrl,
               description: scenario,
               orientation: orientation
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Batching to avoid overwhelming the API/Browser (5 parallel at a time)
      const batchSize = 5;
      let allResults: GeneratedResult[] = [];
      
      for (let i = 0; i < totalScenes; i += batchSize) {
         const batch = Array.from({ length: Math.min(batchSize, totalScenes - i) }).map((_, j) => generateScene(i + j));
         const batchResults = await Promise.all(batch);
         const validBatch = batchResults.filter((r): r is GeneratedResult => r !== null);
         allResults = [...allResults, ...validBatch];
         setResults([...allResults]); // Update state incrementally
      }

    } catch (error) {
      console.error("Review generation error:", error);
      alert("Gagal membuat review produk.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-gray-50 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} pb-20 relative`}>
      
      <div className="max-w-2xl mx-auto px-6 py-10">
        
        {/* Header */}
        <div className="text-center mb-8 space-y-1">
          <h3 className="text-blue-600 font-semibold text-sm">Selamat Datang</h3>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
            Generator Review Produk
          </h1>
          <p className="text-gray-400 text-sm">Buat konten review produk otentik dalam sekejap.</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 mb-10">
            
            <div className="space-y-5">
                
                {/* Input 1: Product Image */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Gambar Produk</label>
                    <input type="file" accept="image/*" ref={productInputRef} className="hidden" onChange={(e) => handleUpload(e, 'product')} />
                    
                    {productImage ? (
                        <div className="relative w-full h-40 rounded-lg border border-gray-200 overflow-hidden bg-gray-50 group">
                             <img src={productImage.url} alt="Product" className="w-full h-full object-contain" />
                             <button onClick={(e) => { e.stopPropagation(); setProductImage(null); }} className="absolute top-2 right-2 bg-white text-red-500 p-1 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                <X size={14} />
                             </button>
                        </div>
                    ) : (
                        <div 
                            onClick={triggerProductUpload}
                            className="w-full h-32 border border-gray-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                            <ImageIcon size={24} className="text-gray-400 mb-2" />
                            <span className="text-gray-500 text-sm">Pilih Gambar Produk</span>
                        </div>
                    )}
                </div>

                {/* Input 2: Description */}
                <div className="relative">
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-medium text-gray-700">Deskripsi</label>
                        <button className="text-xs text-blue-500 hover:underline">(Buat Deskripsi)</button>
                    </div>
                    <textarea 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none resize-none h-24 bg-white text-black"
                        placeholder="Jelaskan produk Anda..."
                    />
                </div>

                {/* Input 3: Model */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Foto Model <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
                    <input type="file" accept="image/*" ref={modelInputRef} className="hidden" onChange={(e) => handleUpload(e, 'model')} />
                    
                    {modelImage ? (
                        <div className="relative w-full h-16 flex items-center gap-3 bg-gray-50 rounded-lg px-3 border border-gray-200">
                             <img src={modelImage.url} alt="Model" className="w-10 h-10 rounded object-cover" />
                             <span className="text-sm text-gray-600 flex-1 truncate">{modelImage.name}</span>
                             <button onClick={() => setModelImage(null)} className="text-gray-400 hover:text-red-500">
                                <X size={16} />
                             </button>
                        </div>
                    ) : (
                        <div 
                            onClick={triggerModelUpload}
                            className="w-full h-16 border border-gray-200 rounded-lg flex items-center justify-center gap-2 cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                            <User size={18} className="text-gray-400" />
                            <span className="text-gray-500 text-sm">Pilih Foto Model</span>
                        </div>
                    )}
                </div>

                {/* Input 4: Theme */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tema</label>
                    <input 
                        type="text"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)} 
                        className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none bg-white text-black"
                        placeholder="Contoh: Minimalis, Outdoor, Cozy..."
                    />
                </div>

                {/* Input 5: Orientation */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Orientasi Gambar</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button 
                            onClick={() => setOrientation('horizontal')}
                            className={`py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all border ${
                                orientation === 'horizontal' 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                                : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                            }`}
                        >
                            <Grid size={16} /> Horizontal
                        </button>
                        <button 
                            onClick={() => setOrientation('vertical')}
                            className={`py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all border ${
                                orientation === 'vertical' 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                                : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                            }`}
                        >
                            <Smartphone size={16} /> Vertikal
                        </button>
                    </div>
                </div>

            </div>

            {/* Footer Button */}
            <div className="mt-8">
                <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !productImage}
                    className="w-full py-3 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isGenerating ? (
                        <>
                           <Wand2 size={18} className="animate-spin" />
                           Memproses...
                        </>
                    ) : (
                        "Buat 10 Scene Review"
                    )}
                </button>
            </div>
        </div>

        {/* Results / Loading Skeleton Section */}
        <div className="space-y-4">
            {(isGenerating || results.length > 0) && (
                <h3 className="text-gray-800 font-bold">Hasil Review Produk</h3>
            )}
            
            <div className="grid grid-cols-2 gap-4">
                
                {/* Actual Results */}
                {results.map((res) => (
                    <div key={res.id} className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 group relative">
                        <div className={`w-full rounded-lg overflow-hidden bg-gray-100 ${orientation === 'horizontal' ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}>
                             <img src={res.imageUrl} alt="Result" className="w-full h-full object-cover" />
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2 line-clamp-1">{res.description}</p>
                        <a href={res.imageUrl} download={`review-${res.id}.png`} className="absolute top-3 right-3 bg-white p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity text-blue-600">
                            <Download size={14} />
                        </a>
                    </div>
                ))}

                {/* Loading Skeleton (Shows when generating and results aren't full yet) */}
                {isGenerating && results.length < 10 && (
                    [...Array(4)].map((_, i) => (
                        <div key={`skel-${i}`} className="bg-white p-2 rounded-xl shadow-sm border border-gray-100">
                             <div className={`w-full bg-gray-200 animate-pulse rounded-lg ${orientation === 'horizontal' ? 'aspect-[4/3]' : 'aspect-[3/4]'}`}></div>
                             <div className="h-3 bg-gray-200 rounded mt-2 w-3/4 animate-pulse"></div>
                        </div>
                    ))
                )}
            </div>
        </div>

      </div>

      {/* Floating Action Button (FAB) */}
      <button className="fixed bottom-8 right-8 w-12 h-12 bg-blue-600 rounded-full shadow-lg flex items-center justify-center text-white hover:bg-blue-700 transition-colors z-50">
         <HelpCircle size={24} />
      </button>

    </main>
  );
};

export default ProductReviewStudio;