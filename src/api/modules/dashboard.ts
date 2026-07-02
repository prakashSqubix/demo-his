/**
 * Dashboard API Module
 * 
 * API functions for dashboard configuration and data retrieval
 */

import { apiClient } from '../client';
import {
  CardCatalogItem,
  DashboardConfigRequest,
  DashboardConfigResponse,
  Dashboard,
  AllDashboardsResponse,
  PreviewRequest,
  PreviewResponse,
  ResolvedCard,
  ConfiguredDashboard,
} from '@/types/dashboard';

const DASHBOARD_BASE = '/dashboard';

export const dashboardApi = {
  /**
   * Get all available cards from catalog
   * GET /dashboard/all-card-data
   */
  getAllCards: async (): Promise<CardCatalogItem[]> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: CardCatalogItem[] }>(
      `${DASHBOARD_BASE}/all-card-data`
    );
    return response.data.data;
  },

  /**
   * Configure a new dashboard
   * POST /dashboard/configure-dashboard
   */
  configureDashboard: async (
    config: DashboardConfigRequest
  ): Promise<DashboardConfigResponse> => {
    const response = await apiClient.post<{ message: string; statusCode: number; data: any }>(
      `${DASHBOARD_BASE}/configure-dashboard`,
      config
    );
    
    const dashboardData = response.data?.data || {};
    
    return {
      dashboardId: dashboardData._id || '',
      level: dashboardData.level || config.level,
      totalCards: dashboardData.cards?.length || 0,
      updatedAt: dashboardData.updatedAt,
    };
  },

  /**
   * Update existing dashboard configuration
   * PATCH /dashboard/update-dashboard
   */
  updateDashboard: async (
    config: DashboardConfigRequest
  ): Promise<{ data: DashboardConfigResponse }> => {
    const response = await apiClient.patch<{ message: string; statusCode: number; data: any }>(
      `${DASHBOARD_BASE}/update-dashboard`,
      config
    );
    
    const dashboardData = response.data?.data || {};
    
    return {
      data: {
        dashboardId: dashboardData.dashboardId || dashboardData._id || '',
        level: config.level,
        totalCards: dashboardData.totalCards || dashboardData.cards?.length || 0,
      }
    };
  },

  /**
   * Get current user's dashboard (resolved with data)
   * GET /dashboard/get-dashboard
   */
  getDashboard: async (): Promise<Dashboard> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: ResolvedCard[] }>(
      `${DASHBOARD_BASE}/get-dashboard`
    );
    
    // Extract level from message if available
    let level: 'user' | 'facility' | 'tenant' = 'user';
    const message = response.data.message?.toLowerCase() || '';
    if (message.includes('tenant')) {
      level = 'tenant';
    } else if (message.includes('facility')) {
      level = 'facility';
    }
    
    return {
      dashboardId: 'current',
      level,
      cards: response.data.data || [],
    };
  },

  /**
   * Get all dashboards (admin only)
   * GET /dashboard/get-all-dashboards
   */
  getAllDashboards: async (): Promise<AllDashboardsResponse> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: any }>(
      `${DASHBOARD_BASE}/get-all-dashboards`
    );
    
    return {
      userDashboard: response.data.data.userDashboard || null,
      facilityDashboard: response.data.data.facilityDashboard || null,
      tenantDashboard: response.data.data.tenantDashboard || null,
    };
  },

  /**
   * Get own dashboard configuration (user level)
   * GET /dashboard/get-own-dashboard
   */
  getOwnDashboard: async (): Promise<ConfiguredDashboard | null> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: ConfiguredDashboard | null }>(
      `${DASHBOARD_BASE}/get-own-dashboard`
    );
    return response.data.data;
  },

  /**
   * Get dashboard by ID
   * GET /dashboard/get-dashboard-by-id/:id
   */
  getDashboardById: async (id: string): Promise<Dashboard> => {
    const response = await apiClient.get<{ message: string; statusCode: number; data: ResolvedCard[] }>(
      `${DASHBOARD_BASE}/get-dashboard-by-id/${id}`
    );
    return {
      dashboardId: id,
      level: 'user',
      cards: response.data.data,
    };
  },

  /**
   * Preview card with input values (if backend supports)
   * POST /dashboard/preview
   */
  previewCard: async (request: PreviewRequest): Promise<PreviewResponse> => {
    try {
      const response = await apiClient.post<PreviewResponse>(
        `${DASHBOARD_BASE}/preview`,
        request
      );
      return response.data;
    } catch (error: any) {
      // If preview endpoint doesn't exist, throw error to handle gracefully
      if (error.response?.status === 404) {
        throw new Error('Preview endpoint not available');
      }
      throw error;
    }
  },
};
