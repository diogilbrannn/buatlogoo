import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, RotateCcw, Sparkles, Image, CheckCircle, LayoutGrid, Sun, Moon, Info, Check, Scissors } from 'lucide-react';
import confetti from 'canvas-confetti';
import { generateLogoSVG, generatePromptPreview } from '../utils/logoGenerator';
import type { LogoConfig } from '../utils/logoGenerator';

function makeWhiteTransparent(base64Png: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Png;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Png);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];
        const a = data[i+3];
        if (a > 0 && r > 240 && g > 240 && b > 240) {
          data[i+3] = 0; // Make transparent
        }
      }
      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (err) => reject(err);
  });
}

function convertSvgToPng(svgString: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const URL = window.URL || window.webkitURL || window;
    const blobURL = URL.createObjectURL(svgBlob);
    
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1000;
      const context = canvas.getContext('2d');
      if (context) {
        context.clearRect(0, 0, 1000, 1000);
        context.drawImage(image, 0, 0, 1000, 1000);
        resolve(canvas.toDataURL('image/png'));
      } else {
        resolve(blobURL);
      }
    };
    image.onerror = (err) => reject(err);
    image.src = blobURL;
  });
}

interface EraserCanvasProps {
  imageSrc: string;
  brushSize: number;
  onSaveState: (base64: string) => void;
}

function EraserCanvas({ imageSrc, brushSize, onSaveState }: EraserCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastX = useRef(0);
  const lastY = useRef(0);
  
  const [brushCoords, setBrushCoords] = useState({ x: 0, y: 0 });
  const [showCursor, setShowCursor] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(400);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;
    img.onload = () => {
      const size = 600;
      canvas.width = size;
      canvas.height = size;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
    };
  }, [imageSrc]);

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        setCanvasWidth(canvasRef.current.getBoundingClientRect().width);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0, localX: 0, localY: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX = 0;
    let clientY = 0;
    
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    
    return { x, y, localX: clientX - rect.left, localY: clientY - rect.top };
  };

  const startDrawing = (e: any) => {
    isDrawing.current = true;
    const { x, y } = getCoordinates(e);
    lastX.current = x;
    lastY.current = y;
  };

  const draw = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y, localX, localY } = getCoordinates(e);
    setBrushCoords({ x: localX, y: localY });
    setShowCursor(true);

    if (!isDrawing.current) return;

    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = (brushSize / canvasWidth) * canvas.width;
    ctx.globalCompositeOperation = 'destination-out';

    ctx.beginPath();
    ctx.moveTo(lastX.current, lastY.current);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastX.current = x;
    lastY.current = y;
  };

  const stopDrawing = () => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    onSaveState(canvas.toDataURL());
  };

  return (
    <div 
      className="relative w-full aspect-square max-w-[360px] max-h-[360px] rounded-2xl border border-zinc-200 bg-[#f4f4f5] bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:16px_16px] flex items-center justify-center overflow-hidden cursor-none"
      onMouseEnter={() => setShowCursor(true)}
      onMouseLeave={() => setShowCursor(false)}
    >
      <canvas
        ref={canvasRef}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
        className="w-full h-full object-contain"
      />
      {showCursor && (
        <div 
          className="absolute rounded-full border border-zinc-400 bg-black/10 pointer-events-none -translate-x-1/2 -translate-y-1/2"
          style={{
            left: brushCoords.x,
            top: brushCoords.y,
            width: brushSize,
            height: brushSize,
          }}
        />
      )}
    </div>
  );
}

interface ResultPageProps {
  config: LogoConfig;
  onReset: () => void;
  isLoggedIn: boolean;
  userEmail: string;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
}

const LOADING_STEPS = [
  { threshold: 0, text: 'Menganalisis profil usaha Anda...' },
  { threshold: 18, text: 'Merumuskan instruksi gambar AI...' },
  { threshold: 38, text: 'Merancang garis dasar ikon...' },
  { threshold: 58, text: 'Menyesuaikan palet warna logo...' },
  { threshold: 78, text: 'Menyusun tata letak teks nama merek...' },
  { threshold: 92, text: 'Menyusun file resolusi tinggi...' }
];

function colorizePNG(base64Png: string, colorHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.src = base64Png;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Png);
        return;
      }
      
      // Draw original image
      ctx.drawImage(img, 0, 0);
      
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      
      // Parse target color hex
      const rTarget = parseInt(colorHex.substring(1, 3), 16);
      const gTarget = parseInt(colorHex.substring(3, 5), 16);
      const bTarget = parseInt(colorHex.substring(5, 7), 16);
      
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i+1];
        const b = data[i+2];
        const a = data[i+3];
        
        if (a > 0) {
          const brightness = (r + g + b) / 3;
          // Apply color only to dark parts (brightness < 220)
          if (brightness < 220) {
            const t = brightness / 255; // factor 0 to 1
            data[i] = Math.round(rTarget * (1 - t) + 255 * t);
            data[i+1] = Math.round(gTarget * (1 - t) + 255 * t);
            data[i+2] = Math.round(bTarget * (1 - t) + 255 * t);
          }
        }
      }
      
      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = (err) => {
      reject(err);
    };
  });
}

