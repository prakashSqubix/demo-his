import {
    LayoutDashboard,
    Settings,
    Calendar,
    CreditCard,
    FileText,
    UserPlus,
    FileStack,
    Beaker,
    Pill,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import { useSettingsItems } from '@/hooks/useSettingsItems';
import { useTranslation } from 'react-i18next';

export interface NavigationItem {
    title: string;
    path: string;
    icon: LucideIcon;
    description: string;
    show: boolean;
}

export const useNavigationItems = (): NavigationItem[] => {
    const { hasAnyAccess } = usePermissions();
    const settingsItems = useSettingsItems();
    const hasVisibleSettings = settingsItems.some(item => item.show);
    const { t } = useTranslation();

    return [
        {
            title: t('navigation.dashboard.title'),
            path: '/dashboard',
            icon: LayoutDashboard,
            description: t('navigation.dashboard.description'),
            show: hasAnyAccess('DASHBOARD'),
        },
        {
            title: t('navigation.patientRegistration.title'),
            path: '/patient-registration',
            icon: UserPlus,
            description: t('navigation.patientRegistration.description'),
            show: hasAnyAccess('PATIENTS') && false,
        },
        {
            title: t('navigation.visitList.title'),
            path: '/emr',
            icon: FileText,
            description: t('navigation.visitList.description'),
            show: hasAnyAccess('EMR'),
        },
        {
            title: t('navigation.reportBuilder.title'),
            path: '/report-builder',
            icon: FileStack,
            description: t('navigation.reportBuilder.description'),
            show: hasAnyAccess('EMR') && false,
        },
        {
            title: t('navigation.appointments.title'),
            path: '/appointments',
            icon: Calendar,
            description: t('navigation.appointments.description'),
            show: hasAnyAccess('APPOINTMENT') && false,
        },
        {
            title: t('navigation.billing.title'),
            path: '/billing',
            icon: CreditCard,
            description: t('navigation.billing.description'),
            show: hasAnyAccess('BILLING') && false,
        },
        {
            title: t('navigation.lms.title'),
            path: '/lms/lab-orders',
            icon: Beaker,
            description: t('navigation.lms.description'),
            show: hasAnyAccess('LMS') && false,
        },
        {
            title: t('navigation.pharmacy.title'),
            path: '/pharmacy',
            icon: Pill,
            description: t('navigation.pharmacy.description'),
            show: true, // Always show in demo
        },
        {
            title: t('navigation.settings.title'),
            path: '/settings',
            icon: Settings,
            description: t('navigation.settings.description'),
            show: hasVisibleSettings && false,
        },
    ];
};
