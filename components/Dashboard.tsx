import React, { useState, useRef } from 'react';
import { Upload, Plus, Monitor, Camera, Wand2, Image as ImageIcon, User, X, Video, Layers, ArrowRight, Check, AlertCircle, Play, Film } from 'lucide-react';
import { GeneratedResult, ProductImage } from '../types';
import { GoogleGenAI } from "@google/genai";

interface DashboardProps {
  isSidebarOpen: boolean;
}

const POSE_OPTIONS = [
  "Pose fashion dinamis dengan satu tangan di pinggul dan tangan lainnya diangkat ke atas",
  "Pose klasik dengan tangan di saku celana",
  "Menyender ke dinding dengan santai, satu kaki ditekuk",
  "Pose fashion dinamis membentuk huruf S dengan tubuh",
  "Berdiri tegak dengan tatapan kuat, tangan menyilang di dada",
  "Pose contrapposto, berat badan pada satu kaki, pinggul miring",
  "Berdiri dengan kaki terbuka lebar, pose yang kuat dan percaya diri",
  "Pose dari belakang (standing backpose), menoleh sedikit ke kamera",
  "Pose dari samping (side profile), menatap lurus ke depan",
  "Satu tangan di pinggul, tangan lain memegang kerah baju atau aksesori",
  "Pose asimetris, satu bahu lebih tinggi dari yang lain",
  "Pose minimalis, berdiri lurus menatap kamera dengan ekspresi netral",
  "Pose berjalan, seolah-olah tertangkap kamera sedang melangkah",
  "Pose melompat kecil dengan ekspresi ceria",
  "Pose berputar (spinning), dengan gaun atau rambut yang bergerak",
  "Pose berlari kecil dengan gaya candid",
  "Duduk di kursi dengan elegan, satu kaki menyilang di atas yang lain",
  "Duduk di lantai dengan santai, satu lutut ditekuk ke atas",
  "Duduk di tangga, menatap ke arah atas atau bawah",
  "Duduk di lantai dengan kaki lurus ke depan, menonjolkan sepatu",
  "Beauty shot close-up, fokus pada wajah dan riasan, dengan senyuman lembut",
  "Tangan membingkai wajah atau menyentuh rambut dengan lembut",
  "Pose half-body yang elegan, satu tangan diangkat ke dekat dagu",
  "Menatap tajam ke kamera dengan ekspresi serius (fierce)",
  "Tertawa lepas, candid close-up",
  "Satu tangan di bahu, tubuh sedikit miring ke samping",
  "Melihat ke belakang lewat bahu (over-the-shoulder)",
  "Pose dramatis dengan permainan bayangan yang kuat pada wajah atau tubuh",
  "Berinteraksi dengan properti (misal: memegang topi, kacamata, atau tas)",
  "Pose berbaring di lantai atau sofa dengan gaya high fashion"
];

