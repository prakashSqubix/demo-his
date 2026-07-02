import {
    Settings as SettingsIcon,
    Users,
    Shield,
    Building,
    Building2,
    Layers,
    BriefcaseMedical,
    ReceiptIndianRupee,
    Landmark,
    ClipboardList,
    Stethoscope,
    Activity
} from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from 'react-i18next';

export interface SettingItem {
    title: string;
    path: string;
    icon: any;
    description: string;
    show: boolean;
    category: string;
}

export const useSettingsItems = (): SettingItem[] => {
    const { canWrite, hasAnyAccess } = usePermissions();
    const { t } = useTranslation();

    return [
        {
            title: t('settingsPage.items.dashboard.title'),
            path: '/dashboard/config',
            icon: SettingsIcon,
            description: t('settingsPage.items.dashboard.description'),
            show: hasAnyAccess('DASHBOARD'),
            category: t('settingsPage.categories.userAndSystem') || 'User & System Management'
        },
        {
            title: t('settingsPage.items.users.title'),
            path: '/users',
            icon: Users,
            description: t('settingsPage.items.users.description'),
            show: hasAnyAccess('USERS'),
            category: t('settingsPage.categories.userAndSystem') || 'User & System Management'
        },
        {
            title: t('settingsPage.items.roles.title'),
            path: '/roles',
            icon: Shield,
            description: t('settingsPage.items.roles.description'),
            show: canWrite('USERS'),
            category: t('settingsPage.categories.userAndSystem') || 'User & System Management'
        },
        {
            title: t('settingsPage.items.facilities.title'),
            path: '/facilities',
            icon: Building,
            description: t('settingsPage.items.facilities.description'),
            show: hasAnyAccess('TENANCY'),
            category: t('settingsPage.categories.organization') || 'Organization Management'
        },
        {
            title: t('settingsPage.items.tenant.title'),
            path: '/tenant-configuration',
            icon: Building2,
            description: t('settingsPage.items.tenant.description'),
            show: canWrite('USERS'),
            category: t('settingsPage.categories.userAndSystem') || 'User & System Management'
        },
        {
            title: t('settingsPage.items.auditLogs.title'),
            path: '/audit-logs',
            icon: Activity,
            description: t('settingsPage.items.auditLogs.description'),
            show: canWrite('USERS'),
            category: t('settingsPage.categories.userAndSystem') || 'User & System Management'
        },
        {
            title: t('settingsPage.items.departments.title'),
            path: '/departments',
            icon: Layers,
            description: t('settingsPage.items.departments.description'),
            show: canWrite('USERS'),
            category: t('settingsPage.categories.organization') || 'Organization Management'
        },
        {
            title: t('settingsPage.items.employees.title'),
            path: '/employees',
            icon: BriefcaseMedical,
            description: t('settingsPage.items.employees.description'),
            show: canWrite('USERS'),
            category: t('settingsPage.categories.organization') || 'Organization Management'
        },
        {
            title: t('settingsPage.items.tariffs.title'),
            path: '/tariffs',
            icon: ReceiptIndianRupee,
            description: t('settingsPage.items.tariffs.description'),
            show: hasAnyAccess('BILLING'),
            category: t('settingsPage.categories.billing') || 'Billing Configuration'
        },
        {
            title: t('settingsPage.items.payers.title'),
            path: '/payers',
            icon: Landmark,
            description: t('settingsPage.items.payers.description'),
            show: hasAnyAccess('BILLING'),
            category: t('settingsPage.categories.billing') || 'Billing Configuration'
        }, {
            title: t('settingsPage.items.serviceOrders.title'),
            path: '/admin/service-orders',
            icon: ClipboardList,
            description: t('settingsPage.items.serviceOrders.description'),
            show: hasAnyAccess('BILLING'),
            category: t('settingsPage.categories.billing') || 'Billing Configuration'
        },
        {
            title: t('settingsPage.items.diagnosis.title'),
            path: '/diagnosis',
            icon: Stethoscope,
            description: t('settingsPage.items.diagnosis.description'),
            show: hasAnyAccess('TENANCY'),
            category: t('settingsPage.categories.organization') || 'Organization Management'
        },
    ];
};
