import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { authApi } from '@/api/modules/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Mail, ArrowRight, ArrowLeft, KeyRound, Lock, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import logoImage from '@/assets/logo.svg';
import loginCarousel1 from '@/assets/loginCarousel1.jpg';
import loginCarousel2 from '@/assets/loginCarousel2.jpg';
import loginCarousel3 from '@/assets/loginCarousel3.jpg';
import { toast } from 'sonner';
import { AuthHeroPanel } from '@/components/auth/AuthHeroPanel';

export default function ForgotPassword() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();
    const [isLoading, setIsLoading] = useState(false);
    const [step, setStep] = useState<1 | 2>(1); // 1: Request OTP, 2: Reset Password
    const [email, setEmail] = useState(location.state?.email || '');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [countdown, setCountdown] = useState(0);

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
            return () => clearTimeout(timer);
        }
    }, [countdown]);

    const handleRequestOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setIsLoading(true);

        try {
            await authApi.forgotPassword({ email });
            setStep(2);
            setSuccess(t('auth.messages.otpSent'));
            toast.success(t('auth.messages.otpSentShort'));
            setCountdown(60);
        } catch (err: unknown) {
            if (axios.isAxiosError(err) && err.response?.status === 429) {
                setError(t('auth.messages.tooManyRequests'));
            } else {
                const message = axios.isAxiosError(err)
                    ? err.response?.data?.message || err.message
                    : err instanceof Error
                        ? err.message
                        : '';
                setError(message || t('auth.messages.failedToSendOtp'));
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        // Validations
        if (otp.length !== 6) {
            setError(t('auth.messages.otpLength'));
            return;
        }
        if (newPassword.length < 8) {
            setError(t('auth.messages.passwordLength'));
            return;
        }
        if (newPassword !== confirmPassword) {
            setError(t('auth.messages.passwordMismatch'));
            return;
        }

        setIsLoading(true);

        try {
            await authApi.resetPassword({ email, otp, newPassword });
            toast.success(t('auth.messages.passwordResetSuccess'));
            setSuccess(t('auth.messages.passwordResetRedirect'));
            setTimeout(() => {
                navigate('/auth');
            }, 2000);
        } catch (err: unknown) {
            const message = axios.isAxiosError(err)
                ? err.response?.data?.message || err.message
                : err instanceof Error
                    ? err.message
                    : '';
            setError(message || t('auth.messages.failedToReset'));
        } finally {
            setIsLoading(false);
        }
    };

    const slides = [
        {
            image: loginCarousel1,
            title: t('auth.recoveryCarousel.slide1.title'),
            description: t('auth.recoveryCarousel.slide1.description')
        },
        {
            image: loginCarousel2,
            title: t('auth.recoveryCarousel.slide2.title'),
            description: t('auth.recoveryCarousel.slide2.description')
        },
        {
            image: loginCarousel3,
            title: t('auth.recoveryCarousel.slide3.title'),
            description: t('auth.recoveryCarousel.slide3.description')
        }
    ];

    return (
        <div className="w-full min-h-screen grid lg:grid-cols-[70%_30%]">
            <AuthHeroPanel slides={slides} />

            {/* Right Side - Form */}
            <div className="flex items-center justify-center p-6 bg-background">
                <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards">

                    {/* Mobile Logo */}
                    <div className="lg:hidden flex justify-center mb-6">
                        <div className="bg-primary/5 p-4 rounded-full ring-1 ring-primary/20">
                            <img src={logoImage} alt="Squbix Logo" className="h-10 w-10" />
                        </div>
                    </div>

                    <div className="flex flex-col space-y-2">
                        <button
                            onClick={() => step === 2 ? setStep(1) : navigate('/auth')}
                            className="flex items-center text-sm text-muted-foreground hover:text-primary transition-colors w-fit mb-2"
                        >
                            <ArrowLeft className="w-4 h-4 mr-1" />
                            {step === 2 ? t('auth.backToEmail') : t('auth.backToLogin')}
                        </button>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {step === 1 ? t('auth.forgotPasswordTitle') : t('auth.resetPasswordTitle')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {step === 1
                                ? t('auth.forgotPasswordDescription')
                                : t('auth.resetPasswordDescription')}
                        </p>
                    </div>

                    <form onSubmit={step === 1 ? handleRequestOtp : handleResetPassword} className="space-y-5">
                        {error && (
                            <Alert variant="destructive" className="animate-in fade-in zoom-in duration-300">
                                <AlertCircle className="h-4 w-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        {success && (
                            <Alert className="border-green-500/50 bg-green-500/10 text-green-600 animate-in fade-in zoom-in duration-300">
                                <CheckCircle2 className="h-4 w-4" />
                                <AlertDescription>{success}</AlertDescription>
                            </Alert>
                        )}

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">{t('auth.emailLabel')}</Label>
                                <div className="relative group">
                                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder={t('auth.emailPlaceholder')}
                                        className="pl-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        disabled={step === 2 || isLoading}
                                    />
                                </div>
                            </div>

                            {step === 2 && (
                                <>
                                    <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
                                        <Label htmlFor="otp">{t('auth.enterOtp')}</Label>
                                        <div className="relative group">
                                            <KeyRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                            <Input
                                                id="otp"
                                                type="text"
                                                placeholder={t('auth.otpPlaceholder')}
                                                className="pl-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all tracking-widest"
                                                value={otp}
                                                onChange={(e) => {
                                                    const val = e.target.value.replace(/\D/g, '');
                                                    if (val.length <= 6) setOtp(val);
                                                }}
                                                required
                                                maxLength={6}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
                                        <Label htmlFor="newPassword">{t('auth.newPassword')}</Label>
                                        <div className="relative group">
                                            <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                            <Input
                                                id="newPassword"
                                                type="password"
                                                placeholder={t('auth.min8Chars')}
                                                className="pl-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                required
                                                minLength={8}
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
                                        <Label htmlFor="confirmPassword">{t('auth.confirmPassword')}</Label>
                                        <div className="relative group">
                                            <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                                            <Input
                                                id="confirmPassword"
                                                type="password"
                                                placeholder={t('auth.reEnterPassword')}
                                                className="pl-10 h-11 bg-muted/30 border-input group-focus-within:bg-background group-focus-within:ring-2 group-focus-within:ring-primary/20 transition-all"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-11 text-base font-medium shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98] transition-all"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <div className="flex items-center justify-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>{step === 1 ? t('auth.sendingOtp') : t('auth.resettingPassword')}</span>
                                </div>
                            ) : (
                                <div className="flex items-center justify-center gap-2">
                                    <span>{step === 1 ? t('auth.sendOtp') : t('auth.resetPasswordTitle')}</span>
                                    <ArrowRight className="w-4 h-4 ml-1" />
                                </div>
                            )}
                        </Button>

                        {step === 2 && (
                            <div className="text-center">
                                <button
                                    type="button"
                                    onClick={handleRequestOtp}
                                    disabled={isLoading || countdown > 0}
                                    className="text-sm text-primary hover:underline disabled:opacity-50 disabled:no-underline"
                                >
                                    {countdown > 0 ? t('auth.resendOtpIn', { count: countdown }) : t('auth.resendOtp')}
                                </button>
                            </div>
                        )}

                    </form>
                </div>
            </div>
        </div>
    );
}