function getSymbolPhilosophy(brief: string, category: string, style: string): string {
  const cleanBrief = (brief || '').toLowerCase();
  const cleanCat = (category || '').toLowerCase();
  const cleanStyle = (style || '').toLowerCase();
  
  // 1. Check for specific natural/visual icons first
  if (cleanBrief.includes('daun') || cleanBrief.includes('leaf') || cleanBrief.includes('pohon') || cleanBrief.includes('tanaman')) {
    return 'Simbol daun melambangkan pertumbuhan organik, kesegaran alami, keberlanjutan, serta komitmen ramah lingkungan. Sangat selaras untuk merepresentasikan awal bisnis yang segar, sehat, dan berkembang abadi.';
  }
  if (cleanBrief.includes('kopi') || cleanBrief.includes('coffee') || cleanBrief.includes('cangkir') || cleanBrief.includes('cangkir kopi')) {
    return 'Cangkir dan biji kopi merepresentasikan kehangatan, kenyamanan, fokus mental, dan energi sosial. Lambang ini melambangkan titik temu komunitas dan komitmen menyajikan kenikmatan berkualitas bagi pelanggan.';
  }
  if (cleanBrief.includes('roket') || cleanBrief.includes('rocket') || cleanBrief.includes('pesawat')) {
    return 'Bentuk roket melambangkan kecepatan, inovasi teknologi tinggi, lompatan pertumbuhan, serta tekad bulat bisnis Anda untuk meluncur cepat merebut puncak kesuksesan pasar.';
  }
  if (cleanBrief.includes('buku') || cleanBrief.includes('book') || cleanBrief.includes('pena') || cleanBrief.includes('pensil')) {
    return 'Lambang buku menggambarkan wawasan luas, kebijaksanaan intelektual, keterbukaan pikiran, serta fondasi terpercaya yang dibangun di atas keahlian dan pembelajaran berkelanjutan.';
  }
  if (cleanBrief.includes('serigala') || cleanBrief.includes('wolf') || cleanBrief.includes('rubah') || cleanBrief.includes('fox')) {
    return 'Siluet serigala melambangkan kepemimpinan yang tangguh, loyalitas kelompok kerja yang kokoh, ketajaman insting bisnis, serta keberanian mandiri dalam menembus persaingan.';
  }
  if (cleanBrief.includes('petir') || cleanBrief.includes('lightning') || cleanBrief.includes('kilat') || cleanBrief.includes('listrik')) {
    return 'Elemen petir melambangkan kekuatan dinamis, kecepatan respons, energi listrik yang menyala, serta daya dobrak inovatif yang siap menjadi pemicu perubahan di industri.';
  }
  if (cleanBrief.includes('gunung') || cleanBrief.includes('mountain') || cleanBrief.includes('bukit')) {
    return 'Simbol gunung menggambarkan kestabilan yang kokoh, daya tahan legendaris terhadap rintangan, kemegahan visi, serta pencapaian puncak prestasi karir bisnis yang agung.';
  }
  if (cleanBrief.includes('dunia') || cleanBrief.includes('globe') || cleanBrief.includes('bumi') || cleanBrief.includes('peta')) {
    return 'Bentuk bola dunia mewakili jangkauan pasar yang luas, konektivitas global tanpa batas, serta misi inklusif yang relevan bagi seluruh kalangan pelanggan.';
  }
  if (cleanBrief.includes('bintang') || cleanBrief.includes('star') || cleanBrief.includes('kilau')) {
    return 'Simbol bintang memancarkan kesempurnaan, kualitas bintang lima, harapan yang membimbing arah, serta prestasi gemilang yang menjadi inspirasi dan pusat perhatian publik.';
  }
  if (cleanBrief.includes('mahkota') || cleanBrief.includes('crown') || cleanBrief.includes('raja')) {
    return 'Mahkota mengekspresikan kualitas premium kelas atas, prestise eksklusif, kepemimpinan pasar yang diakui, serta keunggulan produk yang dinilai tinggi.';
  }
  if (cleanBrief.includes('hati') || cleanBrief.includes('heart') || cleanBrief.includes('cinta')) {
    return 'Bentuk hati melambangkan empati yang tulus, pelayanan yang ramah dari jiwa, kepedulian sosial, serta jalinan kasih sayang erat yang mendekatkan merek dengan hati pelanggan.';
  }
  if (cleanBrief.includes('perisai') || cleanBrief.includes('shield') || cleanBrief.includes('tameng') || cleanBrief.includes('benteng')) {
    return 'Siluet perisai melambangkan perlindungan terpercaya, keamanan data/finansial, komitmen menjaga integritas janji merek, serta ketahanan dari ancaman persaingan.';
  }
  if (cleanBrief.includes('serum') || cleanBrief.includes('pipet') || cleanBrief.includes('dropper') || cleanBrief.includes('botol') || cleanBrief.includes('skincare')) {
    return 'Ikon botol penetes serum mencerminkan kemurnian formula, sains kecantikan, perawatan pribadi yang intensif, kebersihan higienis, serta orisinalitas produk kesehatan kulit.';
  }
  if (cleanBrief.includes('bunga') || cleanBrief.includes('flower') || cleanBrief.includes('kembang') || cleanBrief.includes('mawar')) {
    return 'Bentuk kelopak bunga memancarkan keindahan alami, kelembutan, estetika kosmetik yang harum, mekarnya potensi bisnis, serta harmoni keanggunan hidup.';
  }
  if (cleanBrief.includes('roti') || cleanBrief.includes('bread') || cleanBrief.includes('donat') || cleanBrief.includes('cake')) {
    return 'Simbol roti melambangkan kemakmuran pangan, kelezatan buatan tangan yang hangat, tradisi resep kuliner yang diwariskan, serta pemenuhan kebutuhan energi harian.';
  }
  if (cleanBrief.includes('rumah') || cleanBrief.includes('home') || cleanBrief.includes('atap') || cleanBrief.includes('building') || cleanBrief.includes('gedung')) {
    return 'Simbol atap/bangunan melambangkan perlindungan, kenyamanan hunian, tempat bernaung yang aman, serta konstruksi bisnis yang kokoh dan berorientasi jangka panjang.';
  }

  // 2. Check for geometric shape-based keywords (very helpful for abstract styles!)
  if (cleanBrief.includes('kotak') || cleanBrief.includes('persegi') || cleanBrief.includes('box') || cleanBrief.includes('tumpuk') || cleanBrief.includes('layer') || cleanBrief.includes('hex') || cleanBrief.includes('segi') || cleanBrief.includes('kubus') || cleanBrief.includes('blok')) {
    return 'Siluet bentuk blok geometris/hexagonal yang saling bersusun melambangkan struktur organisasi yang solid, kekuatan kolaborasi antardivisi, stabilitas bisnis, serta fondasi kokoh yang siap menopang pertumbuhan skala besar.';
  }
  if (cleanBrief.includes('lingkaran') || cleanBrief.includes('bulat') || cleanBrief.includes('circle') || cleanBrief.includes('ring') || cleanBrief.includes('oval')) {
    return 'Bentuk melingkar yang mulus melambangkan kontinuitas usaha tanpa henti, kebulatan tekad tim, serta ekosistem pelayanan yang ramah dan menyeluruh bagi seluruh pelanggan Anda.';
  }
  if (cleanBrief.includes('segitiga') || cleanBrief.includes('triangle') || cleanBrief.includes('panah') || cleanBrief.includes('arrow') || cleanBrief.includes('chevron') || cleanBrief.includes('sudut')) {
    return 'Elemen bersudut runcing ke atas melambangkan arah kemajuan yang dinamis, ambisi besar untuk mendominasi pasar, kecepatan eksekusi, serta ketajaman fokus visi masa depan.';
  }
  if (cleanBrief.includes('garis') || cleanBrief.includes('line') || cleanBrief.includes('pita') || cleanBrief.includes('ribbon') || cleanBrief.includes('ulir')) {
    return 'Komposisi garis dinamis yang luwes menggambarkan fleksibilitas bisnis dalam beradaptasi, efisiensi alur operasional, serta koneksi erat yang menghubungkan nilai produk dengan kebutuhan konsumen.';
  }

  // 3. Fallback based on specific logo styles
  if (cleanStyle === 'lettermark') {
    return `Inisial huruf monogram mewakili identitas personal merek secara eksklusif. Desain ini dirancang sederhana agar mudah diingat, memancarkan wibawa kepemimpinan, serta kepraktisan modern yang berkelas tinggi.`;
  }
  if (cleanStyle === 'wordmark') {
    return `Desain berbasis logotype tipografi bersih ini menekankan transparansi identitas, kejelasan komunikasi merek, serta kejujuran dalam pelayanan. Fokus langsung pada nama memudahkan pembentukan top-of-mind brand awareness.`;
  }
  if (cleanStyle === 'emblem') {
    return `Format lencana/emblem melambangkan tradisi kualitas yang dipegang teguh, prestise keaslian produk, perlindungan konsumen yang diutamakan, serta otoritas keandalan di industri.`;
  }

  // 4. Default intelligent fallback combining business category context
  if (cleanCat.includes('restoran') || cleanCat.includes('kuliner') || cleanCat.includes('makanan') || cleanCat.includes('minuman')) {
    return 'Bentuk visual yang luwes dan seimbang melambangkan kelezatan rasa, keramahan penyajian, higienitas produk, serta kepuasan utama pelanggan dalam menikmati pengalaman kuliner yang istimewa.';
  }
  if (cleanCat.includes('kopi') || cleanCat.includes('kafe')) {
    return 'Simbol minimalis yang artistik ini melambangkan aroma kehangatan, inspirasi yang mengalir saat bersantai, keakraban sosial, serta kualitas seduhan terbaik yang menghidupkan suasana kafe.';
  }
  if (cleanCat.includes('teknologi') || cleanCat.includes('digital') || cleanCat.includes('komputer')) {
    return 'Garis geometris presisi dan modern melambangkan keandalan sistem digital, kecerdasan komputasi, inovasi tanpa henti, serta integrasi teknologi yang menyederhanakan kehidupan.';
  }
  if (cleanCat.includes('kesehatan') || cleanCat.includes('jamu') || cleanCat.includes('medis')) {
    return 'Bentuk yang harmonis melambangkan pemulihan kesehatan alami, kemurnian bahan herbal, keseimbangan jiwa dan raga, serta dedikasi tulus untuk kesejahteraan hidup.';
  }
  if (cleanCat.includes('fashion') || cleanCat.includes('busana') || cleanCat.includes('gaya')) {
    return 'Komposisi estetika yang modis melambangkan orisinalitas gaya, keindahan penampilan yang percaya diri, fleksibilitas tren, serta keunikan karakter pemakainya.';
  }

  // General ultimate fallback
  return 'Bentuk geometris minimalis yang terintegrasi rapi melambangkan profesionalisme modern, keseimbangan alur bisnis, kesederhanaan fokus, serta fondasi merek yang kokoh dan berkelanjutan.';
}

