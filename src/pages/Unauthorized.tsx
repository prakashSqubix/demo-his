import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next'; // Import useTranslation
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldAlert, ArrowLeft, User } from 'lucide-react';
import { useNavigationItems } from '@/hooks/useNavigationItems';

export default function Unauthorized() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation(); // Destructure t
  const navItems = useNavigationItems();

  const handleGoBack = (e: React.MouseEvent) => {
    e.preventDefault();
    const state = location.state as { from?: string } | null;
    const fromPath = state?.from;

    if (fromPath) {
      if (
        fromPath.startsWith('/users') ||
        fromPath.startsWith('/roles') ||
        fromPath.startsWith('/facilities') ||
        fromPath.startsWith('/tenant-configuration') ||
        fromPath.startsWith('/departments') ||
        fromPath.startsWith('/employees') ||
        fromPath.startsWith('/tariffs') ||
        fromPath.startsWith('/payers') ||
        fromPath.startsWith('/dashboard/config') ||
        fromPath.startsWith('/admin/service-orders')
      ) {
        navigate('/settings');
        return;
      }
    }

    navigate(-1);
  };

  const getRedirectButton = () => {
    // 1. Check for Dashboard access
    const dashboardItem = navItems.find(item => item.path === '/dashboard' && item.show);
    if (dashboardItem) {
      return (
        <Button onClick={() => navigate('/dashboard')} variant="secondary" className="w-full">
          Go to Dashboard
        </Button>
      );
    }

    // 2. Check for first available module
    const firstAccessibleModule = navItems.find(item => item.show && item.path !== '/dashboard');
    if (firstAccessibleModule) {
      const Icon = firstAccessibleModule.icon;
      return (
        <Button onClick={() => navigate(firstAccessibleModule.path)} variant="secondary" className="w-full">
          {Icon && <Icon className="mr-2 h-4 w-4" />}
          Go to {firstAccessibleModule.title}
        </Button>
      );
    }

    // 3. Fallback to Profile
    return (
      <Button onClick={() => navigate('/profile')} variant="secondary" className="w-full">
        <User className="mr-2 h-4 w-4" />
        Go to Profile
      </Button>
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-destructive/10 p-4">
              <ShieldAlert className="h-12 w-12 text-destructive" />
            </div>
          </div>
          <CardTitle className="text-2xl">Access Denied</CardTitle>
          <CardDescription>
            You don't have permission to access this resource. Please contact your administrator if you believe this is an error.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            type="button"
            onClick={handleGoBack}
            className="w-full"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t('common.back')}
          </Button>
          {getRedirectButton()}
        </CardContent>
      </Card>
    </div>
  );
}
