import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LoginForm } from '../components/LoginForm';
import { SignupForm } from '../components/SignupForm';
import { CLASSIC_EASE, CLASSIC_SPRING } from '../components/MotionPrimitives';
import { SketchBorderBox, SketchHighlighter, SketchTapeStrip, SketchUnderline } from '../components/SketchPrimitives';

type AuthMode = 'login' | 'register';

export function AuthPage() {
  const { user, signInWithGoogle } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState<AuthMode>('login');

  const stateFrom = (location.state as { from?: string } | null)?.from;

  useEffect(() => {
    if (user) {
      const dest = stateFrom || (user.role === 'admin' ? '/admin' : '/dashboard');
      navigate(dest, { replace: true });
    }
  }, [user, navigate, stateFrom]);

  const handleQuickGoogleSignIn = async () => {
    const loggedIn = await signInWithGoogle();
    showSuccess(`Welcome to CampusLoop, ${loggedIn.full_name.split(' ')[0]}!`);
    const dest = stateFrom || (loggedIn.role === 'admin' ? '/admin' : '/dashboard');
    navigate(dest, { replace: true });
  };

  const handleOnboardingGoogleSignIn = async (payload: {
    full_name?: string;
    college_name: string;
    department: string;
    study_year: string;
  }) => {
    const created = await signInWithGoogle(payload);
    showSuccess(`Signed in as ${created.full_name}. Welcome to CampusLoop!`);
    const dest = stateFrom || (created.role === 'admin' ? '/admin' : '/dashboard');
    navigate(dest, { replace: true });
  };

  return (
    <div className="relative overflow-hidden max-w-md mx-auto px-4 py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: CLASSIC_EASE }}
        className="relative"
      >
        <SketchTapeStrip
          tint="#FFD83D"
          angle="-2deg"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
        />
        <SketchBorderBox variant={0} className="rounded-3xl" hoverAccent={false}>
          <div className="relative glass-panel liquid-iridescent-edge rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5 text-center">
              <p className="font-hand text-xl text-[#FF719C] font-bold">Student Glass Access</p>
              <h1 className="font-display text-2xl font-extrabold text-[#202020]">
                <SketchHighlighter color="#FFD83D">
                  <span className="relative inline-block">
                    {mode === 'login' ? 'Sign in to CampusLoop' : 'Join CampusLoop'}
                    <SketchUnderline className="w-36 h-2 mx-auto mt-0.5" color="#202020" delay={0.15} />
                  </span>
                </SketchHighlighter>
              </h1>
              <p className="text-sm text-[#555555] pt-1">
                Sign in with any personal Gmail or college Google account
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 bg-white/50 rounded-2xl border border-white/85 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`relative py-2 min-h-[40px] text-sm font-bold rounded-xl transition-colors ${
                  mode === 'login' ? 'text-[#F8F5ED]' : 'text-[#555555] hover:text-[#202020]'
                }`}
              >
                {mode === 'login' && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={CLASSIC_SPRING}
                    className="absolute inset-0 rounded-xl glass-button-ink"
                  />
                )}
                <span className="relative z-10">Quick Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`relative py-2 min-h-[40px] text-sm font-bold rounded-xl transition-colors ${
                  mode === 'register' ? 'text-[#F8F5ED]' : 'text-[#555555] hover:text-[#202020]'
                }`}
              >
                {mode === 'register' && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={CLASSIC_SPRING}
                    className="absolute inset-0 rounded-xl glass-button-ink"
                  />
                )}
                <span className="relative z-10">Campus Profile Setup</span>
              </button>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'login' ? (
                <motion.div
                  key="auth-login"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.22, ease: CLASSIC_EASE }}
                >
                  <LoginForm onGoogleSignIn={handleQuickGoogleSignIn} />
                </motion.div>
              ) : (
                <motion.div
                  key="auth-register"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.22, ease: CLASSIC_EASE }}
                >
                  <SignupForm onRegisterWithGoogle={handleOnboardingGoogleSignIn} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </SketchBorderBox>
      </motion.div>
    </div>
  );
}
