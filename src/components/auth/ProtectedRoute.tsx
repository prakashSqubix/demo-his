import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRoles?: string[];
  requireAuth?: boolean;
  requiredPermission?: {
    module: string;
    access?: string;
  };
}

export const ProtectedRoute = ({
  children,
  requiredRoles,
  requireAuth = true,
  requiredPermission
}: ProtectedRouteProps) => {
  const { isAuthenticated, isLoading, hasAnyRole, hasPermission, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Check authentication
  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  // Check if user needs to complete onboarding (select tenant/facility/role)
  // Skip this check if we're already on the onboarding page
  if (user && location.pathname !== '/onboarding') {
    const needsOnboarding =
      user.selectedTenantId === undefined ||
      user.selectedFacilityId === undefined ||
      user.selectedRoleId === undefined;

    if (needsOnboarding) {
      return <Navigate to="/onboarding" replace />;
    }
  }

  // Check roles and permissions
  if (requiredRoles || requiredPermission) {
    const rolePasses = requiredRoles && requiredRoles.length > 0 ? hasAnyRole(requiredRoles) : false;
    const permissionPasses = requiredPermission
      ? hasPermission(requiredPermission.module, requiredPermission.access || 'READ')
      : false;

    // Cases:
    // 1. Only Roles required: must pass role check
    if (requiredRoles && !requiredPermission) {
      if (!rolePasses) return <Navigate to="/unauthorized" replace state={{ from: location.pathname }} />;
    }
    // 2. Only Permission required: must pass permission check
    else if (!requiredRoles && requiredPermission) {
      if (!permissionPasses) return <Navigate to="/unauthorized" replace state={{ from: location.pathname }} />;
    }
    // 3. Both required: pass if EITHER is true (OR logic)
    else {
      if (!rolePasses && !permissionPasses) return <Navigate to="/unauthorized" replace state={{ from: location.pathname }} />;
    }
  }

  return <>{children}</>;
};
