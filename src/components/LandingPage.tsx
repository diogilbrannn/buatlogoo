import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Cpu, Download, Check } from 'lucide-react';

interface LandingPageProps {
  onStartGenerator: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
}

export default function LandingPage({ 
  onStartGenerator,
  isLoggedIn,
  userEmail,
  onOpenLogin,
  onOpenProfile
}: LandingPageProps) {
  const [userCount, setUserCount] = useState(0);
  const [logoCount, setLogoCount] = useState(0);

  useEffect(() => {
    let targetUser = 0;
    const accountsData = localStorage.getItem('buatlogoo_native_accounts');
    if (accountsData) {
      try {
        const parsed = JSON.parse(accountsData);
        if (Array.isArray(parsed)) {
          targetUser = parsed.length;
        }
      } catch (e) {
        // ignore
      }
    }
    const targetLogo = parseInt(localStorage.getItem('buatlogoo_generated_logo_count') || '0', 10);

    let startTimestamp: number | null = null;
    const duration = 1000; // 1 second animation

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      
      setUserCount(Math.floor(progress * targetUser));
      setLogoCount(Math.floor(progress * targetLogo));

      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };

    window.requestAnimationFrame(step);
  }, []);

  const formatCount = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };
  // Pre-generate a few beautiful examples to show off in the gallery and hero mockup
  // List of real logo examples scattered around the Hero showcase
  const scatteredLogos = [
    { src: '/imagescontohlogo/buki-logo.png', x: -180, y: -130, size: 'w-[110px] h-[110px]', rotate: -18, delay: 0.1 },
    { src: '/imagescontohlogo/cokol-logo-3.png', x: 170, y: -130, size: 'w-[125px] h-[125px]', rotate: 15, delay: 0.2 },
    { src: '/imagescontohlogo/kopiiiii-logo.png', x: -130, y: 130, size: 'w-[115px] h-[115px]', rotate: -10, delay: 0.3 },
    { src: '/imagescontohlogo/kopikoko-logo.png', x: 180, y: 100, size: 'w-[130px] h-[130px]', rotate: 16, delay: 0.4 },
    { src: '/imagescontohlogo/kuee-logo.png', x: -200, y: 0, size: 'w-[95px] h-[95px]', rotate: -25, delay: 0.5 },
    { src: '/imagescontohlogo/manai-logo-2.png', x: 60, y: -180, size: 'w-[80px] h-[80px]', rotate: 8, delay: 0.6 },
    { src: '/imagescontohlogo/mania-logo.png', x: -70, y: -170, size: 'w-[85px] h-[85px]', rotate: -8, delay: 0.7 },
    { src: '/imagescontohlogo/minii-logo-2.png', x: 30, y: 150, size: 'w-[90px] h-[90px]', rotate: 12, delay: 0.8 },
    { src: '/imagescontohlogo/moni-logo-3.png', x: -10, y: -20, size: 'w-[155px] h-[155px]', rotate: -4, delay: 0 },
    { src: '/imagescontohlogo/permen-logo.png', x: 160, y: -20, size: 'w-[100px] h-[100px]', rotate: -12, delay: 0.9 },
  ];

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as any } }
  };



  return (
    <div className="relative min-h-screen bg-grid-mesh bg-[#fafafa]">
      {/* Decorative top ambient light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[-300px] left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-blue-500/10 blur-[120px]" />
      </div>

      {/* Header / Navbar */}
      <header className="sticky top-0 z-50 bg-white/60 backdrop-blur-md border-b border-zinc-200/50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-zinc-950 flex items-center justify-center font-display font-bold text-lg text-white">
              b
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-xl tracking-tight text-zinc-900">
                buat<span className="text-blue-600 font-extrabold">logoo</span>
              </span>
              <span className="px-1.5 py-0.5 rounded-md bg-blue-50 border border-blue-100 text-blue-600 text-[9px] font-extrabold uppercase tracking-widest select-none">
                beta
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8">
            <a href="#how-it-works" className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">Cara Kerja</a>
            <a href="#pricing" className="text-sm font-medium text-zinc-600 hover:text-zinc-900 transition-colors">Pilihan Harga</a>
          </nav>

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

            <button
              onClick={onStartGenerator}
              className="text-xs font-semibold px-4 py-2 rounded-lg bg-zinc-950 text-white hover:bg-zinc-800 transition-all flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
            >
              Buat Logo Sekarang <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24 md:pt-24 md:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Text */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100/80 text-blue-600">
              <Sparkles className="w-3.5 h-3.5 animate-pulse-slow" />
              <span className="text-[11px] font-bold uppercase tracking-wider">Minimalisme Berbasis AI</span>
            </div>

            <h1 className="font-display text-5xl md:text-6xl font-extrabold tracking-tight text-zinc-950 leading-[1.08] max-w-xl mx-auto lg:mx-0">
              Buat Logo Minimalis <br />
              <span className="text-gradient">UMKM dengan AI</span>
            </h1>

            <p className="text-zinc-500 text-lg md:text-xl font-normal leading-relaxed max-w-md mx-auto lg:mx-0">
              Ciptakan logo minimalis yang indah dan profesional dalam hitungan detik. 
              Tanpa perlu keahlian desain. Sangat cocok untuk UMKM Indonesia.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={onStartGenerator}
                className="w-full sm:w-auto px-8 py-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-base transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-zinc-950/20 active:scale-[0.98] glow-hover"
              >
                Buat Logo Sekarang <Sparkles className="w-4 h-4 text-blue-400" />
              </button>
            </div>

            {/* Quick social proof / trust items */}
            <div className="pt-6 border-t border-zinc-200/50 flex flex-wrap justify-center lg:justify-start gap-x-8 gap-y-3 opacity-60">
              <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                <Check className="w-4 h-4 text-emerald-500" /> Ekspor file PNG & SVG
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                <Check className="w-4 h-4 text-emerald-500" /> Uji coba gratis tersedia
              </div>
            </div>

            {/* Stats Counter Bar */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-x-6 gap-y-2 mt-4 pt-4 border-t border-zinc-200/30">
              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-zinc-400 shrink-0">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <div className="flex items-baseline gap-1 text-xs">
                  <span className="font-extrabold text-zinc-800 text-sm">{formatCount(userCount)}</span>
                  <span className="text-zinc-500 font-medium">Pengguna</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-zinc-400 shrink-0">
                  <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
                  <path d="M14 2v4a2 2 0 0 0 2 2h4" />
                  <path d="M10 9H8" />
                  <path d="M16 13H8" />
                  <path d="M16 17H8" />
                </svg>
                <div className="flex items-baseline gap-1 text-xs">
                  <span className="font-extrabold text-zinc-800 text-sm">{formatCount(logoCount)}</span>
                  <span className="text-zinc-500 font-medium">Logo</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Showcase Mockup */}
          <div className="lg:col-span-5 flex justify-center items-center w-full">
            <div className="relative w-full max-w-[500px] aspect-square">
              {/* Decorative back layers */}
              <div className="absolute inset-0 bg-blue-100/40 rounded-[2.5rem] blur-3xl -z-10" />
              
              {/* Scattered Real Logo Example Cards */}
              <div className="relative w-full h-full flex items-center justify-center">
                {scatteredLogos.map((logo, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, scale: 0.6, rotate: logo.rotate }}
                    animate={{ 
                      opacity: 1, 
                      scale: 1,
                      x: logo.x,
                      y: logo.y,
                      rotate: logo.rotate
                    }}
                    transition={{ duration: 0.8, delay: logo.delay, ease: [0.16, 1, 0.3, 1] as any }}
                    whileHover={{ 
                      scale: 1.15, 
                      rotate: logo.rotate * 0.3,
                      zIndex: 50,
                      transition: { duration: 0.2 } 
                    }}
                    className={`absolute ${logo.size} bg-white rounded-[1.5rem] shadow-[0_15px_35px_-10px_rgba(0,0,0,0.12)] border border-zinc-200/50 p-3 flex items-center justify-center cursor-pointer select-none active:scale-[0.98]`}
                  >
                    <img 
                      src={logo.src} 
                      alt="Contoh Logo Asli" 
                      className="w-full h-full object-contain filter hover:brightness-105 transition-all"
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 border-y border-zinc-200/50 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-zinc-900 tracking-tight">
              Buat Logo Profesional dalam 3 Langkah
            </h2>
            <p className="text-zinc-500">
              Mesin AI kami merancang identitas visual sederhana yang mudah diingat pelanggan.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
              className="group p-8 rounded-2xl bg-zinc-50 border border-zinc-200/60 hover:border-zinc-300 hover:bg-zinc-100/50 transition-all flex flex-col justify-between"
            >
              <div className="space-y-6">
                <div className="w-12 h-12 rounded-xl bg-zinc-950 flex items-center justify-center text-white shadow-md">
                  <Cpu className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-zinc-900">1. Deskripsikan Usaha Anda</h3>
                  <p className="text-sm leading-relaxed text-zinc-500">
                    Masukkan nama bisnis, pilih kategori bidang usaha Anda, dan ketik ide bentuk logo yang diinginkan.
                  </p>
                </div>
              </div>
              <span className="block mt-8 text-xs font-bold text-zinc-400 group-hover:text-blue-600 transition-colors">LANGKAH PERTAMA</span>
            </motion.div>

            {/* Card 2 */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
              className="group p-8 rounded-2xl bg-zinc-50 border border-zinc-200/60 hover:border-zinc-300 hover:bg-zinc-100/50 transition-all flex flex-col justify-between"
            >
              <div className="space-y-6">
                <div className="w-12 h-12 rounded-xl bg-zinc-950 flex items-center justify-center text-white shadow-md">
                  <Sparkles className="w-5 h-5 text-blue-400" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-zinc-900">2. AI Merancang Konsep</h3>
                  <p className="text-sm leading-relaxed text-zinc-500">
                    Kecerdasan buatan (AI) akan secara instan menghasilkan vektor khusus yang cocok dengan profil UMKM Anda.
                  </p>
                </div>
              </div>
              <span className="block mt-8 text-xs font-bold text-zinc-400 group-hover:text-blue-600 transition-colors">LANGKAH KEDUA</span>
            </motion.div>

            {/* Card 3 */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={itemVariants}
              className="group p-8 rounded-2xl bg-zinc-50 border border-zinc-200/60 hover:border-zinc-300 hover:bg-zinc-100/50 transition-all flex flex-col justify-between"
            >
              <div className="space-y-6">
                <div className="w-12 h-12 rounded-xl bg-zinc-950 flex items-center justify-center text-white shadow-md">
                  <Download className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold text-zinc-900">3. Unduh File PNG</h3>
                  <p className="text-sm leading-relaxed text-zinc-500">
                    Ekspor hasil logo Anda langsung dalam resolusi tinggi yang siap dipakai untuk media sosial, web, maupun cetak kemasan.
                  </p>
                </div>
              </div>
              <span className="block mt-8 text-xs font-bold text-zinc-400 group-hover:text-blue-600 transition-colors">LANGKAH KETIGA</span>
            </motion.div>
          </div>
        </div>
      </section>



      {/* Pricing Section */}
      <section id="pricing" className="py-24 border-t border-zinc-200/50 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-xl mx-auto space-y-4 mb-16">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold text-zinc-900 tracking-tight">
              Satu Harga, Akses Selamanya
            </h2>
            <p className="text-zinc-500">
              Buat dan uji rancangan logo sepuasnya secara gratis. Hanya bayar saat Anda menyukai hasilnya dan ingin mengunduh berkas lengkap.
            </p>
          </div>

          <div className="max-w-xl mx-auto">
            {/* Pay Per Logo Card */}
            <div className="bg-zinc-950 rounded-3xl border border-zinc-800 p-8 flex flex-col justify-between relative overflow-hidden text-white shadow-2xl">
              {/* Subtle top indicator */}
              <div className="absolute top-0 right-0 px-4 py-1.5 bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-widest rounded-bl-xl">
                Promo UMKM
              </div>

              <div>
                <div className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Lisensi Unduhan Vektor</div>
                <div className="flex items-center gap-3.5 mb-6 flex-wrap">
                  <span className="text-2xl font-display font-bold text-zinc-500 line-through">Rp250.000</span>
                  <span className="text-4xl font-display font-extrabold text-white">Rp49.999</span>
                  <span className="text-zinc-400 text-xs font-semibold px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800">Sekali Bayar</span>
                </div>
                <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
                  Dapatkan seluruh file master logo pilihan Anda untuk kebutuhan promosi digital, cetak kemasan, kaos, maupun papan nama toko tanpa batas.
                </p>

                <ul className="space-y-4 mb-8">
                  <li className="flex items-center gap-3 text-sm text-zinc-300">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span><strong>Resolusi Tinggi PNG</strong> (Latar belakang transparan untuk sosmed/web)</span>
                  </li>
                  <li className="flex items-center gap-3 text-sm text-zinc-300">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span><strong>Vektor SVG Asli</strong> (Dapat diperbesar tanpa pecah untuk kebutuhan cetak)</span>
                  </li>

                </ul>
              </div>

              <button
                onClick={onStartGenerator}
                className="w-full py-4 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base transition-colors mt-auto text-center shadow-lg shadow-blue-500/20 active:scale-[0.98]"
              >
                Mulai Buat Logo Sekarang
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* Credit Badge */}
      <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 py-10 border-t border-zinc-200/50 bg-[#fafafa]">
        <span className="text-sm font-medium text-zinc-500">Product by</span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {/* Instagram Pill */}
          <a
            href="https://instagram.com/diogilbran_"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-md"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-pink-500 via-red-500 to-yellow-500 p-[1.5px] flex items-center justify-center overflow-hidden">
              <img 
                src="/images/FotoDioGilbran.jpg" 
                alt="diogilbran_" 
                className="w-full h-full rounded-full object-cover" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent && !parent.querySelector('.avatar-fallback')) {
                    const fallback = document.createElement('div');
                    fallback.className = 'avatar-fallback w-full h-full rounded-full bg-zinc-950 flex items-center justify-center text-[9px] font-extrabold text-zinc-200';
                    fallback.innerText = 'D';
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            <span className="text-xs font-bold text-zinc-100 tracking-tight">diogilbran_</span>
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-3.5 h-3.5 text-pink-500 shrink-0"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
          </a>

          {/* Portfolio Pill */}
          <a
            href="https://diogilbran.netlify.app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 border border-zinc-800 text-white hover:bg-zinc-800 transition-all hover:scale-105 active:scale-95 shadow-md"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 p-[1.5px] flex items-center justify-center overflow-hidden">
              <img 
                src="/images/FotoDioGilbran.jpg" 
                alt="diogilbran.netlify.app" 
                className="w-full h-full rounded-full object-cover" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent && !parent.querySelector('.web-avatar-fallback')) {
                    const fallback = document.createElement('div');
                    fallback.className = 'web-avatar-fallback w-full h-full rounded-full bg-zinc-950 flex items-center justify-center text-[9px] font-extrabold text-blue-400';
                    fallback.innerText = 'W';
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            <span className="text-xs font-bold text-zinc-100 tracking-tight">diogilbran.netlify.app</span>
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="w-3.5 h-3.5 text-blue-400 shrink-0"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" x2="22" y1="12" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </a>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-zinc-50 border-t border-zinc-200/60 py-16">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-zinc-950 flex items-center justify-center font-display font-bold text-sm text-white">
                b
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-bold text-lg tracking-tight text-zinc-900">
                  buat<span className="text-blue-600 font-extrabold">logoo</span>
                </span>
                <span className="px-1.2 py-0.5 rounded bg-blue-50 border border-blue-100 text-blue-600 text-[8px] font-extrabold uppercase tracking-widest select-none">
                  beta
                </span>
              </div>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Membantu pemilik bisnis UMKM di Indonesia melahirkan identitas visual yang profesional, berkelas, dan elegan berbasis AI.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Tentang</h4>
            <ul className="space-y-2 text-xs text-zinc-500">
              <li><a href="#how-it-works" className="hover:text-zinc-900">Cara Kerja</a></li>
              <li><a href="#pricing" className="hover:text-zinc-900">Harga</a></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Pertanyaan Umum</h4>
            <ul className="space-y-2 text-xs text-zinc-500">
              <li><span className="cursor-pointer hover:text-zinc-900">File apa saja yang saya dapatkan?</span></li>
              <li><span className="cursor-pointer hover:text-zinc-900">Apakah boleh digunakan komersial?</span></li>
              <li><span className="cursor-pointer hover:text-zinc-900">Apakah bisa refund?</span></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-900">Kebijakan</h4>
            <ul className="space-y-2 text-xs text-zinc-500">
              <li><span className="cursor-pointer hover:text-zinc-900">Kebijakan Privasi</span></li>
              <li><span className="cursor-pointer hover:text-zinc-900">Ketentuan Layanan</span></li>
              <li><span className="cursor-pointer hover:text-zinc-900">Lisensi</span></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-6 mt-12 pt-6 border-t border-zinc-200/50 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <span>&copy; {new Date().getFullYear()} buatlogoo AI. Hak cipta dilindungi undang-undang.</span>
          <div className="flex gap-4">
            <span className="cursor-pointer hover:text-zinc-900">Twitter</span>
            <span className="cursor-pointer hover:text-zinc-900">GitHub</span>
            <span className="cursor-pointer hover:text-zinc-900">Discord</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
