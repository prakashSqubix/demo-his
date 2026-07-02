import { ReactNode, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FacilitySwitcher } from '@/components/dashboard/FacilitySwitcher';
import { RoleSwitcher } from '@/components/dashboard/RoleSwitcher';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  LogOut,
  Menu,
  User,
  Home,
  Languages,
} from 'lucide-react';
import { SecureImage } from '@/components/ui/secure-image';
import { GlobalPatientSearch } from '@/components/search/GlobalPatientSearch';
import brandImage from '@/assets/brand.png';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Sidebar, MobileSidebar } from '@/components/layout/Sidebar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslation } from "react-i18next";
import { useRuntimePerformance } from '@/hooks/useRuntimePerformance';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { t, i18n } = useTranslation();
  const { prefersLiteMode } = useRuntimePerformance();

  const selectedTenant = user?.tenants?.find(t => t.tenantId === user.selectedTenantId);
  // Prefer cache value if available in top level user object, otherwise fall back to tenant object
  const tenantImage = user?.tenantImage || selectedTenant?.tenantImage;
  const tenantName = user?.tenantName || selectedTenant?.name || 'Healthcare System';
  const selectedRole = user?.roles?.find(
    (role) => role.id === user.selectedRoleId || role.roleId === user.selectedRoleId,
  );

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const handleNavigation = (path: string) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  const handleProfile = () => {
    navigate('/profile');
  };

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng);
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-background overflow-hidden">
      {/* Full Width Header */}
      <header className="w-full border-b border-border bg-card shadow-sm flex-none z-50">
        <div className="w-full px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Left: Mobile Sidebar & Logo */}
            <div className="flex items-center gap-3">
              {/* Mobile Sidebar Trigger */}
              <div className="md:hidden">
                <MobileSidebar />
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <SecureImage
                    path={tenantImage}
                    alt={tenantName}
                    className="h-8 w-8 rounded-sm object-contain bg-transparent"
                    fallback={<Building2 className="h-5 w-5 text-primary" />}
                  />
                </div>
                <div>
                  <h1 className="text-sm font-bold text-foreground">
                    {tenantName}
                  </h1>
                </div>
              </div>
            </div>

            {/* Global Search Bar (Middle) */}
            <div className="hidden md:flex flex-1 justify-center px-6 max-w-2xl mx-auto">
              <GlobalPatientSearch />
            </div>

            {/* Right: Desktop Navigation & Mobile Profile Menu */}
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-3">
                    <Languages className="h-5 w-5 text-slate-600" />
                    <span className="hidden md:inline-block font-medium">
                      {i18n.language === 'hi' ? 'हिंदी' : i18n.language === 'or' ? 'ଓଡ଼ିଆ' : 'English'}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => changeLanguage('en')}
                    className={i18n.language === 'en' ? 'bg-accent text-accent-foreground font-medium' : ''}
                  >
                    English
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => changeLanguage('hi')}
                    className={i18n.language === 'hi' ? 'bg-accent text-accent-foreground font-medium' : ''}
                  >
                    हिंदी (Hindi)
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => changeLanguage('or')}
                    className={i18n.language === 'or' ? 'bg-accent text-accent-foreground font-medium' : ''}
                  >
                    ଓଡ଼ିଆ (Odia)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Desktop Header Items */}
              <div className="hidden md:flex items-center gap-4">
                <FacilitySwitcher />
                <RoleSwitcher />

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-8 flex items-center gap-2 px-2 hover:bg-transparent">
                      <span className="text-sm font-medium text-foreground cursor-pointer hover:text-primary transition-colors">
                        {user?.fullName}
                      </span>
                      <User className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{user?.fullName}</p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {user?.selectedRoleId && user?.roles && (
                      <>
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          {t('layout.currentRole')}: {selectedRole?.roleName}
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                      </>
                    )}

                    <DropdownMenuItem onClick={handleProfile} className="cursor-pointer">
                      <User className="mr-2 h-4 w-4" />
                      <span>{t('layout.myProfile')}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive cursor-pointer">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>{t('layout.logOut')}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Mobile Profile Menu Button */}
              <div className="md:hidden">
                <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon">
                      <User className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="right" className="w-[300px] sm:w-[400px] mb-16 md:mb-0">
                    <div className="flex flex-col gap-6 mt-6">
                      {/* User Info */}
                      <div className="pb-4 border-b">
                        <p className="text-sm font-medium text-foreground mb-1">{user?.fullName}</p>
                        {user?.selectedRoleId && user?.roles && (
                          <Badge variant="secondary" className="text-xs">
                            {selectedRole?.roleName}
                          </Badge>
                        )}
                      </div>

                      <div className="grid gap-2">
                        <Button variant="outline" className="w-full justify-start" onClick={() => {
                          handleProfile();
                          setMobileMenuOpen(false);
                        }}>
                          <User className="mr-2 h-4 w-4" />
                          {t('layout.myProfile')}
                        </Button>
                      </div>

                      {/* Facility Switcher */}
                      {user?.facilities && user.facilities.length > 1 && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-2">{t('layout.facility')}</p>
                          <FacilitySwitcher />
                        </div>
                      )}

                      {/* Role Switcher */}
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">{t('layout.role')}</p>
                        <RoleSwitcher />
                      </div>

                      {/* Logout */}
                      <Button
                        variant="destructive"
                        className="mt-auto"
                        onClick={handleLogout}
                      >
                        <LogOut className="h-4 w-4 mr-2" />
                        {t('layout.logOut')}
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <Sidebar className="h-full border-r" />

        {/* Content Wrapper with Watermark */}
        <div className="relative flex-1 flex flex-col overflow-hidden">
          {/* Watermark */}
          {!prefersLiteMode ? (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 select-none">
              <img
                src={brandImage}
                alt=""
                className="w-[400px] md:w-[600px] opacity-[0.03] grayscale object-contain"
                decoding="async"
                loading="lazy"
              />
            </div>
          ) : null}

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto p-4 pb-28 md:pb-6 relative z-10">
            {children}
          </main>
        </div>
      </div>

      {/* Voice Navigation Floating Button */}
      {/* <VoiceNavigationButton position="bottom-right" /> */}
    </div >
  );
}
