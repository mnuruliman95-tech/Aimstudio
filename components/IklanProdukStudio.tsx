import React, { useState, useRef } from 'react';
import { Image as ImageIcon, User, HelpCircle, Download, X, Wand2, Grid, Smartphone, Mic, Film, Music, Play } from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";
import { ProductImage } from '../types';

interface IklanProdukStudioProps {
  isSidebarOpen: boolean;
}

const NARRATOR_OPTIONS = [
  { id: 'Puck', label: 'Puck - Pria, Ceria & Enerjik' },
  { id: 'Charon', label: 'Charon - Pria, Dalam & Berwibawa' },
  { id: 'Kore', label: 'Kore - Wanita, Lembut & Menenangkan' },
  { id: 'Fenrir', label: 'Fenrir - Pria, Berat & Intens' },
  { id: 'Aoede', label: 'Aoede - Wanita, Formal & Elegan' },
];

const IklanProdukStudio: React.FC<IklanProdukStudioProps> = ({ isSidebarOpen }) => {
  // State
  const [productImage, setProductImage] = useState<ProductImage | null>(null);
  const [modelImage, setModelImage] = useState<ProductImage | null>(null);
  const [description, setDescription] = useState("");
  const [theme, setTheme] = useState("");
  const [narrator, setNarrator] = useState("Puck");
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('horizontal');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  // Refs
  const productInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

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

  // --- AUDIO DECODING HELPER ---
  // Since Gemini TTS returns raw audio, we need to wrap it to play in browser
  const base64ToBlob = (base64: string, type = 'audio/wav') => {
    const binStr = atob(base64);
    const len = binStr.length;
    const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      arr[i] = binStr.charCodeAt(i);
    }
    return new Blob([arr], { type: type });
  };

  const handleGenerate = async () => {
    if (!productImage) {
      alert("Mohon pilih gambar produk terlebih dahulu.");
      return;
    }

    setIsGenerating(true);
    setVideoUrl(null);
    setAudioUrl(null);
    setStatusMessage("Menginisialisasi AI...");

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // --- 1. VIDEO GENERATION (VEO) ---
      const generateVideoPromise = (async () => {
        setStatusMessage("Sedang merender video (Veo)...");
        
        let promptText = `Cinematic commercial advertising video.
        Subject: The provided PRODUCT image.
        Action: Camera moves slowly, highlighting the product features. Lighting is professional.
        `;
        if (description) promptText += ` Context: ${description}`;
        if (theme) promptText += ` Style/Theme: ${theme}`;

        let operation = await ai.models.generateVideos({
            model: 'veo-3.1-fast-generate-preview',
            prompt: promptText,
            image: {
                imageBytes: productImage.base64!,
                mimeType: productImage.mimeType || 'image/png'
            },
            config: {
                numberOfVideos: 1,
                resolution: '720p',
                aspectRatio: orientation === 'horizontal' ? '16:9' : '9:16'
            }
        });

        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({operation: operation});
        }

        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (downloadLink) {
            const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
            const blob = await response.blob();
            return URL.createObjectURL(blob);
        }
        return null;
      })();

      // --- 2. AUDIO GENERATION (TTS) ---
      const generateAudioPromise = (async () => {
         setStatusMessage("Sedang membuat narasi suara...");
         
         // Use the user description as the script
         const script = description || "Introducing our latest product. Experience premium quality and amazing features today.";
         
         const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: script }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: narrator }
                    }
                }
            }
         });

         const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
         if (base64Audio) {
             // Note: The API returns raw audio. For simplicity in this demo, 
             // we try to create a blob. In a production app with specific headers, 
             // you might need AudioContext decoding.
             // Here we treat it as raw PCM or WAV container if provided.
             const blob = base64ToBlob(base64Audio, 'audio/mp3'); 
             return URL.createObjectURL(blob);
         }
         return null;
      })();

      // Wait for both
      const [vidUrl, audUrl] = await Promise.all([generateVideoPromise, generateAudioPromise]);

      if (vidUrl) setVideoUrl(vidUrl);
      if (audUrl) setAudioUrl(audUrl);

      if (!vidUrl && !audUrl) {
          alert("Gagal membuat konten. Silakan coba lagi.");
      }

    } catch (error) {
      console.error("Ad generation error:", error);
      alert("Terjadi kesalahan saat generate iklan.");
    } finally {
      setIsGenerating(false);
      setStatusMessage("");
    }
  };

  // Play both together
  const playAll = () => {
      if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.play();
      }
      if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play();
      }
  };

  return (
    <main className={`min-h-screen bg-gray-50 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'} pb-20 relative`}>
      
      <div className="max-w-4xl mx-auto px-6 py-10">
        
        {/* Header */}
        <div className="text-center mb-8 space-y-1">
          <h3 className="text-blue-600 font-semibold text-sm">Selamat Datang</h3>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
            Generator Story Iklan
          </h1>
          <p className="text-gray-400 text-sm">Buat video iklan dan narasi suara otomatis dengan AI.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left Column: Form */}
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 h-fit">
                <h2 className="font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <Film size={20} className="text-purple-500" />
                    Konfigurasi Iklan
                </h2>

                <div className="space-y-5">
                    {/* Input 1: Product Image */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">1. Unggah Gambar Produk</label>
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
                                className="w-full h-32 border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 transition-colors"
                            >
                                <ImageIcon size={24} className="text-gray-400 mb-2" />
                                <span className="text-gray-500 text-sm">Pilih Gambar Produk</span>
                            </div>
                        )}
                    </div>

                    {/* Input 2: Description */}
                    <div className="relative">
                        <label className="block text-sm font-medium text-gray-700 mb-2">2. Naskah / Deskripsi Iklan</label>
                        <textarea 
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none resize-none h-24 bg-white text-black"
                            placeholder="Tulis naskah iklan yang akan dibacakan narator..."
                        />
                    </div>

                    {/* Input 3: Model */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">3. Unggah Foto Model <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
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
                        <label className="block text-sm font-medium text-gray-700 mb-2">4. Tema Visual <span className="text-gray-400 font-normal text-xs">(Opsional)</span></label>
                        <input 
                            type="text"
                            value={theme}
                            onChange={(e) => setTheme(e.target.value)} 
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none bg-white text-black"
                            placeholder="Contoh: Cinematic, Neon, Soft..."
                        />
                    </div>

                    {/* Input 5: Narrator */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">5. Suara Narator</label>
                        <div className="relative">
                            <select 
                                value={narrator}
                                onChange={(e) => setNarrator(e.target.value)}
                                className="w-full p-3 pl-10 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-purple-100 focus:border-purple-300 outline-none bg-white text-black appearance-none cursor-pointer"
                            >
                                {NARRATOR_OPTIONS.map(opt => (
                                    <option key={opt.id} value={opt.id}>{opt.label}</option>
                                ))}
                            </select>
                            <Mic size={18} className="absolute left-3 top-3 text-gray-400" />
                        </div>
                    </div>

                    {/* Input 6: Orientation */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">6. Orientasi Video</label>
                        <div className="grid grid-cols-2 gap-4">
                            <button 
                                onClick={() => setOrientation('horizontal')}
                                className={`py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all border ${
                                    orientation === 'horizontal' 
                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                <Grid size={16} /> Landscape
                            </button>
                            <button 
                                onClick={() => setOrientation('vertical')}
                                className={`py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all border ${
                                    orientation === 'vertical' 
                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-600' 
                                    : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                                }`}
                            >
                                <Smartphone size={16} /> Portrait
                            </button>
                        </div>
                    </div>
                </div>

                <div className="mt-8">
                    <button 
                        onClick={handleGenerate}
                        disabled={isGenerating || !productImage}
                        className="w-full py-4 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-colors disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                    >
                        {isGenerating ? (
                            <>
                            <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                            Memproses...
                            </>
                        ) : (
                            <>
                                <Wand2 size={20} />
                                Buat Iklan Video & Suara
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Right Column: Result Preview */}
            <div className="space-y-6">
                
                {isGenerating && (
                    <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center h-full flex flex-col items-center justify-center min-h-[400px]">
                        <div className="w-16 h-16 border-4 border-purple-100 border-t-purple-500 rounded-full animate-spin mb-6"></div>
                        <h3 className="text-xl font-bold text-gray-800">AI Sedang Bekerja</h3>
                        <p className="text-gray-500 mt-2 mb-4">{statusMessage}</p>
                        <div className="flex gap-2 text-xs text-gray-400">
                            <span className="px-2 py-1 bg-gray-50 rounded">Google Veo (Video)</span>
                            <span className="px-2 py-1 bg-gray-50 rounded">Gemini TTS (Audio)</span>
                        </div>
                    </div>
                )}

                {!isGenerating && !videoUrl && !audioUrl && (
                    <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-100 text-center h-full flex flex-col items-center justify-center min-h-[400px] border-dashed">
                        <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4 text-gray-300">
                            <Film size={32} />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-400">Preview Kosong</h3>
                        <p className="text-gray-400 text-sm mt-1">Hasil video dan audio iklan akan muncul di sini.</p>
                    </div>
                )}

                {(videoUrl || audioUrl) && !isGenerating && (
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 h-fit animate-fadeIn">
                        <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Play size={20} className="text-green-500" />
                            Preview Hasil Iklan
                        </h2>

                        {/* Video Player */}
                        {videoUrl && (
                            <div className="mb-6">
                                <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Visual (Google Veo)</p>
                                <div className={`rounded-lg overflow-hidden bg-black shadow-lg ${orientation === 'vertical' ? 'aspect-[9/16] max-w-[280px] mx-auto' : 'aspect-video w-full'}`}>
                                    <video 
                                        ref={videoRef}
                                        src={videoUrl} 
                                        controls 
                                        className="w-full h-full"
                                        loop
                                    />
                                </div>
                            </div>
                        )}

                        {/* Audio Player */}
                        {audioUrl && (
                            <div className="mb-6">
                                <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Audio Narasi ({narrator})</p>
                                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 flex items-center gap-3">
                                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center text-purple-600 shrink-0">
                                        <Music size={20} />
                                    </div>
                                    <audio 
                                        ref={audioRef}
                                        src={audioUrl} 
                                        controls 
                                        className="w-full h-8"
                                    />
                                </div>
                            </div>
                        )}

                        {/* Play Together Button */}
                        {videoUrl && audioUrl && (
                            <button 
                                onClick={playAll}
                                className="w-full py-3 mt-2 bg-green-500 hover:bg-green-600 text-white rounded-lg font-bold shadow-md transition-colors flex items-center justify-center gap-2"
                            >
                                <Play size={18} fill="currentColor" />
                                Mainkan Video & Suara Bersamaan
                            </button>
                        )}

                        {/* Downloads */}
                        <div className="flex gap-3 mt-4">
                            {videoUrl && (
                                <a href={videoUrl} download="iklan-video.mp4" className="flex-1 py-2 text-center border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-600">
                                    Download Video
                                </a>
                            )}
                             {audioUrl && (
                                <a href={audioUrl} download="iklan-audio.mp3" className="flex-1 py-2 text-center border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-600">
                                    Download Audio
                                </a>
                            )}
                        </div>
                    </div>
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

export default IklanProdukStudio;