const Dashboard: React.FC<DashboardProps> = ({ isSidebarOpen }) => {
  const [activeTab, setActiveTab] = useState('foto-produk');
  
  // 2. Deskripsi produk text boxnya dikosongin
  const [description, setDescription] = useState(""); 
  
  // 4. Tema foto text boxnya dikosongin
  const [theme, setTheme] = useState(""); 
  
  // 5. Orientasi user dapat memilih
  const [orientation, setOrientation] = useState<'horizontal' | 'vertical'>('vertical');
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressCount, setProgressCount] = useState(0);
  const [results, setResults] = useState<GeneratedResult[]>([]);
  
  // 1. Unggah foto produk dapat mengunggah foto lebih dari satu
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  
  // 3. Unggah foto model
  const [modelImage, setModelImage] = useState<ProductImage | null>(null);

  // --- POSE FASHION STATE ---
  const [poseImage, setPoseImage] = useState<ProductImage | null>(null);
  const [selectedPoses, setSelectedPoses] = useState<string[]>([]);

  // --- IMAGE TO VIDEO STATE ---
  const [videoImage, setVideoImage] = useState<ProductImage | null>(null);
  const [videoPrompt, setVideoPrompt] = useState("");
  const [videoResult, setVideoResult] = useState<string | null>(null);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  // Refs for hidden file inputs
  const productInputRef = useRef<HTMLInputElement>(null);
  const modelInputRef = useRef<HTMLInputElement>(null);
  const poseInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const triggerProductUpload = () => productInputRef.current?.click();
  const triggerModelUpload = () => modelInputRef.current?.click();
  const triggerPoseUpload = () => poseInputRef.current?.click();
  const triggerVideoUpload = () => videoInputRef.current?.click();

  // Helper to convert file to base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/xyz;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleProductUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const newImages: ProductImage[] = [];
      for (let i = 0; i < event.target.files.length; i++) {
        const file = event.target.files[i];
        const base64 = await fileToBase64(file);
        newImages.push({
          id: Math.random().toString(36).substr(2, 9),
          url: URL.createObjectURL(file),
          name: file.name,
          base64: base64,
          mimeType: file.type
        });
      }
      setProductImages(prev => [...prev, ...newImages]);
    }
  };

  const handleModelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const base64 = await fileToBase64(file);
      setModelImage({
        id: 'model',
        url: URL.createObjectURL(file),
        name: file.name,
        base64: base64,
        mimeType: file.type
      });
    }
  };

  const handlePoseUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const base64 = await fileToBase64(file);
      setPoseImage({
        id: 'pose-ref',
        url: URL.createObjectURL(file),
        name: file.name,
        base64: base64,
        mimeType: file.type
      });
    }
  };

  const handleVideoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const file = event.target.files[0];
      const base64 = await fileToBase64(file);
      setVideoImage({
        id: 'video-ref',
        url: URL.createObjectURL(file),
        name: file.name,
        base64: base64,
        mimeType: file.type
      });
    }
  };

  const removeProductImage = (id: string) => {
    setProductImages(prev => prev.filter(img => img.id !== id));
  };

  const togglePoseSelection = (pose: string) => {
    if (selectedPoses.includes(pose)) {
      setSelectedPoses(prev => prev.filter(p => p !== pose));
    } else {
      if (selectedPoses.length < 6) {
        setSelectedPoses(prev => [...prev, pose]);
      }
    }
  };

  // --- MAIN GENERATION LOGIC (Foto Produk & Try On) ---
  const handleGenerate = async () => {
    if (productImages.length === 0) {
      alert("Mohon unggah setidaknya satu foto produk.");
      return;
    }

    const isTryOn = activeTab === 'virtual-try-on';

    // Optional: Enforce model upload for Try-On if desired, currently optional but encouraged in prompt
    if (isTryOn && !modelImage) {
        // We won't block it, but the results are better with a model
    }

    setIsGenerating(true);
    setProgressCount(0);
    setResults([]); // Clear previous results
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Logic for Virtual Try-On (1 Image) vs Foto Produk (20 Images)
      const numberOfVariations = isTryOn ? 1 : 20; 
      const batchSize = 4; 
      
      let completedCount = 0;

      // Helper function to generate a single image
      const generateSingleImage = async (index: number) => {
        try {
          // Construct the prompt based on user inputs
          let promptText = `Create a highly realistic, photorealistic fashion photography image.
          Task: Virtual Try-On. Seamlessly dress the model in ALL the provided products simultaneously.
          
          Product Details:
          - There are ${productImages.length} product image(s) provided. 
          - The model must wear ALL uploaded items together (e.g. if a shirt and shoes are uploaded, wear both).
          - Ensure the texture, material, and logos of the products are preserved and fit naturally on the body.
          `;

          if (!isTryOn) {
             // Add extra details for "Foto Produk" mode
             promptText += `
             - Description: ${description || "High quality fashion items"}
             - Setting/Theme: ${theme || "Clean professional studio photography"}
             - Orientation: ${orientation}
             - Variation: Generate a unique pose and angle for variation #${index + 1}. 
             ${index % 2 === 0 ? "Full body shot showing the entire outfit." : "Medium shot focusing on how the products fit."}
             `;
          } else {
             // Simple prompt for "Virtual Try-On"
             promptText += `
             - Setting: Clean, neutral professional studio background.
             - Pose: Standard front-facing or slight angle to clearly show the fit of the items.
             - Focus: The fit and realism of the clothing/items on the model.
             `;
          }

          if (modelImage) {
            promptText += ` Use the specific model provided in the image input. Maintain their facial features and body type exactly while dressing them in the new products.`;
          } else {
            promptText += ` Use a diverse, professional fashion model suitable for the products.`;
          }

          // Prepare parts (Images + Text)
          const parts: any[] = [];
          
          // Add ALL Product Images
          productImages.forEach((img, idx) => {
            if (img.base64) {
              parts.push({
                inlineData: {
                  data: img.base64,
                  mimeType: img.mimeType || 'image/png'
                }
              });
            }
          });

          // Add Model Image if exists
          if (modelImage?.base64) {
             parts.push({
              inlineData: {
                data: modelImage.base64,
                mimeType: modelImage.mimeType || 'image/png'
              }
            });
          }

          // Add text prompt last
          parts.push({ text: promptText });

          // Determine Aspect Ratio for API
          // For Try-On default to Vertical (9:16) or 3:4 if available, but here we stick to 9:16 for mobile friendliness
          const apiAspectRatio = isTryOn ? '9:16' : (orientation === 'horizontal' ? '16:9' : '9:16');

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: apiAspectRatio
              }
            }
          });

          // Parse response for image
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
            const newResult: GeneratedResult = {
              id: `gen-${index}-${Date.now()}`,
              title: isTryOn ? 'Hasil Virtual Try-On' : `Variasi #${index + 1}`,
              imageUrl: imageUrl,
              description: isTryOn ? 'Virtual Try-On Result' : `${description ? description.substring(0, 30) + '...' : 'Virtual Try-On'} - Pose ${index + 1}`,
              orientation: isTryOn ? 'vertical' : orientation 
            };
            return newResult;
          }
        } catch (err) {
          console.error(`Error generating variation ${index}:`, err);
        }
        return null;
      };

      // Batch processing loop
      for (let i = 0; i < numberOfVariations; i += batchSize) {
        const batchPromises = [];
        for (let j = 0; j < batchSize && i + j < numberOfVariations; j++) {
          batchPromises.push(generateSingleImage(i + j));
        }
        
        const batchResults = await Promise.all(batchPromises);
        const validResults = batchResults.filter((res): res is GeneratedResult => res !== null);
        
        setResults(prev => [...prev, ...validResults]);
        completedCount += batchPromises.length; 
        setProgressCount(Math.min(completedCount, numberOfVariations));
      }

    } catch (error) {
      console.error("Main generation error:", error);
      alert("Terjadi kesalahan saat generate gambar. Pastikan API Key valid.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- POSE FASHION GENERATION LOGIC ---
  const handleGeneratePoses = async () => {
    if (!poseImage) {
      alert("Mohon unggah foto referensi terlebih dahulu.");
      return;
    }
    if (selectedPoses.length === 0) {
      alert("Mohon pilih setidaknya satu pose.");
      return;
    }

    setIsGenerating(true);
    setProgressCount(0);
    setResults([]); // Clear previous

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const generatePose = async (poseDescription: string, index: number) => {
        try {
          const promptText = `Create a highly realistic fashion photo.
          Subject: Recreate the person from the uploaded image maintaining their exact facial features, hair, and body type.
          Action/Pose: ${poseDescription}.
          Style: High-end fashion photography, 8k resolution, photorealistic.
          `;

          const parts: any[] = [
             {
                inlineData: {
                  data: poseImage.base64!,
                  mimeType: poseImage.mimeType || 'image/png'
                }
             },
             { text: promptText }
          ];

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: parts },
            config: {
              imageConfig: {
                aspectRatio: '9:16' // Fashion poses usually vertical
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
              id: `pose-${index}-${Date.now()}`,
              title: `Pose ${index + 1}`,
              imageUrl: imageUrl,
              description: poseDescription,
              orientation: 'vertical'
            } as GeneratedResult;
          }
        } catch (e) {
          console.error(e);
        }
        return null;
      };

      const promises = selectedPoses.map((pose, idx) => generatePose(pose, idx));
      const generatedResults = await Promise.all(promises);
      const validResults = generatedResults.filter((r): r is GeneratedResult => r !== null);

      setResults(validResults);
      setProgressCount(validResults.length);

    } catch (error) {
      console.error("Pose generation error:", error);
      alert("Terjadi kesalahan saat generate pose.");
    } finally {
      setIsGenerating(false);
    }
  };

  // --- IMAGE TO VIDEO GENERATION LOGIC (Veo) ---
  const handleGenerateVideo = async () => {
    if (!videoImage) {
      alert("Mohon unggah foto awal untuk video.");
      return;
    }

    setIsGeneratingVideo(true);
    setVideoResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Using 'veo-3.1-fast-generate-preview' as recommended for general video tasks
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: videoPrompt || "Animate this image realistically, adding subtle movement and life.",
        image: {
          imageBytes: videoImage.base64!,
          mimeType: videoImage.mimeType || 'image/png'
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9' // Veo often requires standard ratios
        }
      });

      // Polling for completion
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000)); // Check every 5 seconds
        operation = await ai.operations.getVideosOperation({operation: operation});
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      
      if (downloadLink) {
        // Fetch the actual video bytes using the API key
        const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
        const blob = await response.blob();
        const videoUrl = URL.createObjectURL(blob);
        setVideoResult(videoUrl);
      } else {
        alert("Video berhasil dibuat, tetapi link tidak ditemukan.");
      }

    } catch (error) {
      console.error("Video generation error:", error);
      alert("Terjadi kesalahan saat membuat video. Pastikan API Key memiliki akses Veo.");
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const renderContent = () => {
    if (activeTab === 'img-to-video') {
      return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 animate-fadeIn">
           {/* Left Column: Input */}
           <div className="xl:col-span-4 space-y-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-8">
                 <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      1. Unggah Foto Statis
                    </label>
                    <input 
                        type="file" 
                        accept="image/*"
                        ref={videoInputRef} 
                        className="hidden" 
                        onChange={handleVideoUpload}
                    />
                    {videoImage ? (
                        <div className="relative rounded-xl overflow-hidden w-full border border-gray-200 group bg-gray-50">
                        <img src={videoImage.url} alt="Video Start" className="w-full h-auto max-h-[300px] object-contain mx-auto" />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={(e) => {
                                e.preventDefault();
                                setVideoImage(null);
                                if(videoInputRef.current) videoInputRef.current.value = '';
                            }} className="bg-white/20 backdrop-blur text-white px-3 py-1 rounded-lg text-sm hover:bg-red-500/80 transition-colors">Ganti / Hapus</button>
                        </div>
                        </div>
                    ) : (
                        <div 
                        onClick={triggerVideoUpload}
                        className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-cyan-400 hover:bg-cyan-50/30 transition-all cursor-pointer h-40"
                        >
                        <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mb-2 text-gray-400">
                            <ImageIcon size={20} />
                        </div>
                        <span className="text-sm font-medium">Pilih Foto untuk Dianimasi</span>
                        </div>
                    )}
                 </div>

                 <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      2. Deskripsi Animasi <span className="text-gray-400 font-normal text-xs">(Opsional)</span>
                    </label>
                    <textarea 
                      className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm text-gray-700 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all resize-none h-32 bg-gray-50/50"
                      placeholder="Jelaskan bagaimana foto ini harus bergerak (contoh: Kamera zoom in perlahan, rambut bergerak tertiup angin, efek neon berkedip...)"
                      value={videoPrompt}
                      onChange={(e) => setVideoPrompt(e.target.value)}
                    />
                  </div>

                  <button 
                      onClick={handleGenerateVideo}
                      disabled={isGeneratingVideo || !videoImage}
                      className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                      {isGeneratingVideo ? (
                          <>
                          <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                          Sedang Merender Video...
                          </>
                      ) : (
                          <>
                          <Film size={20} />
                          Generate Video Animasi (Veo)
                          </>
                      )}
                  </button>
                  
                  <p className="text-xs text-gray-400 text-center mt-2">
                     Powered by Google Veo. Proses ini mungkin memakan waktu 1-2 menit.
                  </p>
              </div>
           </div>

           {/* Right Column: Result */}
           <div className="xl:col-span-8">
              {!videoResult && !isGeneratingVideo && (
                 <div className="h-full min-h-[500px] border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-white/50">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <Video size={32} className="text-gray-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-600">Studio Image to Video</h3>
                    <p className="max-w-sm mt-2 text-sm">
                        Hidupkan foto statis Anda menjadi video yang realistis dengan teknologi AI terbaru.
                    </p>
                 </div>
              )}

              {isGeneratingVideo && (
                 <div className="h-full min-h-[500px] flex flex-col items-center justify-center bg-white rounded-2xl border border-gray-100 p-8">
                    <div className="w-16 h-16 border-4 border-cyan-100 border-t-cyan-500 rounded-full animate-spin mb-6"></div>
                    <h3 className="text-xl font-bold text-gray-800">Sedang Membuat Video...</h3>
                    <p className="text-gray-500 mt-2 max-w-md text-center">
                       AI sedang menganalisis gambar dan membuat animasi antar frame. Mohon tunggu sebentar, jangan tutup halaman ini.
                    </p>
                 </div>
              )}

              {videoResult && (
                 <div className="space-y-6">
                    <h3 className="text-lg font-bold text-gray-800">Hasil Video</h3>
                    <div className="bg-black rounded-2xl overflow-hidden shadow-lg border border-gray-800 aspect-video relative group">
                       <video 
                          src={videoResult} 
                          controls 
                          autoPlay 
                          loop 
                          className="w-full h-full"
                       />
                    </div>
                    <div className="flex justify-end">
                       <a 
                          href={videoResult} 
                          download="ai-generated-video.mp4" 
                          className="flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-500 text-white font-medium hover:bg-cyan-600 transition-colors shadow-lg shadow-cyan-200/50"
                        >
                          <Monitor size={18} /> Download Video
                       </a>
                    </div>
                 </div>
              )}
           </div>
        </div>
      );
    }

    if (activeTab === 'pose-fashion') {
        return (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 animate-fadeIn">
                {/* Left Column: Input */}
                <div className="xl:col-span-4 space-y-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-8">
                        {/* Upload Reference */}
                        <div className="mb-6">
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                                1. Unggah Foto Referensi
                            </label>
                            <input 
                                type="file" 
                                accept="image/*"
                                ref={poseInputRef} 
                                className="hidden" 
                                onChange={handlePoseUpload}
                            />
                            {poseImage ? (
                                <div className="relative rounded-xl overflow-hidden w-full border border-gray-200 group bg-gray-50">
                                <img src={poseImage.url} alt="Reference" className="w-full h-auto max-h-[300px] object-contain mx-auto" />
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => {
                                        e.preventDefault();
                                        setPoseImage(null);
                                        if(poseInputRef.current) poseInputRef.current.value = '';
                                    }} className="bg-white/20 backdrop-blur text-white px-3 py-1 rounded-lg text-sm hover:bg-red-500/80 transition-colors">Ganti / Hapus</button>
                                </div>
                                </div>
                            ) : (
                                <div 
                                onClick={triggerPoseUpload}
                                className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-cyan-400 hover:bg-cyan-50/30 transition-all cursor-pointer h-40"
                                >
                                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mb-2 text-gray-400">
                                    <Camera size={20} />
                                </div>
                                <span className="text-sm font-medium">Unggah Foto Anda</span>
                                </div>
                            )}
                        </div>

                        {/* Pose Selection */}
                        <div className="mb-6">
                            <div className="flex justify-between items-center mb-3">
                                <label className="block text-sm font-semibold text-gray-700">
                                    2. Pilih Pose
                                </label>
                                <span className={`text-xs font-medium px-2 py-1 rounded-full ${selectedPoses.length === 6 ? 'bg-red-100 text-red-600' : 'bg-cyan-100 text-cyan-700'}`}>
                                    Terpilih: {selectedPoses.length}/6
                                </span>
                            </div>
                            
                            <div className="h-[400px] overflow-y-auto pr-2 space-y-2 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent border border-gray-100 rounded-xl p-3">
                                {POSE_OPTIONS.map((pose, idx) => {
                                    const isSelected = selectedPoses.includes(pose);
                                    const isDisabled = !isSelected && selectedPoses.length >= 6;
                                    return (
                                        <div 
                                            key={idx}
                                            onClick={() => !isDisabled && togglePoseSelection(pose)}
                                            className={`p-3 rounded-lg text-xs cursor-pointer transition-all border ${
                                                isSelected 
                                                ? 'bg-cyan-50 border-cyan-200 text-cyan-800 shadow-sm' 
                                                : isDisabled 
                                                    ? 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
                                                    : 'bg-white border-gray-100 text-gray-600 hover:bg-gray-50 hover:border-gray-200'
                                            } flex items-start gap-3`}
                                        >
                                            <div className={`w-4 h-4 rounded border flex items-center justify-center mt-0.5 shrink-0 ${
                                                isSelected ? 'bg-cyan-500 border-cyan-500' : 'border-gray-300 bg-white'
                                            }`}>
                                                {isSelected && <Check size={10} className="text-white" />}
                                            </div>
                                            <span>{pose}</span>
                                        </div>
                                    )
                                })}
                            </div>
                            <p className="text-xs text-gray-400 mt-2 flex items-center gap-1">
                                <AlertCircle size={12} /> Pilih hingga 6 gaya pose berbeda.
                            </p>
                        </div>

                        <button 
                            onClick={handleGeneratePoses}
                            disabled={isGenerating || !poseImage || selectedPoses.length === 0}
                            className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                            {isGenerating ? (
                                <>
                                <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                                Memproses Pose...
                                </>
                            ) : (
                                <>
                                <Wand2 size={20} />
                                Generate {selectedPoses.length} Pose
                                </>
                            )}
                        </button>
                    </div>
                </div>

                 {/* Right Column: Results */}
                 <div className="xl:col-span-8">
                    {results.length === 0 && !isGenerating && (
                        <div className="h-full min-h-[500px] border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-white/50">
                        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Wand2 size={32} className="text-gray-300" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-600">Studio Pose Fashion</h3>
                        <p className="max-w-sm mt-2 text-sm">
                            Unggah foto referensi dan pilih pose yang Anda inginkan dari daftar di sebelah kiri untuk mulai berkreasi.
                        </p>
                        </div>
                    )}

                     {(results.length > 0 || isGenerating) && (
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-bold text-gray-800">Hasil Pose</h3>
                            </div>
                            
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {results.map((res) => (
                                <div key={res.id} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 hover:shadow-md transition-all group flex flex-col">
                                    <div className={`w-full rounded-lg overflow-hidden mb-3 relative bg-gray-100 aspect-[9/16]`}>
                                        <img 
                                            src={res.imageUrl} 
                                            alt={res.title} 
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                                        />
                                    </div>
                                    <p className="text-xs text-gray-500 line-clamp-2 mb-3 flex-1 font-medium">{res.description}</p>
                                    <button className="w-full py-1.5 rounded bg-cyan-500 text-white text-xs font-medium hover:bg-cyan-600">Download</button>
                                </div>
                                ))}

                                {isGenerating && results.length < selectedPoses.length && (
                                    [...Array(selectedPoses.length)].map((_, i) => (
                                        <div key={`loading-pose-${i}`} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 animate-pulse hidden md:block">
                                            <div className="w-full bg-gray-200 rounded-lg mb-3 aspect-[9/16]"></div>
                                            <div className="w-full h-4 bg-gray-200 rounded"></div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                     )}
                 </div>
            </div>
        );
    }

    // Logic for 'foto-produk' and 'virtual-try-on'
    const isTryOn = activeTab === 'virtual-try-on';

    return (
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 animate-fadeIn">
        {/* Left Column: Form */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 sticky top-8">
            
            {/* Step 1: Images (Available in both) */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                1. Unggah Gambar Produk
              </label>
              <input 
                type="file" 
                multiple 
                accept="image/*"
                ref={productInputRef} 
                className="hidden" 
                onChange={handleProductUpload}
              />
              <div className="grid grid-cols-4 gap-3">
                {productImages.map((img) => (
                  <div key={img.id} className="aspect-square relative rounded-lg overflow-hidden border border-gray-200 group">
                    <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeProductImage(img.id)}
                      className="absolute top-1 right-1 bg-red-500/80 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                <button 
                  onClick={triggerProductUpload}
                  className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center hover:border-cyan-500 hover:bg-cyan-50 transition-all text-gray-400 hover:text-cyan-500"
                >
                  <Plus size={24} />
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">*Mendukung banyak gambar sekaligus</p>
            </div>

            {/* Step 2: Description (Hidden in Try-On) */}
            {!isTryOn && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  2. Deskripsi Produk
                </label>
                <textarea 
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm text-gray-700 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none transition-all resize-none h-24 bg-gray-50/50"
                  placeholder="( Buat Deskripsi )"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            )}

            {/* Step 3: Model (Available in both, emphasized in Try-On) */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                {isTryOn ? "2. Unggah Foto Model" : "3. Unggah Foto Model"} <span className="text-gray-400 font-normal text-xs">{!isTryOn && "(Opsional)"}</span>
              </label>
              <input 
                type="file" 
                accept="image/*"
                ref={modelInputRef} 
                className="hidden" 
                onChange={handleModelUpload}
              />
              
              {modelImage ? (
                <div className="relative rounded-xl overflow-hidden w-full border border-gray-200 group bg-gray-50">
                  <img src={modelImage.url} alt="Model" className="w-full h-auto max-h-[400px] object-contain mx-auto" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => {
                          e.preventDefault();
                          setModelImage(null);
                          if(modelInputRef.current) modelInputRef.current.value = '';
                      }} className="bg-white/20 backdrop-blur text-white px-3 py-1 rounded-lg text-sm hover:bg-red-500/80 transition-colors">Ganti / Hapus</button>
                  </div>
                </div>
              ) : (
                <div 
                  onClick={triggerModelUpload}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-6 flex flex-col items-center justify-center text-gray-400 hover:border-cyan-400 hover:bg-cyan-50/30 transition-all cursor-pointer h-32"
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mb-2 text-gray-400">
                    <User size={20} />
                  </div>
                  <span className="text-sm font-medium">Pilih Foto Model</span>
                </div>
              )}
            </div>

            {/* Step 4: Theme (Hidden in Try-On) */}
            {!isTryOn && (
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  4. Tema Foto <span className="text-gray-400 font-normal text-xs">(Opsional)</span>
                </label>
                <input 
                  type="text"
                  placeholder="( Contoh: Studio, Outdoor, Luxury )"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm text-gray-700 focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none bg-gray-50/50"
                />
              </div>
            )}

            {/* Step 5: Orientation (Hidden in Try-On) */}
            {!isTryOn && (
              <div className="mb-8">
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  5. Orientasi Foto
                </label>
                <div className="flex p-1 bg-gray-100 rounded-lg w-fit">
                  <button 
                    onClick={() => setOrientation('horizontal')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                      orientation === 'horizontal' ? 'bg-white text-cyan-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ImageIcon size={16} className="rotate-90" />
                    Horizontal
                  </button>
                  <button 
                    onClick={() => setOrientation('vertical')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                      orientation === 'vertical' ? 'bg-white text-cyan-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <ImageIcon size={16} />
                    Vertikal
                  </button>
                </div>
              </div>
            )}

            {/* Action Button */}
            <button 
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-bold shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                  Memproses {isTryOn ? '' : `(${progressCount}/20)`}...
                </>
              ) : (
                <>
                  <Wand2 size={20} />
                  {isTryOn ? "Buat Virtual Try-On" : "Buat 20 Pose Produk"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Preview/Results */}
        <div className="xl:col-span-8">
          {/* Empty State or Results */}
          {results.length === 0 && !isGenerating && (
            <div className="h-full min-h-[500px] border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center text-gray-400 p-8 text-center bg-white/50">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <ImageIcon size={32} className="text-gray-300" />
              </div>
              <h3 className="text-lg font-semibold text-gray-600">Belum ada hasil</h3>
              <p className="max-w-sm mt-2 text-sm">
                {isTryOn 
                  ? "Unggah produk dan model Anda untuk melihat hasil Virtual Try-On."
                  : "Unggah produk Anda, isi detail, dan klik tombol 'Buat' untuk melihat 20 variasi AI."
                }
              </p>
            </div>
          )}
          
          {/* Results Grid */}
          {(results.length > 0 || isGenerating) && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-800">Hasil Generasi ({isGenerating && !isTryOn ? `${progressCount}/20` : results.length})</h3>
                {results.length > 1 && <span className="text-sm text-cyan-600 font-medium cursor-pointer hover:underline">Lihat Semua</span>}
              </div>
              
              <div className={`grid gap-4 ${isTryOn ? 'grid-cols-1 max-w-md mx-auto' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'}`}>
                {results.map((res) => (
                  <div key={res.id} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 hover:shadow-md transition-all group flex flex-col">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-xs text-gray-800 truncate">{res.title}</h4>
                    </div>
                    <div className={`w-full rounded-lg overflow-hidden mb-3 relative bg-gray-100 ${res.orientation === 'horizontal' ? 'aspect-[16/9]' : 'aspect-[9/16]'}`}>
                        <img 
                        src={res.imageUrl} 
                        alt={res.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                      />
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-2 mb-3 flex-1">{res.description}</p>
                    <div className="flex gap-2">
                        <button className="flex-1 py-1.5 rounded bg-cyan-50 text-cyan-600 text-xs font-medium hover:bg-cyan-100">Edit</button>
                        <button className="flex-1 py-1.5 rounded bg-cyan-500 text-white text-xs font-medium hover:bg-cyan-600">Save</button>
                    </div>
                  </div>
                ))}
                
                {/* Show placeholders while generating remaining images */}
                {isGenerating && results.length < (isTryOn ? 1 : 20) && (
                    [...Array(isTryOn ? 1 : 4)].map((_, i) => (
                      <div key={`loading-${i}`} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 animate-pulse">
                        <div className="w-2/3 h-4 bg-gray-200 rounded mb-2"></div>
                        <div className={`w-full bg-gray-200 rounded-lg mb-3 ${orientation === 'horizontal' && !isTryOn ? 'aspect-[16/9]' : 'aspect-[9/16]'}`}></div>
                        <div className="w-full h-8 bg-gray-200 rounded"></div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <main className={`min-h-screen bg-gray-50 p-8 font-sans transition-all duration-300 ${isSidebarOpen ? 'ml-64' : 'ml-20'}`}>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Selamat Datang</h1>
          <p className="text-gray-500 mt-1">Semua kebutuhan kreasi foto AI Anda dalam satu tempat.</p>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          <TabButton 
            active={activeTab === 'foto-produk'} 
            onClick={() => setActiveTab('foto-produk')}
            icon={Camera}
            label="Foto Produk"
          />
          <TabButton 
            active={activeTab === 'virtual-try-on'} 
            onClick={() => setActiveTab('virtual-try-on')}
            icon={User}
            label="Virtual Try-On"
          />
          <TabButton 
            active={activeTab === 'pose-fashion'} 
            onClick={() => setActiveTab('pose-fashion')}
            icon={Wand2}
            label="Pose Fashion"
          />
          <TabButton 
            active={activeTab === 'img-to-video'} 
            onClick={() => setActiveTab('img-to-video')}
            icon={Monitor}
            label="Image to Video"
          />
        </div>

        {/* Content Area based on Active Tab */}
        {renderContent()}

      </div>
    </main>
  );
};

// Helper Component for Tabs
const TabButton: React.FC<{ 
  active: boolean; 
  onClick: () => void; 
  label: string;
  icon: React.ElementType
}> = ({ active, onClick, label, icon: Icon }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium whitespace-nowrap transition-all border ${
      active 
        ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-gray-200' 
        : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300'
    }`}
  >
    <Icon size={16} className={active ? 'text-cyan-400' : 'text-gray-400'} />
    {label}
  </button>
);

// Placeholder View Component (No longer used for Video/Pose but kept if needed for future)
const PlaceholderView: React.FC<{
  title: string;
  description: string;
  icon: React.ElementType
}> = ({ title, description, icon: Icon }) => (
  <div className="min-h-[600px] flex flex-col items-center justify-center bg-white rounded-3xl border border-gray-200 p-10 text-center shadow-sm animate-fadeIn">
    <div className="w-24 h-24 bg-cyan-50 rounded-full flex items-center justify-center mb-6 animate-bounce-slow">
      <Icon size={48} className="text-cyan-500" />
    </div>
    <h2 className="text-3xl font-bold text-gray-900 mb-3">{title}</h2>
    <p className="text-gray-500 max-w-lg text-lg mb-8">{description}</p>
    <div className="flex gap-4">
      <button className="px-6 py-3 rounded-xl bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors">
        Pelajari Lebih Lanjut
      </button>
      <button className="px-6 py-3 rounded-xl bg-cyan-500 text-white font-medium hover:bg-cyan-600 transition-colors shadow-lg shadow-cyan-200">
        Dapatkan Akses Awal
      </button>
    </div>
  </div>
);

export default Dashboard;