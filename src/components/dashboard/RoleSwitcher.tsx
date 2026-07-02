import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Shield, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from 'react-i18next';

export const RoleSwitcher = () => {
  const { user, setSelectedRole } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useTranslation();

  const handleRoleChange = async (roleId: string) => {
    try {
      await setSelectedRole(roleId);
      setIsOpen(false);
    } catch (error) {
      console.error('Failed to switch role:', error);
    }
  };

  if (!user?.roles || user.roles.length === 0 || user.selectedRoleId === undefined) {
    return null;
  }

  const currentRole = user.roles.find(r => (r.id === user.selectedRoleId || (r as any).roleId === user.selectedRoleId));

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-2 bg-background">
          <Shield className="h-4 w-4" />
          <span className="max-w-[150px] truncate">{currentRole?.roleName || t('roleManagement.roleSwitcher.selectRole')}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[280px] bg-background z-50">
        <DropdownMenuLabel>{t('roleManagement.roleSwitcher.switchRole')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {user.roles.map((role) => {
          const roleIdValue = role.id || (role as any).roleId;
          return (
            <DropdownMenuItem
              key={roleIdValue}
              onClick={() => handleRoleChange(roleIdValue)}
              className="cursor-pointer"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex-1">
                  <div className="font-medium">{role.roleName}</div>
                </div>
                {user.selectedRoleId === roleIdValue && (
                  <Check className="h-4 w-4 text-primary" />
                )}
              </div>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