function getColorRecommendation(category: string): string {
  const cat = category.toLowerCase();
  if (cat.includes('restoran') || cat.includes('kuliner')) {
    return 'Jingga (Orange / #B45309) atau Merah Crimson (#BE123C). Warna hangat terbukti secara psikologis mampu merangsang nafsu makan, kehangatan rasa, keramahan, dan memicu antusiasme kuliner pelanggan.';
  }
  if (cat.includes('kopi') || cat.includes('kafe')) {
    return 'Emas Amber (#B45309) atau Cokelat hangat. Warna bumi ini melambangkan aroma khas biji kopi, ketenangan suasana kafe, serta keakraban bersantai yang nyaman.';
  }
  if (cat.includes('teknologi')) {
    return 'Biru Navy (#1E3A8A). Warna biru memancarkan rasa aman, kecerdasan teknologi tinggi, inovasi digital yang terpercaya, integritas kredibel, serta profesionalisme mutlak.';
  }
  if (cat.includes('fashion') || cat.includes('busana')) {
    return 'Pink Mawar (#DB2777) atau Hitam (#000000). Warna pink memicu ekspresi keindahan mode yang modis, sementara hitam memberikan sentuhan kemewahan klasik yang timeless.';
  }
  if (cat.includes('pendidikan')) {
    return 'Ungu Violet (#6D28D9) atau Biru Navy. Warna ini mewakili kedalaman wawasan intelektual, kebijaksanaan akademis, rasa hormat, serta inspirasi kreativitas belajar.';
  }
  if (cat.includes('kesehatan') || cat.includes('jamu')) {
    return 'Hijau Hutan (#15803D). Warna hijau adalah simbol alami kesembuhan herbal, energi kehidupan organik yang menyegarkan, higienitas, serta vitalitas kebugaran jasmani.';
  }
  if (cat.includes('kreatif') || cat.includes('desain')) {
    return 'Ungu Violet (#6D28D9) atau Emas Amber. Warna ungu melambangkan imajinasi orisinalitas tanpa batas, jiwa seni yang kental, keunikan gagasan, dan inovasi desain modern.';
  }
  if (cat.includes('olahraga')) {
    return 'Merah Crimson (#BE123C). Warna merah membakar determinasi kompetitif, gelora adrenalin pergerakan fisik yang cepat, ketangkasan, serta kekuatan stamina membara.';
  }
  return 'Hitam (#000000) atau Biru Navy (#1E3A8A). Warna-warna dasar netral ini melambangkan ketegasan posisi merek, fleksibilitas tinggi di berbagai media, kestabilan finansial, serta kekokohan bisnis.';
}

