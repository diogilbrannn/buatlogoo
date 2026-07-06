import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles, ChevronDown, Check, Info } from 'lucide-react';
import { generatePromptPreview } from '../utils/logoGenerator';
import type { LogoConfig } from '../utils/logoGenerator';

interface GeneratorAppProps {
  onGenerate: (config: LogoConfig) => void;
  onBack: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
}

const CATEGORIES = [
  'Restoran / Kuliner',
  'Kopi & Kafe',
  'Teknologi',
  'Busana / Fashion',
  'Pendidikan',
  'Kesehatan & Jamu',
  'Kreatif & Desain',
  'Olahraga',
  'Lainnya'
];

const SUGGESTED_ICONS = ['daun', 'roket', 'serigala', 'buku', 'kopi', 'petir', 'gunung', 'dunia', 'bintang', 'mahkota', 'hati', 'perisai'];

export default function GeneratorApp({ 
  onGenerate, 
  onBack,
  isLoggedIn,
  userEmail,
  onOpenLogin,
  onOpenProfile
}: GeneratorAppProps) {
  // Wizard state: Step index 1-3 for inputs.
  const [step, setStep] = useState(1);
  
  // Configuration states
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('Teknologi');
  const logoStyle = 'pictorial';
  const primaryColor = '#000000';
  const [logoBrief, setLogoBrief] = useState('');
  const [englishBrief, setEnglishBrief] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);

  // Translate logoBrief to English dynamically
  useEffect(() => {
    if (!logoBrief.trim()) {
      setEnglishBrief('');
      return;
    }
    
    setIsTranslating(true);
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=${encodeURIComponent(logoBrief)}`);
        if (res.ok) {
          const data = await res.json();
          if (data && data[0] && data[0][0] && data[0][0][0]) {
            setEnglishBrief(data[0][0][0]);
          }
        }
      } catch (err) {
        console.warn('Translation error:', err);
      } finally {
        setIsTranslating(false);
      }
    }, 500); // 500ms debounce
    
    return () => clearTimeout(delayDebounceFn);
  }, [logoBrief]);

  // Dropdown open state
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  // Engine generation mode (local SVG vs Stable Diffusion RunPod API)
  const generationMode = 'sd';

  // Auto-compiled prompt preview
  const firstKeyword = logoBrief ? logoBrief.split(',')[0].trim().toLowerCase() : '';
  const currentConfig: LogoConfig = {
    businessName: businessName || 'MerekKu',
    category,
    style: logoStyle,
    color: primaryColor,
    iconPreference: firstKeyword || 'abstract',
    logoBrief: englishBrief || logoBrief,
    generationMode
  };
  
  const promptPreviewText = generatePromptPreview(currentConfig);

  // Validation logic for active step
  const canGoNext = () => {
    if (step === 1 && !businessName.trim()) return false;
    return true;
  };

  const handleNext = () => {
    if (canGoNext() && step < 3) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      onBack();
    }
  };

  const handleSubmit = () => {
    onGenerate(currentConfig);
  };

  // Keyboard Navigation: Press 'Enter' to continue/submit (except inside textarea)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (document.activeElement?.tagName === 'TEXTAREA') {
          return; // Let textarea handle newline natively
        }
        
        e.preventDefault();
        
        if (step < 3) {
          if (canGoNext()) {
            handleNext();
          }
        } else {
          handleSubmit();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, businessName, category, logoBrief, englishBrief]);

  return (
    <div className="min-h-screen bg-grid-mesh bg-[#fafafa] py-12 px-6 flex flex-col justify-between">
      
      {/* Top Bar Navigation */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between mb-8">
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali {step > 1 ? `ke Langkah ${step - 1}` : 'ke Beranda'}
        </button>

        <div className="flex items-center gap-3">
          {isLoggedIn ? (
            <button
              onClick={onOpenProfile}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50 transition-all active:scale-[0.97] cursor-pointer"
            >
              <div className="w-5.5 h-5.5 rounded-full bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-[9px] uppercase">
                {userEmail.substring(0, 2)}
              </div>
              <span className="text-xs font-bold text-zinc-700 hidden sm:inline">{userEmail}</span>
            </button>
          ) : (
            <button
              onClick={onOpenLogin}
              className="text-xs font-semibold px-4 py-2 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 hover:border-zinc-300 transition-all cursor-pointer"
            >
              Masuk Akun
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-zinc-950 flex items-center justify-center font-display font-bold text-xs text-white">
              b
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-sm tracking-tight text-zinc-900 hidden sm:inline">
                buat<span className="text-blue-600 font-extrabold">logoo</span>
              </span>
              <span className="px-1.2 py-0.5 rounded bg-blue-50 border border-blue-100 text-blue-600 text-[8px] font-extrabold uppercase tracking-widest select-none">
                beta
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Form Container */}
      <div className="max-w-5xl mx-auto w-full flex-grow flex items-center justify-center">
        <div className="w-full bg-white rounded-3xl border border-zinc-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[550px]">
          
          {/* Left Pane: Wizard Form Steps */}
          <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-zinc-200">
            
            {/* Step Counter Indicator */}
            <div className="flex items-center justify-between mb-6">
              <span className="text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                Langkah {step} dari 3
              </span>
              <div className="flex gap-1.5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-355 ${
                      i === step
                        ? 'w-6 bg-blue-600'
                        : i < step
                        ? 'w-2 bg-zinc-900'
                        : 'w-2 bg-zinc-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Steps Content Swapper */}
            <div className="flex-grow flex flex-col justify-center py-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.25 }}
                  className="space-y-6"
                >
                  
                  {/* STEP 1: Business Name */}
                  {step === 1 && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xl md:text-2xl font-display font-extrabold text-zinc-950">
                          Apa nama usaha atau merek Anda?
                        </label>
                      </div>
                      <input
                        type="text"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        placeholder="Contoh: Kopi Senja, Warung Berkah, Sprout"
                        className="w-full px-4 py-4 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-lg transition-all"
                        autoFocus
                      />
                    </div>
                  )}

                  {/* STEP 2: Business Category */}
                  {step === 2 && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xl md:text-2xl font-display font-extrabold text-zinc-950">
                          Pilih kategori bidang usaha Anda
                        </label>
                        <p className="text-sm text-zinc-400">
                          Membantu AI menyelaraskan metafora visual dan gaya logo yang paling sesuai.
                        </p>
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setDropdownOpen(!dropdownOpen)}
                          className="w-full px-4 py-4 rounded-xl border border-zinc-200 flex items-center justify-between bg-white text-left font-medium text-zinc-800 hover:border-zinc-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                          {category}
                          <ChevronDown className={`w-4 h-4 text-zinc-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                        </button>
                        
                        <AnimatePresence>
                          {dropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute top-[105%] left-0 w-full bg-white border border-zinc-200 rounded-xl shadow-xl z-30 max-h-56 overflow-y-auto"
                            >
                              {CATEGORIES.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => {
                                    setCategory(cat);
                                    setDropdownOpen(false);
                                  }}
                                  className="w-full px-4 py-3 text-left text-sm hover:bg-zinc-50 font-medium text-zinc-700 flex items-center justify-between"
                                >
                                  {cat}
                                  {category === cat && <Check className="w-4 h-4 text-blue-600" />}
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Logo Brief & Icon Preference */}
                  {step === 3 && (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-xl md:text-2xl font-display font-extrabold text-zinc-950">
                          Tulis ide lambang atau bentuk logo
                        </label>
                        <p className="text-sm text-zinc-400">
                          Sebutkan lambang/simbol konkret yang Anda inginkan (misalnya: daun, cangkir kopi, botol serum pipet) untuk memandu AI.
                        </p>
                      </div>

                      <textarea
                        value={logoBrief}
                        onChange={(e) => setLogoBrief(e.target.value)}
                        placeholder="Contoh: botol serum pipet, cangkir kopi"
                        rows={3}
                        className="w-full px-4 py-3 rounded-xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-base transition-all resize-none"
                        autoFocus
                      />

                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                          Pilihan Bentuk Populer
                        </span>
                        <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
                          {SUGGESTED_ICONS.map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setLogoBrief(item);
                              }}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all cursor-pointer ${
                                logoBrief.toLowerCase().trim() === item.toLowerCase()
                                  ? 'border-blue-600 bg-blue-50 text-blue-600'
                                  : 'border-zinc-200 hover:border-zinc-300 bg-zinc-50 text-zinc-600'
                              }`}
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-6 border-t border-zinc-100">
              <button
                type="button"
                onClick={handleBack}
                className="px-6 py-3 rounded-xl hover:bg-zinc-50 border border-zinc-200 text-zinc-700 font-semibold text-sm transition-colors"
              >
                Kembali
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={!canGoNext()}
                  className={`px-6 py-3 rounded-xl font-semibold text-sm transition-all flex items-center gap-1.5 ${
                    canGoNext()
                      ? 'bg-zinc-950 hover:bg-zinc-800 text-white shadow-md active:scale-95'
                      : 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
                  }`}
                >
                  Lanjutkan <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all flex items-center gap-1.5 shadow-md shadow-blue-500/20 active:scale-95 glow-hover"
                >
                  Buat Logo <Sparkles className="w-4 h-4 text-blue-300" />
                </button>
              )}
            </div>

          </div>

          {/* Right Pane: Spec Sheet & Prompt Preview */}
          <div className="lg:col-span-5 p-8 bg-zinc-50 flex flex-col justify-between">
            <div className="space-y-6">
              
              {/* Header */}
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-zinc-100 text-[10px] font-bold text-zinc-500 border border-zinc-200">
                  Draf Langsung
                </span>
                <h4 className="text-sm font-bold text-zinc-900">Rincian Identitas Merek</h4>
              </div>

              {/* Spec Sheet Table */}
              <div className="bg-white rounded-xl border border-zinc-200/80 p-4 space-y-3.5 shadow-sm">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400 font-medium">Nama Usaha</span>
                  <span className="font-bold text-zinc-800">{businessName || <span className="text-zinc-300 italic font-normal">Belum diisi...</span>}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400 font-medium">Kategori</span>
                  <span className="font-bold text-zinc-800">{category}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400 font-medium">Gaya Logo</span>
                  <span className="font-bold text-zinc-800">Pictorial (Ikon Gambar)</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400 font-medium">Warna Utama</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0" style={{ backgroundColor: primaryColor }} />
                    <span className="font-mono text-[10px] text-zinc-600 font-bold uppercase">Hitam Putih</span>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400 font-medium">Ide Bentuk</span>
                  <span className="font-bold text-zinc-800 capitalize max-w-[200px] truncate text-right">
                    {logoBrief || <span className="text-zinc-300 italic font-normal">Abstrak</span>}
                  </span>
                </div>
              </div>

              {/* STEP 6: Live Prompt Preview */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Info className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Perintah AI (Otomatis)</span>
                  {isTranslating && (
                    <span className="text-[9px] text-blue-500 font-semibold animate-pulse ml-auto">
                      Menerjemahkan ke Bahasa Inggris...
                    </span>
                  )}
                </div>
                <div className="bg-zinc-950 text-zinc-300 rounded-xl p-4 font-mono text-[11px] leading-relaxed select-all border border-zinc-800 max-h-36 overflow-y-auto">
                  {promptPreviewText}
                </div>
              </div>
            </div>

            {/* Bottom info helper */}
            <div className="pt-6 border-t border-zinc-200/50 flex items-center gap-2.5 text-zinc-400 text-xs leading-normal">
              <Sparkles className="w-4 h-4 text-blue-500 shrink-0 animate-pulse-slow" />
              <span>Klik buat logo untuk memproses desain Anda dengan teknologi kecerdasan buatan.</span>
            </div>

          </div>

        </div>
      </div>

      {/* Mini Footer */}
      <div className="max-w-6xl mx-auto w-full text-center text-zinc-400 text-[11px] mt-8">
        &copy; {new Date().getFullYear()} buatlogoo AI. Hak cipta dilindungi undang-undang.
      </div>

    </div>
  );
}
