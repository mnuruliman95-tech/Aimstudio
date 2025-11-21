
import React, { useState, useRef } from 'react';
import { Upload, Image as ImageIcon, X, Wand2, Download, Briefcase, Sparkles, User, ChevronDown } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { ProductImage, GeneratedResult } from '../types';

interface KidsProfessionStudioProps {
  isSidebarOpen: boolean;
}

const PROFESSIONS = [
  "Astronot", "Dokter", "Polisi", "Pemadam Kebakaran", "Pilot", 
  "Koki / Chef", "Ilmuwan", "Seniman / Pelukis", "Super Hero", 
  "Tentara", "Pemain Sepak Bola", "Ballerina", "Presiden"
];

const STYLES = [
  "Photorealistic (Nyata)", "3D Animation (Pixar Style)", "Kartun Lucu", "Lukisan Minyak", "Cyberpunk Future"
];

const KidsProfessionStudio: React.FC<KidsProfessionStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [childImage, setChildImage] = useState<ProductImage | null>(null);
  const [profession, setProfession] = useState(PROFESSIONS[0]);
  const [gender, setGender] = useState("Laki-laki");
  const [style, setStyle] = useState(STYLES[0]);
  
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
      setChildImage(newImage);
    }
  };

  const handleGenerate = async () => {
    if (!childImage) {
      alert("Mohon unggah foto anak terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setResults([]);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const totalGenerations = 4;

      const generateSingleImage = async (idx: number) => {
        try {
          let promptText = `Transform this child into a professional ${profession}.
          Subject: The child from the uploaded photo. Maintain facial resemblance.
          Profession/Outfit: Full ${profession} uniform/attire.
          Gender: ${gender}.
          Style: ${style}.
          Setting: Appropriate background for a ${profession}.
          Quality: High resolution, detailed.
          `;
          
          const parts: any[] = [];
          
          parts.push({
            inlineData: {
              data: childImage.base64!,
              mimeType: childImage.mimeType || 'image/png'
            }
          });

          parts.push({ text: promptText });

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '3:4' // Portrait for professions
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
               id: `kid-${idx}-${Date.now()}`,
               title: `${profession} #${idx + 1}`,
               imageUrl: imageUrl,
               description: `${style} - ${profession}`,
               orientation: 'vertical'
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
      console.error("Kids generation error:", error);
      alert("Gagal membuat foto profesi.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className={`min-h-screen bg-white font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} flex flex-col items-center justify-center p-6`}>
       
       <div className="w-full max-w-md relative z-10">
          
          {/* Card Container - Dark Navy */}
          <div className="bg-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-800 relative">
              
              {/* Decorative Glows */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-purple-500/20 blur-[60px] rounded-full pointer-events-none"></div>
              
              <div className="p-8">
                  {/* Header */}
                  <div className="text-center mb-8">
                      <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-pink-500 to-purple-400 bg-clip-text text-transparent drop-shadow-lg">
                          Generator Foto Profesi Anak
                      </h1>
                      <p className="text-slate-400 text-xs mt-2 tracking-wide uppercase">AI Magic Studio</p>
                  </div>

                  {/* Upload Area */}
                  <div className="mb-6">
                      <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleUpload} />
                      
                      {childImage ? (
                          <div className="relative w-full h-48 rounded-2xl bg-slate-800 border border-slate-700 overflow-hidden group">
                              <img src={childImage.url} alt="Child" className="w-full h-full object-contain" />
                              <button 
                                onClick={() => setChildImage(null)}
                                className="absolute top-3 right-3 bg-slate-900/80 text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/80"
                              >
                                  <X size={16} />
                              </button>
                          </div>
                      ) : (
                          <div 
                            onClick={triggerUpload}
                            className="w-full h-48 border-2 border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 hover:bg-slate-800/50 transition-all group"
                          >
                              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                                  <User size={24} className="text-slate-400 group-hover:text-purple-400" />
                              </div>
                              <span className="text-slate-300 font-medium text-sm">Upload Foto Anak</span>
                              <span className="text-slate-500 text-xs mt-1">Klik atau Drag & Drop</span>
                          </div>
                      )}
                  </div>

                  {/* Controls */}
                  <div className="space-y-4">
                      {/* Profession Select */}
                      <div className="relative">
                          <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Profesi</label>
                          <div className="relative">
                              <select 
                                value={profession}
                                onChange={(e) => setProfession(e.target.value)}
                                className="w-full bg-slate-800 text-white pl-4 pr-10 py-3.5 rounded-xl appearance-none outline-none focus:ring-2 focus:ring-purple-500 border border-slate-700 font-medium text-sm"
                              >
                                  {PROFESSIONS.map(p => <option key={p} value={p}>{p}</option>)}
                              </select>
                              <ChevronDown className="absolute right-3 top-3.5 text-slate-400 pointer-events-none" size={18} />
                          </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                          {/* Gender Select */}
                          <div className="relative">
                              <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Gender</label>
                              <div className="relative">
                                  <select 
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                    className="w-full bg-slate-800 text-white pl-4 pr-10 py-3.5 rounded-xl appearance-none outline-none focus:ring-2 focus:ring-purple-500 border border-slate-700 font-medium text-sm"
                                  >
                                      <option value="Laki-laki">Laki-laki</option>
                                      <option value="Perempuan">Perempuan</option>
                                  </select>
                                  <ChevronDown className="absolute right-3 top-3.5 text-slate-400 pointer-events-none" size={18} />
                              </div>
                          </div>

                          {/* Style Select */}
                          <div className="relative">
                              <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Gaya</label>
                              <div className="relative">
                                  <select 
                                    value={style}
                                    onChange={(e) => setStyle(e.target.value)}
                                    className="w-full bg-slate-800 text-white pl-4 pr-10 py-3.5 rounded-xl appearance-none outline-none focus:ring-2 focus:ring-purple-500 border border-slate-700 font-medium text-sm"
                                  >
                                      {STYLES.map(s => <option key={s} value={s}>{s}</option>)}
                                  </select>
                                  <ChevronDown className="absolute right-3 top-3.5 text-slate-400 pointer-events-none" size={18} />
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* Action Button */}
                  <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !childImage}
                    className="w-full mt-8 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold shadow-lg shadow-purple-900/50 hover:shadow-purple-900/80 transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:transform-none disabled:cursor-not-allowed flex items-center justify-center gap-2 relative overflow-hidden group"
                  >
                      {/* Glossy effect */}
                      <div className="absolute inset-0 bg-white/20 skew-x-12 -translate-x-full group-hover:animate-shine"></div>
                      
                      {isGenerating ? (
                          <>
                            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                            <span>Magic Working...</span>
                          </>
                      ) : (
                          <>
                            <Sparkles size={20} />
                            <span>Generate Magic</span>
                          </>
                      )}
                  </button>

              </div>
          </div>

          {/* Results Section (Outside Card for cleaner look) */}
          {results.length > 0 && (
              <div className="mt-10 animate-fadeIn">
                  <div className="grid grid-cols-2 gap-4">
                      {results.map((res) => (
                          <div key={res.id} className="bg-white p-2 rounded-2xl shadow-lg hover:scale-105 transition-transform duration-300 group relative">
                              <div className="aspect-[3/4] w-full rounded-xl overflow-hidden bg-slate-100">
                                  <img src={res.imageUrl} alt={res.title} className="w-full h-full object-cover" />
                              </div>
                              <a 
                                href={res.imageUrl} 
                                download={`kid-pro-${res.id}.png`}
                                className="absolute bottom-4 right-4 bg-white text-purple-600 p-2 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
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

export default KidsProfessionStudio;