export default function ResultPage({ 
  config, 
  onReset,
  isLoggedIn,
  userEmail,
  onOpenLogin,
  onOpenProfile
}: ResultPageProps) {
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [activeStepText, setActiveStepText] = useState(LOADING_STEPS[0].text);
  const [previewBg, setPreviewBg] = useState<'light' | 'dark' | 'grid'>('grid');

  const containerRef = useRef<HTMLDivElement>(null);
  const hiddenLogoRef = useRef<HTMLDivElement>(null);
  const [mockupTab, setMockupTab] = useState<'logo' | 'tshirt' | 'bottle' | 'coffee' | 'signage' | 'card'>('logo');
  const [tshirtColor, setTshirtColor] = useState('#ffffff');
  
  const [customColor, setCustomColor] = useState('#000000');
  const [colorizedImage, setColorizedImage] = useState<string | null>(null);
  const [isVectorizing, setIsVectorizing] = useState(false);

  const renderLogoPreview = (className = "w-[60%] h-[60%] object-contain") => {
    if (config.generationMode === 'sd' && (colorizedImage || sdImage)) {
      return (
        <img 
          src={colorizedImage || sdImage || undefined} 
          alt={`${config.businessName} Logo`}
          className={className}
        />
      );
    } else {
      return (
        <div 
          className={`${className} flex items-center justify-center`}
          dangerouslySetInnerHTML={{ __html: logoSVGString }}
        />
      );
    }
  };

  // States for logo eraser (Pembersih Noda)
  const [showEraserModal, setShowEraserModal] = useState(false);
  const [eraserBrushSize, setEraserBrushSize] = useState(20);
  const [eraserImageSource, setEraserImageSource] = useState<string | null>(null);
  const [eraserHistory, setEraserHistory] = useState<string[]>([]);

  const handleOpenEraser = async () => {
    let source = colorizedImage || sdImage;
    if (!source) {
      try {
        source = await convertSvgToPng(logoSVGString);
      } catch (err) {
        console.error('Failed to convert SVG to PNG:', err);
        alert('Gagal membuka editor logo.');
        return;
      }
    }

    setLoading(true);
    try {
      const transparentSource = await makeWhiteTransparent(source);
      setEraserImageSource(transparentSource);
      setEraserHistory([transparentSource]);
      setShowEraserModal(true);
    } catch (err) {
      console.error('Failed to make background transparent:', err);
      setEraserImageSource(source);
      setEraserHistory([source]);
      setShowEraserModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveState = (base64: string) => {
    setEraserHistory((prev) => [...prev, base64]);
  };

  const handleUndo = () => {
    if (eraserHistory.length > 1) {
      const newHistory = eraserHistory.slice(0, -1);
      setEraserHistory(newHistory);
      setEraserImageSource(newHistory[newHistory.length - 1]);
    }
  };

  const handleResetEraser = () => {
    if (eraserHistory.length > 0) {
      const initial = eraserHistory[0];
      setEraserImageSource(initial);
      setEraserHistory([initial]);
    }
  };

  const handleSaveEraser = () => {
    if (eraserHistory.length > 0) {
      const current = eraserHistory[eraserHistory.length - 1];
      setSdImage(current);
      setColorizedImage(current);
      setShowEraserModal(false);
      confetti({
        particleCount: 80,
        spread: 60,
        colors: [customColor, '#2563eb', '#38bdf8']
      });
    }
  };

  // Dynamic logo SVG raw string
  const logoSVGString = generateLogoSVG({ ...config, color: customColor });

  const [sdImage, setSdImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Unique identifier for the current logo config (per-logo license key)
  const currentLogoId = `logo_${config.businessName}_${config.category}_${config.generationMode || 'local'}`
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_');

  const [hasPaid, setHasPaid] = useState<boolean>(() => {
    try {
      const paidLogosStr = localStorage.getItem('buatlogoo_paid_logos');
      const paidLogos = paidLogosStr ? JSON.parse(paidLogosStr) : [];
      return Array.isArray(paidLogos) && paidLogos.includes(currentLogoId);
    } catch {
      return false;
    }
  });

  const [activeModal, setActiveModal] = useState<'none' | 'payment'>('none');
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'va' | 'cc'>('qris');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handleStartPayment = () => {
    setIsProcessingPayment(true);
    setTimeout(() => {
      setIsProcessingPayment(false);
      setPaymentSuccess(true);
      setHasPaid(true);

      // Save current logo as paid in local storage array
      try {
        const paidLogosStr = localStorage.getItem('buatlogoo_paid_logos');
        const paidLogos = paidLogosStr ? JSON.parse(paidLogosStr) : [];
        if (Array.isArray(paidLogos)) {
          if (!paidLogos.includes(currentLogoId)) {
            paidLogos.push(currentLogoId);
            localStorage.setItem('buatlogoo_paid_logos', JSON.stringify(paidLogos));
          }
        } else {
          localStorage.setItem('buatlogoo_paid_logos', JSON.stringify([currentLogoId]));
        }
      } catch (err) {
        console.error('Failed to save paid logo ID:', err);
      }

      confetti({
        particleCount: 80,
        spread: 50,
        origin: { y: 0.6 }
      });
      setTimeout(() => {
        setActiveModal('none');
        setPaymentSuccess(false);
      }, 1500);
    }, 2000);
  };

  // Loading progress ticker
  useEffect(() => {
    let timer: ReturnType<typeof setInterval>;

    if (config.generationMode !== 'sd') {
      // Local SVG Mode Ticker
      if (loading) {
        timer = setInterval(() => {
          setProgress((prev) => {
            const next = prev + Math.floor(Math.random() * 8) + 4;
            if (next >= 100) {
              clearInterval(timer);
              setLoading(false);
              confetti({
                particleCount: 120,
                spread: 70,
                origin: { y: 0.6 },
                colors: [config.color, '#2563eb', '#09090b', '#38bdf8']
              });
              return 100;
            }
            const currentStep = [...LOADING_STEPS].reverse().find(step => next >= step.threshold);
            if (currentStep) setActiveStepText(currentStep.text);
            return next;
          });
        }, 120);
      }
    } else {
      // Stable Diffusion Mode Ticker + Fetch API
      let apiDone = false;
      let apiError: string | null = null;
      let returnedImage: string | null = null;

      const runPodFetch = async () => {
        try {
          const promptText = generatePromptPreview(config);
          const res = await fetch('http://localhost:3001/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: promptText })
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `Server error: ${res.status}`);
          }
          const data = await res.json();
          if (data.image) {
            returnedImage = data.image;
          } else {
            throw new Error("Gagal mengambil data gambar dari GPU server.");
          }
        } catch (err: any) {
          apiError = err.message || "Gagal terhubung ke GPU server local.";
        } finally {
          apiDone = true;
        }
      };

      runPodFetch();

      if (loading) {
        timer = setInterval(() => {
          setProgress((prev) => {
            if (apiDone) {
              clearInterval(timer);
              if (apiError) {
                setError(apiError);
                setLoading(false);
                return 0;
              } else {
                setSdImage(returnedImage);
                setColorizedImage(returnedImage);
                setLoading(false);
                confetti({
                  particleCount: 120,
                  spread: 70,
                  origin: { y: 0.6 },
                  colors: [config.color, '#2563eb', '#09090b', '#38bdf8']
                });
                return 100;
              }
            }

            const next = prev + Math.floor(Math.random() * 4) + 2;
            const capped = next > 90 ? 90 : next;
            const currentStep = [...LOADING_STEPS].reverse().find(step => capped >= step.threshold);
            if (currentStep) setActiveStepText(currentStep.text);
            return capped;
          });
        }, 150);
      }
    }

    return () => clearInterval(timer);
  }, [loading, config]);

  // Dynamic color changer hook
  useEffect(() => {
    if (!sdImage) return;
    
    if (customColor === '#000000') {
      setColorizedImage(sdImage);
      return;
    }
    
    colorizePNG(sdImage, customColor)
      .then(colorDataUrl => {
        setColorizedImage(colorDataUrl);
      })
      .catch(err => {
        console.error('Failed to colorize image:', err);
      });
  }, [customColor, sdImage]);

  // Client-side SVG to PNG export helper
  const handleDownloadPNG = () => {
    if (!isLoggedIn) {
      onOpenLogin();
      return;
    }
    if (!hasPaid) {
      setActiveModal('payment');
      return;
    }
    if (config.generationMode === 'sd') {
      const activeImage = colorizedImage || sdImage;
      if (!activeImage) return;
      const downloadLink = document.createElement('a');
      downloadLink.href = activeImage;
      downloadLink.download = `${config.businessName.toLowerCase()}-logo.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      return;
    }

    const svgElement = hiddenLogoRef.current?.querySelector('svg') || containerRef.current?.querySelector('svg');
    if (!svgElement) return;

    const svgString = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const URL = window.URL || window.webkitURL || window;
    const blobURL = URL.createObjectURL(svgBlob);
    
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1000;
      const context = canvas.getContext('2d');
      if (context) {
        context.clearRect(0, 0, canvas.width, canvas.height);
        if (previewBg === 'light') {
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);
        } else if (previewBg === 'dark') {
          context.fillStyle = '#09090b';
          context.fillRect(0, 0, canvas.width, canvas.height);
        }
        context.drawImage(image, 0, 0, 1000, 1000);
        
        const pngURL = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.href = pngURL;
        downloadLink.download = `${config.businessName.toLowerCase()}-logo.png`;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      }
    };
    image.src = blobURL;
  };

  // Direct Vector SVG download helper
  const handleDownloadSVG = async () => {
    if (!isLoggedIn) {
      onOpenLogin();
      return;
    }
    if (!hasPaid) {
      setActiveModal('payment');
      return;
    }
    if (config.generationMode === 'sd') {
      const activeImage = colorizedImage || sdImage;
      if (!activeImage) return;

      setIsVectorizing(true);
      try {
        const res = await fetch('http://localhost:3001/api/vectorize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: activeImage, color: customColor })
        });
        if (!res.ok) {
          throw new Error('Gagal melakukan tracing vektor.');
        }
        const data = await res.json();
        if (data.svg) {
          const blob = new Blob([data.svg], { type: 'image/svg+xml' });
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${config.businessName.toLowerCase()}-logo.svg`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        }
      } catch (err) {
        console.error(err);
        alert('Gagal mengekspor vektor SVG. Silakan coba kembali.');
      } finally {
        setIsVectorizing(false);
      }
      return;
    }

    // Local SVG Mode
    const blob = new Blob([logoSVGString], { type: 'image/svg+xml' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${config.businessName.toLowerCase()}-logo.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  if (error) {
    return (
      <div className="min-h-screen bg-grid-mesh bg-[#fafafa] py-12 px-6 flex flex-col justify-between">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between mb-8">
          <button
            onClick={onReset}
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> Mulai Baru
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

        <div className="max-w-md mx-auto w-full flex-grow flex items-center justify-center">
          <div className="w-full bg-white rounded-3xl border border-red-200/80 shadow-lg p-8 text-center space-y-6">
            <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
              <Info className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-zinc-900">Gagal Membuat Logo</h3>
              <p className="text-xs text-zinc-500 font-mono leading-relaxed break-all">{error}</p>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 text-left text-[11px] text-zinc-500 leading-normal">
              <strong className="text-zinc-700 block mb-1">Saran pemecahan masalah:</strong>
              <ul className="list-disc list-inside space-y-1">
                <li>Pastikan server lokal backend Anda sedang berjalan (`npm run dev`).</li>
                <li>Periksa kembali konfigurasi file `.env` di direktori utama Anda.</li>
                <li>Pastikan alamat URL RunPod GPU sedang aktif dan dapat diakses.</li>
              </ul>
            </div>
            <div className="flex gap-3">
              <button
                onClick={onReset}
                className="flex-1 py-3 px-4 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-800 font-semibold text-xs transition-colors"
              >
                Kembali
              </button>
              <button
                onClick={() => {
                  setError(null);
                  setLoading(true);
                  setProgress(0);
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-xs transition-colors"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto w-full text-center text-zinc-400 text-[11px] mt-8">
          &copy; {new Date().getFullYear()} buatlogoo AI. Hak cipta dilindungi undang-undang.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-grid-mesh bg-[#fafafa] py-12 px-6 flex flex-col justify-between">
      
      {/* Top navbar */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between mb-8">
        <button
          onClick={onReset}
          className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-500 hover:text-zinc-900 transition-colors"
        >
          <RotateCcw className="w-4 h-4" /> Buat Logo Baru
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

      {/* Loader screen or Results Presentation */}
      <div className="max-w-4xl mx-auto w-full flex-grow flex items-start md:items-center justify-center py-4 md:py-0">
        <AnimatePresence mode="wait">
          {loading ? (
            
            /* LOADING STATE SCREEN */
            <motion.div
              key="loader"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-3xl border border-zinc-200 shadow-xl p-8 text-center space-y-8"
            >
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                {/* Circular track loader */}
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="#f4f4f5"
                    strokeWidth="6"
                    fill="none"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r="40"
                    stroke="#2563eb"
                    strokeWidth="6"
                    fill="none"
                    strokeDasharray={251.2}
                    strokeDashoffset={251.2 - (251.2 * progress) / 100}
                    transition={{ ease: 'easeOut' }}
                  />
                </svg>
                <div className="absolute font-display font-black text-xl text-zinc-900">
                  {progress}%
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-zinc-900 flex items-center justify-center gap-2">
                  Menggambar Logo dengan AI <Sparkles className="w-4 h-4 text-blue-500 animate-spin" />
                </h3>
                {/* Animated status text */}
                <motion.p
                  key={activeStepText}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-xs text-zinc-500 font-mono h-4"
                >
                  {activeStepText}
                </motion.p>
              </div>

              {/* Incremental steps checkboxes */}
              <div className="border-t border-zinc-100 pt-6 text-left space-y-3">
                {LOADING_STEPS.slice(0, 4).map((stepObj) => {
                  const isChecked = progress > stepObj.threshold;
                  return (
                    <div
                      key={stepObj.text}
                      className={`flex items-center gap-3 text-xs transition-opacity ${
                        isChecked ? 'opacity-100 text-zinc-800' : 'opacity-30 text-zinc-400'
                      }`}
                    >
                      <CheckCircle
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isChecked ? 'text-emerald-500 fill-emerald-50' : 'text-zinc-300'
                        }`}
                      />
                      <span>{stepObj.text}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            
            /* RESULT PAGE SCREEN */
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="w-full flex flex-col md:grid md:grid-cols-12 gap-8 items-stretch"
            >
              {/* Left Side: Large interactive preview box */}
              <div className="md:col-span-8 flex flex-col gap-4">
                  
                  {/* Tab Mockups Selector */}
                  <div className="flex gap-1 overflow-x-auto pb-1.5 border-b border-zinc-200/60 mb-1 scrollbar-none">
                    {[
                      { id: 'logo', label: 'Logo Asli' },
                      { id: 'tshirt', label: 'Kaos UMKM' },
                      { id: 'bottle', label: 'Botol Kemasan' },
                      { id: 'coffee', label: 'Gelas Kopi' },
                      { id: 'signage', label: 'Papan Nama Toko' },
                      { id: 'card', label: 'Kartu Nama' },
                    ].map((tab) => {
                      const isActive = mockupTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setMockupTab(tab.id as any)}
                          className={`px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all border active:scale-[0.97] cursor-pointer ${
                            isActive
                              ? 'bg-zinc-950 text-white border-zinc-950 shadow-sm'
                              : 'bg-white text-zinc-600 hover:text-zinc-900 border-zinc-200 hover:border-zinc-300'
                          }`}
                        >
                          {isActive && tab.id !== 'logo' && <span className="inline-block w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse mr-1.5" />}
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {mockupTab === 'logo' ? (
                    <>
                      {/* Background Toggles */}
                      <div className="flex justify-between items-center bg-white border border-zinc-200 px-4 py-2.5 rounded-2xl shadow-sm">
                        <span className="text-xs font-bold text-zinc-500">Kanvas Pratinjau</span>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setPreviewBg('grid')}
                            className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                              previewBg === 'grid'
                                ? 'border-zinc-950 bg-zinc-950 text-white'
                                : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-600'
                            }`}
                            title="Latar Kotak-kotak"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setPreviewBg('light')}
                            className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                              previewBg === 'light'
                                ? 'border-zinc-950 bg-zinc-950 text-white'
                                : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-600'
                            }`}
                            title="Latar Terang"
                          >
                            <Sun className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setPreviewBg('dark')}
                            className={`p-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 ${
                              previewBg === 'dark'
                                ? 'border-zinc-950 bg-zinc-950 text-white'
                                : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-600'
                            }`}
                            title="Latar Gelap"
                          >
                            <Moon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Main Logo Canvas */}
                      <div
                        ref={containerRef}
                        className={`w-full aspect-square rounded-3xl border border-zinc-200 flex items-center justify-center p-6 sm:p-12 transition-all relative overflow-hidden shadow-md ${
                          previewBg === 'light'
                            ? 'bg-white'
                            : previewBg === 'dark'
                            ? 'bg-zinc-950'
                            : 'bg-white bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] [background-size:20px_20px]'
                        }`}
                      >
                        {/* Decorative frame corner highlights */}
                        <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-zinc-300/40" />
                        <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-zinc-300/40" />
                        <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-zinc-300/40" />
                        <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-zinc-300/40" />
                        
                        {renderLogoPreview("w-[70%] h-[70%] object-contain rounded-2xl transition-transform duration-350 hover:scale-105")}
                      </div>
                    </>
                  ) : mockupTab === 'tshirt' ? (
                    <>
                      {/* T-Shirt Color Selector */}
                      <div className="flex justify-between items-center bg-white border border-zinc-200 px-4 py-2.5 rounded-2xl shadow-sm">
                        <span className="text-xs font-bold text-zinc-500">Warna Kaos Mockup</span>
                        <div className="flex gap-2">
                          {[
                            { code: '#ffffff', name: 'Putih' },
                            { code: '#18181b', name: 'Hitam' },
                            { code: '#71717a', name: 'Abu-abu' },
                            { code: '#1e3a8a', name: 'Biru Navy' },
                            { code: '#7f1d1d', name: 'Merah Maroon' }
                          ].map((c) => (
                            <button
                              key={c.code}
                              onClick={() => setTshirtColor(c.code)}
                              className={`w-6 h-6 rounded-full border transition-transform ${
                                tshirtColor === c.code ? 'scale-125 ring-2 ring-blue-500/20 border-zinc-950' : 'border-zinc-300 hover:scale-110'
                              }`}
                              style={{ backgroundColor: c.code }}
                              title={c.name}
                            />
                          ))}
                        </div>
                      </div>

                      {/* T-Shirt Mockup */}
                      <div className="relative w-full aspect-square bg-[#eaeaea] rounded-3xl flex items-center justify-center overflow-hidden border border-zinc-200 shadow-md">
                        <div className="w-[80%] h-[80%] flex items-center justify-center">
                          <svg viewBox="0 0 500 500" className="w-full h-full drop-shadow-xl transition-all duration-300">
                            <path d="M 150 70 C 180 55, 320 55, 350 70 L 440 120 L 390 200 L 350 180 L 350 450 L 150 450 L 150 180 L 110 200 L 60 120 Z" fill={tshirtColor} stroke="#cbd5e1" strokeWidth="2.5" />
                            {/* Sleeve folds */}
                            <path d="M 150 180 L 120 126" stroke="#94a3b8" strokeWidth="3" opacity="0.3" />
                            <path d="M 350 180 L 380 126" stroke="#94a3b8" strokeWidth="3" opacity="0.3" />
                            {/* Collar line */}
                            <path d="M 200 64 C 220 75, 280 75, 300 64" fill="none" stroke="#94a3b8" strokeWidth="3.5" opacity="0.4" />
                            {/* Shadow contours */}
                            <path d="M 150 70 C 180 55, 320 55, 350 70 L 440 120 L 390 200 L 350 180 L 350 450 L 150 450 L 150 180 L 110 200 L 60 120 Z" fill="black" opacity="0.04" />
                          </svg>
                        </div>
                        {/* Logo chest placement */}
                        <div className="absolute top-[32%] left-[38%] w-[24%] h-[24%] flex items-center justify-center pointer-events-none">
                          {renderLogoPreview("w-full h-full object-contain opacity-85 mix-blend-multiply")}
                        </div>
                      </div>
                    </>
                  ) : mockupTab === 'bottle' ? (
                    <div className="relative w-full aspect-square bg-[#f4f4f5] rounded-3xl flex items-center justify-center overflow-hidden border border-zinc-200 shadow-md">
                      <div className="absolute top-10 w-[240px] h-[240px] rounded-full bg-amber-500/5 blur-3xl" />
                      
                      <div className="w-[50%] h-[75%] flex flex-col items-center justify-center relative">
                        <svg viewBox="0 0 200 400" className="w-full h-full drop-shadow-2xl">
                          {/* Squeeze bulb */}
                          <path d="M 85 40 C 85 20, 115 20, 115 40 Z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.5" />
                          {/* Dropper Cap Ribbed */}
                          <rect x="75" y="40" width="50" height="35" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
                          {[...Array(6)].map((_, i) => (
                            <line key={i} x1={79 + i * 8.2} y1="42" x2={79 + i * 8.2} y2="73" stroke="#cbd5e1" strokeWidth="1.5" />
                          ))}
                          {/* Neck */}
                          <rect x="85" y="75" width="30" height="15" fill="#e2e8f0" opacity="0.6" />
                          
                          {/* Amber Glass Body */}
                          <rect x="40" y="90" width="120" height="260" rx="20" fill="#3e2723" />
                          {/* Highlights */}
                          <path d="M 50 110 L 50 330" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.12" />
                          <path d="M 150 110 L 150 330" stroke="#000000" strokeWidth="4" strokeLinecap="round" opacity="0.3" />
                          
                          {/* Label wrap */}
                          <rect x="45" y="140" width="110" height="150" fill="#ffffff" rx="4" />
                          <rect x="45" y="275" width="110" height="8" fill="#f8fafc" />
                        </svg>
                        
                        {/* Logo on Label */}
                        <div className="absolute top-[44%] left-[28%] w-[44%] h-[26%] flex flex-col items-center justify-center pointer-events-none">
                          {renderLogoPreview("w-full h-full object-contain max-h-[90px]")}
                          <div className="text-[6px] font-sans font-bold text-zinc-400 mt-2.5 uppercase tracking-widest leading-none">{config.businessName}</div>
                        </div>
                      </div>
                    </div>
                  ) : mockupTab === 'coffee' ? (
                    <div className="relative w-full aspect-square bg-[#faf8f5] rounded-3xl flex items-center justify-center overflow-hidden border border-zinc-200 shadow-md">
                      <div className="absolute bottom-[8%] w-[190px] h-[15px] bg-black/10 rounded-full blur-md" />
                      
                      <div className="w-[50%] h-[75%] flex flex-col items-center justify-center relative">
                        <svg viewBox="0 0 200 400" className="w-full h-full drop-shadow-xl">
                          {/* Black Lid */}
                          <path d="M 40 80 L 160 80 L 153 58 C 151 51, 146 48, 138 48 L 62 48 C 54 48, 49 51, 47 58 Z" fill="#18181b" />
                          <rect x="34" y="73" width="132" height="10" rx="3" fill="#27272a" />
                          <rect x="92" y="40" width="16" height="8" rx="2" fill="#18181b" />
                          
                          {/* Cup Body (kraft) */}
                          <path d="M 45 83 L 60 340 C 61 350, 68 355, 78 355 L 122 355 C 132 355, 139 350, 140 340 L 155 83 Z" fill="#d7ccc8" />
                          
                          {/* Sleeve */}
                          <path d="M 48 140 L 152 140 L 144 260 L 56 260 Z" fill="#8d6e63" opacity="0.95" />
                          {/* Ribbed Cardboard texture */}
                          {[...Array(12)].map((_, i) => {
                            const xStart = 54 + i * 8.4;
                            const xEnd = 60 + i * 7.1;
                            return (
                              <line key={i} x1={xStart} y1="144" x2={xEnd} y2="256" stroke="#5d4037" strokeWidth="1.2" opacity="0.25" />
                            );
                          })}
                          
                          {/* Sticker logo background */}
                          <circle cx="100" cy="200" r="30" fill="#ffffff" />
                        </svg>
                        
                        {/* Logo on Coffee sticker */}
                        <div className="absolute top-[44%] left-[36%] w-[28%] h-[20%] flex items-center justify-center pointer-events-none">
                          {renderLogoPreview("w-full h-full object-contain max-h-[50px]")}
                        </div>
                      </div>
                    </div>
                  ) : mockupTab === 'signage' ? (
                    <div className="relative w-full aspect-square bg-[#d4d4d8] rounded-3xl flex flex-col items-center justify-center overflow-hidden border border-zinc-200 shadow-md">
                      {/* Wall lines */}
                      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] bg-[size:100%_35px]" />
                      
                      <div className="w-[85%] h-[85%] flex items-center justify-center relative">
                        <svg viewBox="0 0 400 400" className="w-full h-full">
                          {/* Sign bracket structure */}
                          <path d="M 50 150 L 220 150 M 50 110 C 100 110, 115 150, 130 150" fill="none" stroke="#18181b" strokeWidth="6" strokeLinecap="round" />
                          <line x1="50" y1="80" x2="50" y2="220" stroke="#18181b" strokeWidth="10" strokeLinecap="round" />
                          {/* Chains */}
                          <line x1="115" y1="150" x2="115" y2="190" stroke="#3f3f46" strokeWidth="3.5" />
                          <line x1="185" y1="150" x2="185" y2="190" stroke="#3f3f46" strokeWidth="3.5" />
                          
                          {/* Signboard shadow */}
                          <rect x="94" y="194" width="112" height="112" rx="16" fill="black" opacity="0.15" filter="blur(5px)" />
                          
                          {/* White signboard plate */}
                          <rect x="90" y="190" width="110" height="110" rx="15" fill="#ffffff" stroke="#18181b" strokeWidth="3" />
                        </svg>
                        
                        {/* Logo on signboard */}
                        <div className="absolute top-[52%] left-[27%] w-[21%] h-[21%] flex items-center justify-center pointer-events-none">
                          {renderLogoPreview("w-full h-full object-contain max-h-[60px]")}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* BUSINESS CARD MOCKUP */
                    <div className="relative w-full aspect-square bg-[#f3f4f6] rounded-3xl flex flex-col items-center justify-center p-6 overflow-hidden border border-zinc-200 gap-5 shadow-md">
                      {/* Card 1: Front (Minimalist, centered logo) */}
                      <div className="w-[85%] max-w-[280px] aspect-[1.586/1] bg-white rounded-xl shadow-md border border-zinc-200/60 p-6 flex items-center justify-center relative transition-transform hover:-translate-y-1 duration-300">
                        <div className="absolute top-3 left-4 text-[7px] font-sans text-zinc-400 font-extrabold uppercase tracking-widest">{config.category}</div>
                        <div className="w-[45%] h-[45%] flex items-center justify-center">
                          {renderLogoPreview("w-full h-full object-contain max-h-[50px]")}
                        </div>
                      </div>
                      
                      {/* Card 2: Back (Information layout) */}
                      <div className="w-[85%] max-w-[280px] aspect-[1.586/1] bg-zinc-900 text-white rounded-xl shadow-md border border-zinc-800 p-5 flex flex-col justify-between relative transition-transform hover:-translate-y-1 duration-300">
                        <div className="flex justify-between items-start">
                          <div className="space-y-0.5">
                            <h4 className="text-[10px] font-display font-extrabold tracking-tight text-white">{config.businessName}</h4>
                            <p className="text-[6px] text-blue-400 font-semibold uppercase tracking-wider">{config.category}</p>
                          </div>
                          {/* Tiny logo */}
                          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center">
                            {renderLogoPreview("w-full h-full object-contain mix-blend-multiply")}
                          </div>
                        </div>
                        
                        <div className="space-y-0.5 text-[6px] text-zinc-400 border-t border-zinc-800 pt-2">
                          <div className="flex justify-between">
                            <span>Owner</span>
                            <span className="text-zinc-200 font-medium">Pemilik Bisnis</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Kontak</span>
                            <span className="text-zinc-200 font-medium">+62 812-3456-7890</span>
                          </div>
                          <div className="flex justify-between">
                            <span>E-mail</span>
                            <span className="text-zinc-200 font-medium">halo@merekmu.com</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

              {/* Right Side: Settings & Download Console */}
              <div className="md:col-span-4 bg-white border border-zinc-200 rounded-3xl shadow-sm p-6 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  
                  {/* Success tag */}
                  <div className="space-y-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase tracking-widest border border-emerald-100">
                      Pembuatan Selesai
                    </span>
                    <h3 className="text-xl font-display font-extrabold text-zinc-950">
                      Desain Logo UMKM Anda
                    </h3>
                  </div>

                  {/* Settings specs review */}
                  <div className="space-y-3 pt-4 border-t border-zinc-100">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Rincian Identitas</span>
                      <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-3 text-xs space-y-2.5">
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Nama Usaha</span>
                          <span className="font-semibold text-zinc-800">{config.businessName}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Kategori</span>
                          <span className="font-semibold text-zinc-800">{config.category}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-500">Gaya Logo</span>
                          <span className="font-semibold text-zinc-800">Pictorial (Ikon Gambar)</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Ubah Warna Logo</span>
                      <div className="flex flex-wrap gap-2 items-center">
                        {[
                          { name: 'Hitam', hex: '#000000' },
                          { name: 'Biru Navy', hex: '#1e3a8a' },
                          { name: 'Merah Crimson', hex: '#be123c' },
                          { name: 'Hijau Hutan', hex: '#15803d' },
                          { name: 'Emas Amber', hex: '#b45309' },
                          { name: 'Pink Mawar', hex: '#db2777' },
                          { name: 'Ungu Violet', hex: '#6d28d9' }
                        ].map((preset) => (
                          <button
                            key={preset.hex}
                            onClick={() => setCustomColor(preset.hex)}
                            className={`w-7 h-7 rounded-full border relative flex items-center justify-center transition-all hover:scale-110 active:scale-95 ${
                              customColor.toLowerCase() === preset.hex.toLowerCase()
                                ? 'border-zinc-950 scale-105 shadow-sm ring-2 ring-zinc-900/10'
                                : 'border-zinc-200 hover:border-zinc-300'
                            }`}
                            style={{ backgroundColor: preset.hex }}
                            title={preset.name}
                          >
                            {customColor.toLowerCase() === preset.hex.toLowerCase() && (
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            )}
                          </button>
                        ))}
                        
                        {/* Custom Color Picker Button */}
                        <div className="relative w-7 h-7 rounded-full border border-zinc-200 hover:border-zinc-300 flex items-center justify-center bg-zinc-50 hover:bg-zinc-100 transition-all hover:scale-110 cursor-pointer overflow-hidden group">
                          <div 
                            className="w-5 h-5 rounded-full bg-gradient-to-tr from-red-500 via-green-500 to-blue-500 shadow-[inset_0_1px_3px_rgba(0,0,0,0.1)]"
                            style={{ 
                              background: !['#000000', '#1e3a8a', '#be123c', '#15803d', '#b45309', '#db2777', '#6d28d9'].some(hex => hex.toLowerCase() === customColor.toLowerCase()) 
                                ? customColor 
                                : undefined 
                            }}
                          />
                          <input
                            type="color"
                            value={customColor}
                            onChange={(e) => setCustomColor(e.target.value)}
                            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                            title="Pilih Warna Kustom"
                          />
                        </div>
                      </div>
                      {!['#000000', '#1e3a8a', '#be123c', '#15803d', '#b45309', '#db2777', '#6d28d9'].some(hex => hex.toLowerCase() === customColor.toLowerCase()) && (
                        <div className="text-[10px] text-zinc-500 font-mono font-medium">
                          Warna aktif: <span className="uppercase text-zinc-800 font-bold">{customColor}</span>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Actions Console */}
                <div className="space-y-3 pt-6 border-t border-zinc-100">
                  <button
                    onClick={handleDownloadPNG}
                    className="w-full py-4.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-zinc-950/20 active:scale-[0.98] glow-hover"
                  >
                    <Image className="w-4 h-4" /> Unduh PNG Transparan
                  </button>

                  <button
                    onClick={handleDownloadSVG}
                    disabled={isVectorizing}
                    className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 active:scale-[0.98]"
                  >
                    <Download className={`w-4 h-4 text-zinc-400 ${isVectorizing ? 'animate-spin' : ''}`} /> 
                    {isVectorizing ? 'Memproses Vektor...' : 'Ekspor Vektor SVG'}
                  </button>

                  <button
                    onClick={handleOpenEraser}
                    className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-200 font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-sm active:scale-[0.98]"
                  >
                    <Scissors className="w-4 h-4 text-zinc-400" /> Hapus Bagian / Noda
                  </button>

                  <button
                    onClick={onReset}
                    className="w-full py-3.5 px-4 rounded-xl bg-white hover:bg-zinc-50 text-zinc-500 hover:text-zinc-800 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Buat Logo Baru
                  </button>
                </div>

              </div>

              {/* Full Width: Filosofi Desain & Warna Card */}
              <div className="col-span-12">
                <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm space-y-4 text-left">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Sparkles className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <h4 className="font-display font-extrabold text-sm text-zinc-950">Filosofi & Makna Desain</h4>
                      <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Interpretasi Simbolik Merek {config.businessName}</p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-zinc-100 text-xs leading-relaxed text-zinc-600">
                    {/* Left Column: Symbol Meaning */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-zinc-900 block text-xs">Arti Lambang Visual</span>
                      <p>{getSymbolPhilosophy(config.logoBrief || config.iconPreference, config.category, config.style)}</p>
                    </div>
                    
                    {/* Right Column: Color Recommendation */}
                    <div className="space-y-1.5">
                      <span className="font-bold text-zinc-900 block text-xs">Rekomendasi Warna</span>
                      <p>{getColorRecommendation(config.category)}</p>
                    </div>
                  </div>
                </div>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer copyright */}
      <div className="max-w-6xl mx-auto w-full text-center text-zinc-400 text-[11px] mt-8">
        &copy; {new Date().getFullYear()} buatlogoo AI. Logo bebas digunakan komersial penuh untuk UMKM.
      </div>

      {/* Payment Modal Overlay */}
      <AnimatePresence>
        {activeModal === 'payment' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl border border-zinc-200 shadow-2xl p-6 relative flex flex-col gap-5 text-left"
            >
              {/* Close Button */}
              <button 
                onClick={() => setActiveModal('none')}
                className="absolute top-4 right-4 w-7 h-7 rounded-full bg-zinc-50 hover:bg-zinc-100 flex items-center justify-center border border-zinc-200 text-zinc-400 hover:text-zinc-700 transition-colors"
                disabled={isProcessingPayment}
              >
                &times;
              </button>

              <div className="space-y-1.5 pr-6">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold uppercase tracking-widest border border-emerald-100">
                  Pembayaran Lisensi
                </span>
                <h3 className="text-xl font-display font-extrabold text-zinc-950">
                  Buka Lisensi Master Logo
                </h3>
                <p className="text-xs text-zinc-400">
                  Akses instan berkas lengkap Resolusi Tinggi PNG & Vektor SVG saja.
                </p>
              </div>

              {paymentSuccess ? (
                /* SUCCESS STATE */
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="py-12 flex flex-col items-center justify-center text-center space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                    <Check className="w-8 h-8 stroke-[3]" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-zinc-900 text-base">Pembayaran Berhasil!</h4>
                    <p className="text-xs text-zinc-500">Mempersiapkan link download untuk Anda...</p>
                  </div>
                </motion.div>
              ) : (
                /* CHECKOUT STATE */
                <>
                  {/* Order Spec Panel */}
                  <div className="bg-zinc-50 border border-zinc-100 rounded-2xl p-4 flex flex-col gap-3">
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800">Paket Lisensi Tunggal</h4>
                        <p className="text-[10px] text-zinc-400 mt-0.5">Logo Merek: {config.businessName}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-zinc-400 line-through">Rp250.000</span>
                        <span className="text-sm font-extrabold text-zinc-900">Rp49.999</span>
                      </div>
                    </div>
                    <div className="border-t border-zinc-200/60 pt-2.5 space-y-1.5">
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>File Vektor Asli (SVG) - Bebas Skala</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>PNG Transparan Resolusi Tinggi (1000x1000px)</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                        <span>Hak Cipta Penuh untuk Komersial (Media Sosial, Cetak, dll.)</span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-500 block">Pilih Metode Pembayaran</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'qris' as const, label: 'QRIS' },
                        { id: 'va' as const, label: 'Transfer VA' },
                        { id: 'cc' as const, label: 'Kartu Kredit' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`py-2 px-3 text-center rounded-xl border text-xs font-semibold transition-all ${
                            paymentMethod === opt.id
                              ? 'border-zinc-950 bg-zinc-950 text-white shadow-sm'
                              : 'border-zinc-200 hover:border-zinc-300 text-zinc-600 bg-white'
                          }`}
                          disabled={isProcessingPayment}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Payment Detail Content */}
                  <div className="min-h-[140px] flex items-center justify-center border border-zinc-100 rounded-2xl bg-zinc-50/50 p-4">
                    {paymentMethod === 'qris' && (
                      <div className="text-center space-y-3 flex flex-col items-center">
                        {/* Mock QR Code representation */}
                        <div className="w-28 h-28 bg-white border border-zinc-200 rounded-xl p-2.5 flex items-center justify-center shadow-inner relative group overflow-hidden">
                          <svg className="w-full h-full text-zinc-900" viewBox="0 0 100 100">
                            {/* Outer boundary squares */}
                            <rect x="5" y="5" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="6" />
                            <rect x="11" y="11" width="13" height="13" fill="currentColor" />
                            <rect x="70" y="5" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="6" />
                            <rect x="76" y="11" width="13" height="13" fill="currentColor" />
                            <rect x="5" y="70" width="25" height="25" fill="none" stroke="currentColor" strokeWidth="6" />
                            <rect x="11" y="76" width="13" height="13" fill="currentColor" />
                            {/* Abstract QR Noise dots */}
                            <rect x="40" y="15" width="8" height="8" fill="currentColor" />
                            <rect x="52" y="5" width="12" height="6" fill="currentColor" />
                            <rect x="40" y="32" width="16" height="6" fill="currentColor" />
                            <rect x="15" y="45" width="12" height="8" fill="currentColor" />
                            <rect x="42" y="48" width="6" height="14" fill="currentColor" />
                            <rect x="58" y="42" width="14" height="6" fill="currentColor" />
                            <rect x="78" y="48" width="10" height="12" fill="currentColor" />
                            <rect x="48" y="72" width="8" height="18" fill="currentColor" />
                            <rect x="70" y="75" width="14" height="8" fill="currentColor" />
                            <circle cx="50" cy="50" r="8" className="fill-blue-600" />
                          </svg>
                        </div>
                        <p className="text-[10px] text-zinc-400 font-medium max-w-[200px]">
                          Pindai kode QRIS di atas menggunakan aplikasi e-wallet atau m-banking Anda.
                        </p>
                      </div>
                    )}

                    {paymentMethod === 'va' && (
                      <div className="w-full space-y-3">
                        <div className="space-y-1 bg-white border border-zinc-200/80 rounded-xl p-3 text-xs">
                          <div className="flex justify-between items-center text-zinc-400 text-[10px] uppercase font-bold tracking-wider">
                            <span>Bank Transfer VA</span>
                            <span className="text-blue-600">BCA</span>
                          </div>
                          <div className="flex justify-between items-center pt-2">
                            <span className="text-zinc-500">Nomor VA</span>
                            <span className="font-mono font-bold text-zinc-900 text-sm">8830 1928 3746 1222</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-zinc-500">Nama Penerima</span>
                            <span className="font-semibold text-zinc-800">BUATLOGOO AI MEREK</span>
                          </div>
                        </div>
                        <p className="text-[9px] text-zinc-400 text-center leading-normal">
                          Silakan lakukan transfer sesuai nominal Rp 49.000 ke nomor Virtual Account di atas.
                        </p>
                      </div>
                    )}

                    {paymentMethod === 'cc' && (
                      <div className="w-full space-y-2">
                        <input
                          type="text"
                          placeholder="Nomor Kartu (4111 2222 3333 4444)"
                          className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs"
                          disabled={isProcessingPayment}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="MM/YY"
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs text-center"
                            disabled={isProcessingPayment}
                          />
                          <input
                            type="text"
                            placeholder="CVV"
                            className="w-full px-3 py-2 rounded-xl border border-zinc-200 bg-white text-xs text-center"
                            disabled={isProcessingPayment}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Payment Call To Action */}
                  <button
                    onClick={handleStartPayment}
                    disabled={isProcessingPayment}
                    className="w-full py-4 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-zinc-950/20 active:scale-[0.98] disabled:opacity-75"
                  >
                    {isProcessingPayment ? (
                      <>
                        <Sparkles className="w-4 h-4 text-blue-400 animate-spin" />
                        <span>Memverifikasi Pembayaran...</span>
                      </>
                    ) : (
                      <>
                        <span>Bayar Sekarang (Rp 49.000)</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Eraser Editor Modal Overlay */}
      <AnimatePresence>
        {showEraserModal && eraserImageSource && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl border border-zinc-200 shadow-2xl p-6 relative flex flex-col gap-5 text-left"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold uppercase tracking-widest border border-blue-100">
                  Pembersih Logo AI
                </span>
                <h3 className="text-xl font-display font-extrabold text-zinc-950 mt-1">
                  Hapus Noda / Bagian Logo
                </h3>
                <p className="text-xs text-zinc-400">
                  Usap langsung di canvas untuk menghapus garis atau bagian yang kurang pas.
                </p>
              </div>

              {/* Editor Workspace */}
              <div className="flex items-center justify-center py-2">
                <EraserCanvas
                  imageSrc={eraserImageSource}
                  brushSize={eraserBrushSize}
                  onSaveState={handleSaveState}
                />
              </div>

              {/* Brush size and edit actions */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-zinc-500">
                    <span>Ukuran Penghapus</span>
                    <span>{eraserBrushSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="60"
                    value={eraserBrushSize}
                    onChange={(e) => setEraserBrushSize(Number(e.target.value))}
                    className="w-full h-1.5 bg-zinc-200 rounded-lg appearance-none cursor-pointer accent-zinc-900"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleUndo}
                    disabled={eraserHistory.length <= 1}
                    className="flex-1 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-bold disabled:opacity-50 transition-colors"
                  >
                    Urungkan (Undo)
                  </button>
                  <button
                    onClick={handleResetEraser}
                    disabled={eraserHistory.length <= 1}
                    className="flex-1 py-2 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-bold disabled:opacity-50 transition-colors"
                  >
                    Reset Gambar
                  </button>
                </div>
              </div>

              {/* Footer actions */}
              <div className="flex gap-3 border-t border-zinc-100 pt-4 mt-2">
                <button
                  onClick={() => setShowEraserModal(false)}
                  className="flex-1 py-3 rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-sm font-semibold transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveEraser}
                  className="flex-1 py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors shadow-md"
                >
                  Simpan Perubahan
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Logo SVG for PNG download triggers when mockups are active */}
      <div ref={hiddenLogoRef} style={{ display: 'none' }} dangerouslySetInnerHTML={{ __html: logoSVGString }} />

    </div>
  );
}
