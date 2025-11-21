import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, PenTool, Wand2, X, Download, ChevronRight } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface MockupStudioProps {
  isSidebarOpen: boolean;
}

const MockupStudio: React.FC<MockupStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [designImage, setDesignImage] = useState<ProductImage | null>(null);
  const [templateImage, setTemplateImage] = useState<ProductImage | null>(null);
  const [theme, setTheme] = useState("");
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState<GeneratedResult[]>([]);
  const [progress, setProgress] = useState(0);

  // Refs
  const designInputRef = useRef<HTMLInputElement>(null);
  const templateInputRef = useRef<HTMLInputElement>(null);

  // Helpers
  const triggerDesignUpload = () => designInputRef.current?.click();
  const triggerTemplateUpload = () => templateInputRef.current?.click();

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

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'design' | 'template') => {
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

      if (type === 'design') setDesignImage(newImage);
      else setTemplateImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!designImage) {
      alert("Mohon upload design/artwork Anda terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);
    setProgress(0);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Update to 5 generations as requested
      const totalGenerations = 5; 
      
      // Define variations to ensure diversity in the 5 results
      const variationPrompts = [
        "Standard front view, clean studio lighting, centering the design.",
        "Perspective side angle showing depth and dimension.",
        "Top-down flat lay arrangement on a clean surface.",
        "Lifestyle context (e.g., placed on a desk, shelf, or being worn/held) to show scale.",
        "Close-up detail shot focusing on the texture and print quality of the design."
      ];

      const generateSingleMockup = async (idx: number) => {
        try {
          const variationInstruction = variationPrompts[idx] || `Variation ${idx + 1}`;

          const prompt = `Create a photorealistic product mockup.
          Task: Place the provided DESIGN artwork onto a product surface.
          
          ${templateImage 
            ? "Instruction: Use the provided TEMPLATE image as the reference structure. Apply the DESIGN artwork onto the product in the template realistically, respecting lighting, shadows, and perspective." 
            : `Instruction: Create a high-quality mockup for a '${theme || "generic merchandise item (t-shirt, mug, or poster)"}'. Place the DESIGN artwork onto the product naturally.`}
          
          Style: Professional product photography, clean lighting, 4k resolution.
          Variation: ${variationInstruction}
          `;

          const parts: any[] = [];
          
          // 1. Design Image
          parts.push({
            inlineData: {
              data: designImage.base64!,
              mimeType: designImage.mimeType || 'image/png'
            }
          });

          // 2. Template Image (if any)
          if (templateImage?.base64) {
             parts.push({
              inlineData: {
                data: templateImage.base64!,
                mimeType: templateImage.mimeType || 'image/png'
              }
            });
          }

          // 3. Text Prompt
          parts.push({ text: prompt });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '1:1'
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
               id: `mockup-${idx}-${Date.now()}`,
               title: theme || (templateImage ? "Custom Template Mockup" : "Auto Mockup"),
               imageUrl: imageUrl,
               description: variationInstruction,
               orientation: 'horizontal'
             } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      // Generate in parallel
      const promises = Array.from({ length: totalGenerations }).map((_, i) => generateSingleMockup(i));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);
      
      setResults(validResults);

    } catch (error) {
      console.error("Mockup generation error:", error);
      alert("Gagal membuat mockup. Silakan coba lagi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-500 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
      <div className="max-w-5xl mx-auto px-6 py-12 text-white">
        
        {/* Header Section */}
        <div className="text-center mb-12 space-y-2 animate-fadeIn">
          <h2 className="text-lg font-bold tracking-wider opacity-90">SELAMAT DATANG</h2>
          <p className="text-indigo-100 text-sm font-medium">Semua kebutuhan kreasi foto AI Anda dalam satu tempat.</p>
          <div className="pt-4">
             <h1 className="text-5xl font-bold tracking-tight mb-2 text-white drop-shadow-lg">MOCKUP STUDIO</h1>
             <p className="text-indigo-100 text-lg">Buat 5 mockup profesional dari design Anda dengan berbagai template</p>
          </div>
        </div>

        {/* Main Input Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
           
           {/* Card 1: Upload Design */}
           <div className="bg-white rounded-2xl p-6 text-gray-800 shadow-xl shadow-indigo-900/20 flex flex-col h-full transform hover:-translate-y-1 transition-transform duration-300">
              <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center text-purple-600">
                   <ImageIcon size={18} />
                </div>
                <h3 className="font-bold text-lg">Upload Design/Artwork</h3>
              </div>
              
              <div className="flex-1">
                 <input 
                    type="file" 
                    accept="image/*" 
                    ref={designInputRef} 
                    className="hidden"
                    onChange={(e) => handleUpload(e, 'design')} 
                 />
                 
                 {designImage ? (
                    <div className="relative w-full h-48 bg-gray-100 rounded-xl overflow-hidden border border-gray-200 group">
                       <img src={designImage.url} alt="Design" className="w-full h-full object-contain p-2" />
                       <button 
                          onClick={(e) => {
                              e.stopPropagation();
                              setDesignImage(null);
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                       >
                          <X size={14} />
                       </button>
                    </div>
                 ) : (
                    <div 
                      onClick={triggerDesignUpload}
                      className="w-full h-48 border-2 border-dashed border-indigo-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-400 transition-colors group"
                    >
                       <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                          <PenTool size={24} className="text-indigo-400" />
                       </div>
                       <span className="text-indigo-600 font-semibold text-sm">Klik atau drag design</span>
                       <span className="text-gray-400 text-xs mt-1">Format: JPG, PNG (Max 10MB)</span>
                    </div>
                 )}
              </div>
           </div>

           {/* Card 2: Upload Template */}
           <div className="bg-white rounded-2xl p-6 text-gray-800 shadow-xl shadow-indigo-900/20 flex flex-col h-full transform hover:-translate-y-1 transition-transform duration-300">
              <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                   <ImageIcon size={18} />
                </div>
                <h3 className="font-bold text-lg">Template Mockup <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full ml-1">Opsional</span></h3>
              </div>

              <div className="flex-1 flex flex-col">
                 <input 
                    type="file" 
                    accept="image/*" 
                    ref={templateInputRef} 
                    className="hidden"
                    onChange={(e) => handleUpload(e, 'template')} 
                 />

                 {templateImage ? (
                    <div className="relative w-full h-40 bg-gray-100 rounded-xl overflow-hidden border border-gray-200 group mb-3">
                       <img src={templateImage.url} alt="Template" className="w-full h-full object-contain p-2" />
                       <button 
                          onClick={(e) => {
                              e.stopPropagation();
                              setTemplateImage(null);
                          }}
                          className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                       >
                          <X size={14} />
                       </button>
                    </div>
                 ) : (
                    <div 
                        onClick={triggerTemplateUpload}
                        className="w-full h-40 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 hover:border-blue-300 transition-colors mb-3"
                    >
                        <Upload size={24} className="text-gray-300 mb-2" />
                        <span className="text-gray-500 text-xs font-medium text-center px-4">Upload foto template mockup</span>
                    </div>
                 )}
                 <p className="text-xs text-gray-400 bg-gray-50 p-2 rounded-lg">
                    <span className="font-bold text-gray-600">Tips:</span> Upload foto template (kaos, gelas, dll). Design akan ditempelkan secara realistis.
                 </p>
              </div>
           </div>

           {/* Card 3: Manual Theme */}
           <div className="bg-white rounded-2xl p-6 text-gray-800 shadow-xl shadow-indigo-900/20 flex flex-col h-full transform hover:-translate-y-1 transition-transform duration-300">
              <div className="flex items-center gap-3 mb-4 border-b border-gray-100 pb-3">
                <div className="w-8 h-8 bg-pink-100 rounded-lg flex items-center justify-center text-pink-600">
                   <PenTool size={18} />
                </div>
                <h3 className="font-bold text-lg">Tema Mockup <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full ml-1">Opsional</span></h3>
              </div>

              <div className="flex-1 flex flex-col justify-between">
                  <div>
                    <label className="block text-sm text-gray-600 mb-2 font-medium">Tulis jenis mockup manual:</label>
                    <input 
                        type="text" 
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        placeholder="Contoh: gelas, kaos, poster, tote bag..."
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-pink-500 focus:border-transparent outline-none text-sm mb-4 bg-gray-50"
                    />
                  </div>
                  <p className="text-xs text-gray-400 bg-gray-50 p-2 rounded-lg">
                    <span className="font-bold text-gray-600">Tips:</span> Sebutkan jenis mockup yang Anda inginkan. Kosongkan untuk variasi otomatis.
                 </p>
              </div>
           </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-center mb-16">
            <button 
                onClick={handleGenerate}
                disabled={isGenerating || !designImage}
                className="group relative px-10 py-5 bg-gradient-to-r from-fuchsia-600 to-purple-600 rounded-full shadow-2xl hover:shadow-fuchsia-500/50 transform hover:scale-105 transition-all duration-300 disabled:opacity-70 disabled:cursor-not-allowed"
            >
                <div className="absolute inset-0 bg-white/20 rounded-full blur-lg opacity-0 group-hover:opacity-50 transition-opacity"></div>
                <div className="flex items-center gap-3 relative z-10">
                    {isGenerating ? (
                        <>
                             <div className="animate-spin h-6 w-6 border-2 border-white border-t-transparent rounded-full"></div>
                             <span className="text-xl font-bold tracking-widest uppercase">Generating...</span>
                        </>
                    ) : (
                        <>
                            <Wand2 size={24} className="text-white animate-pulse" />
                            <span className="text-xl font-bold tracking-widest text-white uppercase">Generate 5 Mockup</span>
                        </>
                    )}
                </div>
            </button>
        </div>

        {/* Results Section */}
        {results.length > 0 && (
            <div className="space-y-6 animate-fadeIn">
                <div className="flex items-center gap-4">
                   <div className="h-px flex-1 bg-white/20"></div>
                   <h3 className="text-2xl font-bold text-white text-center">Hasil Mockup Studio</h3>
                   <div className="h-px flex-1 bg-white/20"></div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {results.map((res) => (
                        <div key={res.id} className="bg-white rounded-xl overflow-hidden shadow-xl transform hover:scale-105 transition-all duration-300 group">
                            <div className="aspect-square relative bg-gray-100">
                                <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                    <a href={res.imageUrl} download={`mockup-${res.id}.png`} className="p-2 bg-white rounded-full text-purple-600 hover:bg-purple-50">
                                        <Download size={20} />
                                    </a>
                                </div>
                            </div>
                            <div className="p-3">
                                <p className="text-gray-800 font-bold text-xs truncate">{res.title}</p>
                                <p className="text-gray-500 text-[10px] line-clamp-2">{res.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

      </div>
    </main>
  );
};

export default MockupStudio;