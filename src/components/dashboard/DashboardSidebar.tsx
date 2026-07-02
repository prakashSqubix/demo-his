/**
 * Dashboard Sidebar Component
 * 
 * Role-aware navigation sidebar for dashboard module
 */

import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/contexts/AuthContext';
import {
  LayoutDashboard,
  Settings,
  User,
  Building2,
  Users,
  Shield,
  FileText,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SidebarItem {
  id: string;
  label: string;
  path: string;
  icon: React.ReactNode;
  requiresPermission?: boolean;
  requiresAdmin?: boolean;
  tooltip?: string;
}

export const DashboardSidebar = () => {
  const location = useLocation();
  const { canRead, canWrite, hasAnyAccess } = usePermissions();
  const { hasAnyRole } = useAuth();

  const sidebarItems: SidebarItem[] = [
    {
      id: 'home',
      label: 'Home',
      path: '/home',
      icon: <LayoutDashboard className="h-5 w-5" />,
    },
    {
      id: 'viewer',
      label: 'Analytics Dashboard',
      path: '/dashboard',
      icon: <LayoutDashboard className="h-5 w-5" />,
      requiresPermission: true,
    },
    {
      id: 'config',
      label: 'Configure Dashboard',
      path: '/dashboard/config',
      icon: <Settings className="h-5 w-5" />,
      requiresPermission: true,
    },
    {
      id: 'all-dashboards',
      label: 'All Dashboards',
      path: '/dashboard/all',
      icon: <Shield className="h-5 w-5" />,
      requiresAdmin: true,
    },
  ];

  const isItemEnabled = (item: SidebarItem): boolean => {
    if (item.id === 'all-dashboards') {
      return canWrite('DASHBOARD');
    }
    if (item.requiresPermission) {
      return canRead('DASHBOARD');
    }
    return true;
  };

  const isItemActive = (path: string): boolean => {
    return location.pathname === path;
  };

  return (
    <aside className="w-60 bg-background border-r border-border h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold">Dashboard</h2>
      </div>

      <nav className="flex-1 p-2 space-y-1">
        {sidebarItems.map((item) => {
          const enabled = isItemEnabled(item);
          const active = isItemActive(item.path);

          const linkContent = (
            <Link
              to={enabled ? item.path : '#'}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                active && enabled && 'bg-primary text-primary-foreground',
                !active && enabled && 'hover:bg-accent hover:text-accent-foreground',
                !enabled && 'opacity-50 cursor-not-allowed'
              )}
              onClick={(e) => !enabled && e.preventDefault()}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );

          if (!enabled || item.tooltip) {
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <div>{linkContent}</div>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {item.tooltip || 'Insufficient permissions'}
                </TooltipContent>
              </Tooltip>
            );
          }

          return <div key={item.id}>{linkContent}</div>;
        })}
      </nav>
    </aside>
  );
};
