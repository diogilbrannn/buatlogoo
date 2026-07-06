import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut } from 'lucide-react';
import { useGoogleLogin } from '@react-oauth/google';
import confetti from 'canvas-confetti';
import LandingPage from './components/LandingPage';
import GeneratorApp from './components/GeneratorApp';
import ResultPage from './components/ResultPage';
import AdminDashboard from './components/AdminDashboard';
import type { LogoConfig } from './utils/logoGenerator';

type ScreenState = 'landing' | 'generator' | 'result' | 'admin';

const pageVariants = {
  initial: { opacity: 0, y: 15 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as any } },
  exit: { opacity: 0, y: -15, transition: { duration: 0.3 } }
};

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('landing');


  const [logoConfig, setLogoConfig] = useState<LogoConfig>({
    businessName: '',
    category: 'Technology',
    style: 'combination',
    color: '#2563eb',
    iconPreference: '',
    generationMode: 'local'
  });

  // Global Auth states
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('buatlogoo_is_logged_in') === 'true';
  });
  const [userEmail, setUserEmail] = useState<string>(() => {
    return localStorage.getItem('buatlogoo_user_email') || '';
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Admin Auth states
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('buatlogoo_is_admin_logged_in') === 'true';
  });
  const [showAdminAuthModal, setShowAdminAuthModal] = useState(false);
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [adminAuthError, setAdminAuthError] = useState('');

  // Auth states
  const [authError, setAuthError] = useState('');

  // Feedback states
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackCategory, setFeedbackCategory] = useState('Saran Fitur');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const handleSendFeedback = () => {
    const feedbackList = JSON.parse(localStorage.getItem('buatlogoo_user_feedback') || '[]');
    const newFeedback = {
      id: `fb-${Date.now()}`,
      rating: feedbackRating,
      category: feedbackCategory,
      comment: feedbackComment,
      email: userEmail || 'Anonim',
      timestamp: new Date().toISOString()
    };
    feedbackList.push(newFeedback);
    localStorage.setItem('buatlogoo_user_feedback', JSON.stringify(feedbackList));

    setFeedbackSuccess(true);
    confetti({
      particleCount: 80,
      spread: 60,
      colors: ['#2563eb', '#38bdf8', '#10b981']
    });

    // Close modal after 2.5 seconds
    setTimeout(() => {
      setShowFeedbackModal(false);
    }, 2500);
  };

  const getAccounts = () => {
    const localData = localStorage.getItem('buatlogoo_native_accounts');
    const currentUserEmail = localStorage.getItem('buatlogoo_user_email') || '';
    
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((u: any) => 
            u.email && 
            u.email.toLowerCase() === currentUserEmail.toLowerCase() &&
            u.id && 
            u.id.length >= 10
          );
          if (filtered.length !== parsed.length) {
            localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(filtered));
          }
          return filtered;
        }
      } catch {
        // fall through
      }
    }
    
    if (currentUserEmail) {
      const activeUser = [{
        id: `usr-${Date.now()}`,
        email: currentUserEmail,
        tier: 'Free',
        status: 'Active',
        quotaUsed: 0,
        quotaLimit: 10,
        joinedDate: new Date().toISOString().split('T')[0]
      }];
      localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(activeUser));
      return activeUser;
    }
    
    const defaults: any[] = [];
    localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(defaults));
    return defaults;
  };

  // Official Google OAuth hook callback
  const loginWithGoogle = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: {
            Authorization: `Bearer ${tokenResponse.access_token}`
          }
        });
        const profile = await res.json();
        
        if (profile.email) {
          const accounts = getAccounts();
          const found = accounts.find((acc: any) => acc.email.toLowerCase() === profile.email.toLowerCase());
          
          if (found) {
            if (found.status === 'Suspended') {
              setAuthError('Akun Google Anda dinonaktifkan (Banned) oleh Admin.');
              return;
            }
          } else {
            // Auto register the Google account in our local db
            const newAcc = {
              id: `usr-${Date.now()}`,
              email: profile.email,
              tier: 'Free',
              status: 'Active',
              quotaUsed: 0,
              quotaLimit: 10,
              joinedDate: new Date().toISOString().split('T')[0]
            };
            accounts.push(newAcc);
            localStorage.setItem('buatlogoo_native_accounts', JSON.stringify(accounts));
          }

          setIsLoggedIn(true);
          setUserEmail(profile.email);
          localStorage.setItem('buatlogoo_is_logged_in', 'true');
          localStorage.setItem('buatlogoo_user_email', profile.email);
          if (profile.picture) {
            localStorage.setItem('buatlogoo_user_avatar', profile.picture);
          }
          setAuthError('');
          setShowAuthModal(false);
        }
      } catch (err) {
        console.error('Failed fetching user profile from Google:', err);
        setAuthError('Gagal memproses otentikasi Google UserInfo.');
      }
    },
    onError: (err) => {
      console.error('Google Sign-in failed:', err);
      setAuthError('Batal atau Gagal masuk dengan akun Google.');
    }
  });

  const handleStartGenerator = () => {
    setScreen('generator');
  };

  const handleGenerate = (config: LogoConfig) => {
    setLogoConfig(config);
    // Increment the generated logo count in localStorage
    const currentCount = parseInt(localStorage.getItem('buatlogoo_generated_logo_count') || '0', 10);
    localStorage.setItem('buatlogoo_generated_logo_count', (currentCount + 1).toString());
    setScreen('result');
  };

  const handleBackToLanding = () => {
    setScreen('landing');
  };

  const handleReset = () => {
    setScreen('generator');
  };
  const handleCloseAuthModal = () => {
    setShowAuthModal(false);
    setAuthError('');
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUserEmail('');
    localStorage.removeItem('buatlogoo_is_logged_in');
    localStorage.removeItem('buatlogoo_user_email');
    setShowProfileModal(false);
  };

  const handleOpenAdmin = () => {
    if (isAdminLoggedIn) {
      setScreen('admin');
    } else {
      setShowAdminAuthModal(true);
    }
  };

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('admin')) {
      handleOpenAdmin();
      // Clean up URL parameter to keep it clean in address bar
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [isAdminLoggedIn]);

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminEmailInput === 'admin@buatlogoo.com' && adminPasswordInput === 'admin123') {
      setIsAdminLoggedIn(true);
      localStorage.setItem('buatlogoo_is_admin_logged_in', 'true');
      setAdminAuthError('');
      setAdminEmailInput('');
      setAdminPasswordInput('');
      setShowAdminAuthModal(false);
      setScreen('admin');
    } else {
      setAdminAuthError('Kredensial Admin tidak valid. Gunakan admin@buatlogoo.com & admin123.');
    }
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    localStorage.removeItem('buatlogoo_is_admin_logged_in');
    setScreen('landing');
  };



  return (
    <div className="min-h-screen text-zinc-950 font-sans">
      <AnimatePresence mode="wait">
        {screen === 'landing' && (
          <motion.div
            key="landing"
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
          >
            <LandingPage 
              onStartGenerator={handleStartGenerator} 
              isLoggedIn={isLoggedIn}
              userEmail={userEmail}
              onOpenLogin={() => { setShowAuthModal(true); setAuthMode('login'); }}
              onOpenProfile={() => setShowProfileModal(true)}
            />
          </motion.div>
        )}

        {screen === 'generator' && (
          <motion.div
            key="generator"
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
          >
            <GeneratorApp 
              onGenerate={handleGenerate} 
              onBack={handleBackToLanding} 
              isLoggedIn={isLoggedIn}
              userEmail={userEmail}
              onOpenLogin={() => { setShowAuthModal(true); setAuthMode('login'); }}
              onOpenProfile={() => setShowProfileModal(true)}
            />
          </motion.div>
        )}

        {screen === 'result' && (
          <motion.div
            key="result"
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
          >
            <ResultPage 
              config={logoConfig} 
              onReset={handleReset} 
              isLoggedIn={isLoggedIn}
              userEmail={userEmail}
              onOpenLogin={() => { setShowAuthModal(true); setAuthMode('login'); }}
              onOpenProfile={() => setShowProfileModal(true)}
            />
          </motion.div>
        )}

        {screen === 'admin' && (
          <motion.div
            key="admin"
            variants={pageVariants}
            initial="initial"
            animate="enter"
            exit="exit"
          >
            <AdminDashboard 
              onBackToLanding={handleBackToLanding} 
              onAdminLogout={handleAdminLogout}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Auth Modal Overlay */}
      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl border border-zinc-200 shadow-2xl p-10 relative flex flex-col items-center text-center gap-6"
            >
              {/* Close Button */}
              <button 
                onClick={handleCloseAuthModal}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-400 hover:text-zinc-700 transition-colors text-lg"
              >
                &times;
              </button>

              <div className="space-y-2 mt-4">
                <h3 className="text-3xl font-sans font-extrabold text-zinc-950 tracking-tight">
                  {authMode === 'login' ? 'Sign in' : 'Create account'}
                </h3>
                <p className="text-sm text-zinc-500 font-medium">
                  {authMode === 'login' 
                    ? 'Sign in to your account to continue'
                    : 'Get started with your free account'}
                </p>
              </div>

              {authError && (
                <div className="w-full p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="w-full mt-2 py-3.5 px-5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 font-semibold text-sm transition-all flex items-center justify-center gap-3 active:scale-[0.98] shadow-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>
                  {authMode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}
                </span>
              </button>

              <div className="text-sm text-zinc-500 pt-4 mt-2">
                {authMode === 'login' ? (
                  <span>
                    Don't have an account?{' '}
                    <button 
                      onClick={() => { setAuthMode('register'); setAuthError(''); }}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      Sign up
                    </button>
                  </span>
                ) : (
                  <span>
                    Already have an account?{' '}
                    <button 
                      onClick={() => { setAuthMode('login'); setAuthError(''); }}
                      className="text-blue-600 font-bold hover:underline"
                    >
                      Sign in
                    </button>
                  </span>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

        {/* Global Profile Details Modal Overlay */}
        <AnimatePresence>
          {showProfileModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-sm bg-white rounded-3xl border border-zinc-200 shadow-2xl p-6 relative flex flex-col gap-5 text-left"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowProfileModal(false)}
                className="absolute top-4 right-4 w-7 h-7 rounded-full bg-zinc-50 hover:bg-zinc-100 flex items-center justify-center border border-zinc-200 text-zinc-400 hover:text-zinc-700 transition-colors font-semibold text-lg"
              >
                &times;
              </button>

              {/* Profile Meta Header */}
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-display font-extrabold text-lg uppercase shadow-inner">
                  {userEmail.substring(0, 2)}
                </div>
                <div>
                  <h4 className="font-display font-extrabold text-sm text-zinc-900">Akun Pengguna</h4>
                  <p className="text-xs text-zinc-500 font-semibold">{userEmail}</p>
                </div>
              </div>



              {/* Actions Footer */}
              <button
                onClick={handleLogout}
                className="w-full mt-2 py-3 rounded-xl border border-zinc-200 bg-white hover:bg-red-50 hover:border-red-200 text-zinc-700 hover:text-red-600 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5" /> Keluar Akun
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Global Admin Auth Modal Overlay */}
      <AnimatePresence>
        {showAdminAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-sm bg-zinc-900 rounded-3xl border border-zinc-800 shadow-2xl p-6 relative flex flex-col gap-4 text-left text-zinc-100"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowAdminAuthModal(false)}
                className="absolute top-4 right-4 w-7 h-7 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center border border-zinc-700 text-zinc-400 hover:text-zinc-100 transition-colors font-semibold text-lg"
              >
                &times;
              </button>

              <div className="space-y-1.5 pr-6">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-red-950 border border-red-900/60 text-red-400 text-[10px] font-extrabold uppercase tracking-widest">
                  Gated Admin Access
                </span>
                <h3 className="text-xl font-display font-extrabold text-white">
                  Otorisasi Kontrol Panel
                </h3>
                <p className="text-xs text-zinc-400">
                  Masukkan email dan password administrator untuk membuka dasbor pengawasan.
                </p>
              </div>

              {adminAuthError && (
                <div className="p-3 rounded-xl bg-red-950 border border-red-900/60 text-red-400 text-xs font-semibold leading-relaxed">
                  {adminAuthError}
                </div>
              )}

              <form onSubmit={handleAdminLoginSubmit} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 block">Email Admin</label>
                  <input
                    type="email"
                    required
                    value={adminEmailInput}
                    onChange={(e) => setAdminEmailInput(e.target.value)}
                    placeholder="admin@buatlogoo.com"
                    className="w-full px-3 py-3 rounded-xl bg-zinc-950 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm text-zinc-200 transition-all"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-400 block">Password</label>
                  <input
                    type="password"
                    required
                    value={adminPasswordInput}
                    onChange={(e) => setAdminPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-3 rounded-xl bg-zinc-950 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 text-sm text-zinc-200 transition-all"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full mt-2 py-3 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-md active:scale-[0.98]"
                >
                  Otorisasi & Masuk
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Feedback Widget */}
      {screen !== 'admin' && (
        <button
          onClick={() => {
            setFeedbackSuccess(false);
            setFeedbackComment('');
            setFeedbackRating(5);
            setFeedbackCategory('Saran Fitur');
            setShowFeedbackModal(true);
          }}
          className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-zinc-950 hover:bg-zinc-800 text-white flex items-center justify-center shadow-2xl transition-all hover:scale-110 active:scale-95 group"
          title="Kirim Masukan / Feedback"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5 group-hover:rotate-12 transition-transform"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
      )}

      {/* Feedback Modal Overlay */}
      <AnimatePresence>
        {showFeedbackModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl border border-zinc-200 shadow-2xl p-6 relative flex flex-col gap-4 text-left"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowFeedbackModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600 transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>

              {!feedbackSuccess ? (
                <>
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold uppercase tracking-widest border border-blue-100">
                      Feedback Pengguna
                    </span>
                    <h3 className="text-xl font-display font-extrabold text-zinc-950 mt-1">
                      Bantu Kami Menjadi Lebih Baik
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Kirim masukan, saran, atau temuan bug Anda untuk pengembangan buatlogoo AI.
                    </p>
                  </div>

                  {/* Rating Selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-500 block">Bagaimana pengalaman Anda?</label>
                    <div className="flex items-center justify-between px-2 py-3 bg-zinc-50 rounded-2xl border border-zinc-200/60">
                      {[
                        { val: 1, emo: '😡', lbl: 'Buruk' },
                        { val: 2, emo: '🙁', lbl: 'Kurang' },
                        { val: 3, emo: '😐', lbl: 'Cukup' },
                        { val: 4, emo: '🙂', lbl: 'Bagus' },
                        { val: 5, emo: '😍', lbl: 'Puas!' }
                      ].map((item) => (
                        <button
                          key={item.val}
                          type="button"
                          onClick={() => setFeedbackRating(item.val)}
                          className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all duration-200 active:scale-90 ${
                            feedbackRating === item.val
                              ? 'bg-white shadow-md border border-zinc-200/80 scale-110'
                              : 'opacity-50 hover:opacity-85 hover:scale-105'
                          }`}
                        >
                          <span className="text-2xl">{item.emo}</span>
                          <span className="text-[9px] font-bold text-zinc-500">{item.lbl}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Category selector */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-500 block">Kategori Masukan</label>
                    <div className="flex flex-wrap gap-1.5">
                      {['Bug / Error', 'Gaya Logo', 'Kualitas AI', 'Saran Fitur', 'Lainnya'].map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setFeedbackCategory(cat)}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                            feedbackCategory === cat
                              ? 'bg-zinc-950 border-zinc-950 text-white shadow-sm'
                              : 'bg-white border-zinc-200 hover:bg-zinc-50 text-zinc-600'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Comment */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-500 block">Komentar / Detail Masukan</label>
                    <textarea
                      rows={3}
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      placeholder="Ceritakan masukan atau kendala yang Anda alami..."
                      className="w-full px-3 py-3 rounded-xl border border-zinc-200 bg-white text-xs text-zinc-800 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all resize-none"
                    />
                  </div>

                  {/* Submit Button */}
                  <button
                    onClick={handleSendFeedback}
                    disabled={!feedbackComment.trim()}
                    className="w-full mt-2 py-3.5 px-4 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white font-semibold text-xs transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
                  >
                    <span>Kirim Masukan Anda</span>
                  </button>
                </>
              ) : (
                <div className="py-8 flex flex-col items-center justify-center text-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center border border-emerald-100 shadow-inner">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-8 h-8">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-lg font-display font-extrabold text-zinc-950">Masukan Berhasil Terkirim!</h3>
                    <p className="text-xs text-zinc-500 mt-1 max-w-[280px]">
                      Terima kasih banyak atas feedback Anda. Masukan ini sangat berharga untuk pengembangan buatlogoo AI.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
