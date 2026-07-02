import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import axios from 'axios';
import { authApi } from '@/api/modules/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, ArrowRight, Lock, CheckCircle2, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import logoImage from '@/assets/logo.svg';
import loginCarousel1 from '@/assets/loginCarousel1.jpg';
import loginCarousel2 from '@/assets/loginCarousel2.jpg';
import loginCarousel3 from '@/assets/loginCarousel3.jpg';
import { toast } from 'sonner';
import { AuthHeroPanel } from '@/components/auth/AuthHeroPanel';

export default function ResetPassword() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const token = searchParams.get('token');
    const emailParam = searchParams.get('email');

    const [isLoading, setIsLoading] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // Validation on mount
    useEffect(() => {
        if (!token || !emailParam) {
            setError(t('auth.messages.invalidResetLink'));
        }
    }, [token, emailParam, t]);

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!token || !emailParam) {
            setError(t('auth.messages.invalidResetLink'));
            return;
        }

        // Validations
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
            await authApi.resetPassword({
                email: emailParam,
                otp: token,
                newPassword
            });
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

    if (!token || !emailParam) {
        return (
            <div className="w-full min-h-screen grid lg:grid-cols-[70%_30%]">
                <AuthHeroPanel slides={slides} />

                <div className="flex items-center justify-center p-6 bg-background">
                    <div className="w-full max-w-[400px] space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards">
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{t('auth.messages.invalidResetLink')}</AlertDescription>
                        </Alert>
                        <Button onClick={() => navigate('/auth')} className="w-full">
                            {t('auth.backToLogin')}
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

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

                    <button
                        onClick={() => navigate('/auth')}
                        className="flex items-center text-sm text-muted-foreground hover:text-primary transition-colors w-fit mb-2 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-100"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        {t('auth.backToLogin')}
                    </button>

                    <div className="flex flex-col space-y-2">
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            {t('auth.resetPasswordTitle')}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            {t('auth.resetPasswordDescription')}
                        </p>
                    </div>

                    <form onSubmit={handleResetPassword} className="space-y-5">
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
                        </div>

                        <Button
                            type="submit"
                            className="w-full h-11 text-base font-medium shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98] transition-all"
                            disabled={isLoading}
                        >
                            {isLoading ? (
                                <div className="flex items-center justify-center gap-2">
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span>{t('auth.resettingPassword')}</span>
                                </div>
                            ) : (
                                <div className="flex items-center justify-center gap-2">
                                    <span>{t('auth.resetPasswordTitle')}</span>
                                    <ArrowRight className="w-4 h-4 ml-1" />
                                </div>
                            )}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
