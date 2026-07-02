import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Lock, Mail, Eye, EyeOff, Pill, Package, ShieldCheck, ArrowRight } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import logoImage from '@/assets/logo.svg';
import loginCarousel1 from '@/assets/pharmacy_bg_1_1782900263653.png';
import loginCarousel2 from '@/assets/pharmacy_bg_2_1782900282655.png';
import loginCarousel3 from '@/assets/pharmacy_bg_3_1782900301016.png';
import { useTranslation } from "react-i18next";
import { AuthHeroPanel } from '@/components/auth/AuthHeroPanel';

export default function Auth() {
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/onboarding');
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(loginEmail, loginPassword);
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  };

  const slides = [
    {
      image: loginCarousel1,
      icon: <Pill className="w-12 h-12 text-white mb-6 drop-shadow-lg" />,
      title: t('auth.carousel.slide1.title'),
      description: t('auth.carousel.slide1.description')
    },
    {
      image: loginCarousel2,
      icon: <Package className="w-12 h-12 text-white mb-6 drop-shadow-lg" />,
      title: t('auth.carousel.slide2.title'),
      description: t('auth.carousel.slide2.description')
    },
    {
      image: loginCarousel3,
      icon: <ShieldCheck className="w-12 h-12 text-white mb-6 drop-shadow-lg" />,
      title: t('auth.carousel.slide3.title'),
      description: t('auth.carousel.slide3.description')
    }
  ];

  return (
    <div className="w-full min-h-screen grid lg:grid-cols-[70%_30%]">
      <AuthHeroPanel slides={slides} />

      {/* Right Side - Login Form */}
      <div className="flex items-center justify-center p-6 bg-background relative">
        {/* Back Button */}
        {/* <div className="absolute top-4 left-4 md:top-8 md:left-8 z-10">
          <Button
            variant="ghost"
            className="group gap-2 hover:bg-transparent hover:text-primary transition-colors"
            onClick={() => navigate('/')}
          >
            <ArrowRight className="h-4 w-4 rotate-180 group-hover:-translate-x-1 transition-transform" />
            {t('auth.backToHome')}
          </Button>
        </div> */}

        <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards">

          <div className="flex flex-col space-y-2 text-center">
            {/* Mobile Logo */}
            <div className="lg:hidden flex justify-center mb-6">
              <div className="bg-primary/5 p-4 rounded-full ring-1 ring-primary/20">
                <img src={logoImage} alt="Squbix Logo" className="h-10 w-10" />
              </div>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {t('auth.welcomeBack')}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t('auth.signInPrompt')}
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="animate-in fade-in zoom-in duration-300">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">{t('auth.emailLabel')}</Label>
                <div className="relative group">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder={t('auth.emailPlaceholder')}
                    className="pl-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">{t('auth.passwordLabel')}</Label>
                  <Link to="/forgot-password" state={{ email: loginEmail }} className="text-xs text-primary hover:text-primary/80 hover:underline font-medium transition-colors">{t('auth.forgotPassword')}</Link>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t('auth.passwordPlaceholder')}
                    className="pl-10 pr-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-muted-foreground hover:text-foreground transition-colors p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11 text-base font-medium shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98] transition-all"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{t('auth.signingIn')}</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  <span>{t('auth.signInButton')}</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              )}
            </Button>

          </form>

          <p className="px-8 text-center text-sm text-muted-foreground">
            {t('auth.termsText')}{" "}
            <Link
              to="/terms-and-conditions"
              className="underline underline-offset-4 hover:text-primary transition-colors inline-block"
            >
              {t('auth.termsLink')}
            </Link>{" "}
            and{" "}
            <Link
              to="/privacy-policy"
              className="underline underline-offset-4 hover:text-primary transition-colors inline-block"
            >
              {t('auth.privacyLink')}
            </Link>
            .
          </p>

        </div>
      </div>
    </div>
  );
}
