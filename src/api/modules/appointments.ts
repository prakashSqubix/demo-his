/**
 * Appointments Module API Functions
 * 
 * Provides typed functions for appointment scheduling and management.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type {
  Appointment,
  CreateAppointmentRequest,
  UpdateAppointmentRequest,
  GetAppointmentsParams,
  GetSlotsParams,
  TimeSlot,
  CreateScheduleRequest,
  CreateScheduleResponse,
  GetAllSchedulesParams,
  GetAllSchedulesResponse,
  GetScheduleByIdResponse,
  UpdateScheduleRequest,
  UpdateScheduleResponse,
  GenerateSlotsRequest,
  GenerateSlotsResponse,
  CreateAppointmentPayload,
} from '../types';

/**
 * Get all appointments with optional filters
 */
const getAppointments = async (params?: GetAppointmentsParams): Promise<Appointment[]> => {
  const response = await apiClient.get<Appointment[]>(
    API_ENDPOINTS.APPOINTMENTS.GET_ALL,
    { params }
  );
  return response.data;
};

/**
 * Get a single appointment by ID
 */
const getAppointmentById = async (id: string): Promise<Appointment> => {
  const response = await apiClient.get<Appointment>(
    `${API_ENDPOINTS.APPOINTMENTS.GET_BY_ID}/${id}`
  );
  return response.data;
};

/**
 * Create a new appointment
 */
const createAppointment = async (data: CreateAppointmentRequest): Promise<Appointment> => {
  const response = await apiClient.post<Appointment>(
    API_ENDPOINTS.APPOINTMENTS.CREATE,
    data
  );
  return response.data;
};

/**
 * Update an appointment
 */
const updateAppointment = async (
  id: string,
  data: UpdateAppointmentRequest
): Promise<Appointment> => {
  const response = await apiClient.patch<Appointment>(
    `${API_ENDPOINTS.APPOINTMENTS.UPDATE}/${id}`,
    data
  );
  return response.data;
};

/**
 * Delete an appointment
 */
const deleteAppointment = async (id: string): Promise<void> => {
  await apiClient.delete(`${API_ENDPOINTS.APPOINTMENTS.DELETE}/${id}`);
};

/**
 * Get available time slots for a doctor on a specific date
 */
const getAvailableSlots = async (params: GetSlotsParams): Promise<TimeSlot[]> => {
  const response = await apiClient.get<TimeSlot[]>(
    API_ENDPOINTS.APPOINTMENTS.GET_SLOTS,
    { params }
  );
  return response.data;
};

/**
 * Create a schedule for a doctor
 */
const createSchedule = async (data: CreateScheduleRequest): Promise<CreateScheduleResponse> => {
  const response = await apiClient.post<CreateScheduleResponse>(
    API_ENDPOINTS.APPOINTMENTS.SAVE_SCHEDULE,
    data
  );
  return response.data;
};

/**
 * Get all schedules with optional filters
 */
const getAllSchedules = async (params?: GetAllSchedulesParams): Promise<GetAllSchedulesResponse> => {
  const response = await apiClient.get<GetAllSchedulesResponse>(
    API_ENDPOINTS.APPOINTMENTS.GET_ALL_SCHEDULES,
    { params }
  );
  return response.data;
};

/**
 * Get a schedule by ID
 */
const getScheduleById = async (id: string): Promise<GetScheduleByIdResponse> => {
  const response = await apiClient.get<GetScheduleByIdResponse>(
    `${API_ENDPOINTS.APPOINTMENTS.GET_SCHEDULE_BY_ID}/${id}`
  );
  return response.data;
};

/**
 * Update a schedule
 */
const updateSchedule = async (
  id: string,
  data: UpdateScheduleRequest
): Promise<UpdateScheduleResponse> => {
  const response = await apiClient.put<UpdateScheduleResponse>(
    `${API_ENDPOINTS.APPOINTMENTS.UPDATE_SCHEDULE}/${id}`,
    data
  );
  return response.data;
};

/**
 * Generate slots for a doctor on a specific date
 */
const generateSlots = async (data: GenerateSlotsRequest): Promise<GenerateSlotsResponse> => {
  const response = await apiClient.post<GenerateSlotsResponse>(
    API_ENDPOINTS.APPOINTMENTS.GENERATE_SLOTS,
    data
  );
  return response.data;
};

/**
 * Create a new appointment with detailed payload
 */
const createNewAppointment = async (data: CreateAppointmentPayload): Promise<any> => {
  const response = await apiClient.post(
    API_ENDPOINTS.APPOINTMENTS.CREATE_APPOINTMENT,
    data
  );
  return response.data;
};

/**
 * Get appointment list with date range and optional employee filter
 */
const getAppointmentList = async (params: { from: string; to: string; employeeId?: string; page?: number; limit?: number; search?: string; tenantId?: string; facilityId?: string }): Promise<any> => {
  const response = await apiClient.get(
    API_ENDPOINTS.APPOINTMENTS.GET_APPOINTMENT_LIST,
    { params }
  );
  return response.data;
};

/**
 * Cancel an appointment by ID
 */
const cancelAppointment = async (appointmentId: string): Promise<any> => {
  const response = await apiClient.put(
    `${API_ENDPOINTS.APPOINTMENTS.CANCEL_APPOINTMENT}/${appointmentId}`
  );
  return response.data;
};

/**
 * Reschedule an appointment
 */
const rescheduleAppointment = async (oldAppointmentId: string, newAppointmentData: any): Promise<any> => {
  const response = await apiClient.post(
    `${API_ENDPOINTS.APPOINTMENTS.RESCHEDULE_APPOINTMENT}?oldAppointmentId=${oldAppointmentId}`,
    newAppointmentData
  );
  return response.data;
};

/**
 * Check-in request payload
 */
export interface CheckInRequest {
  slotId: string;
  appointmentId: string;
  registrationId: string;
  notes?: string;
}

/**
 * Check in a patient for an appointment
 */
const checkIn = async (data: CheckInRequest): Promise<any> => {
  const response = await apiClient.post(
    API_ENDPOINTS.APPOINTMENTS.CHECK_IN,
    data
  );
  return response.data;
};

/**
 * Cancel check-in for an appointment
 */
const cancelCheckIn = async (data: { appointmentId: string, visitId: string }): Promise<any> => {
  const response = await apiClient.post(
    API_ENDPOINTS.APPOINTMENTS.CANCEL_CHECK_IN,
    data
  );
  return response.data;
};

/**
 * Get past and future appointments for a registration ID
 */
const getPastFutureAppointments = async (registrationId: string): Promise<any> => {
  const response = await apiClient.get(
    `${API_ENDPOINTS.APPOINTMENTS.GET_PAST_FUTURE_APPOINTMENTS}/${registrationId}`
  );
  return response.data;
};

/**
 * Get appointment details by ID
 */
const getAppointmentDetails = async (id: string): Promise<any> => {
  const response = await apiClient.get(
    `${API_ENDPOINTS.APPOINTMENTS.GET_DETAILS}/${id}`
  );
  return response.data?.data || response.data;
};

/**
 * Get all patients for appointment creation (includes payer details)
 */
const getAllPatients = async (params: { prefix?: string; page?: number; limit?: number }): Promise<any> => {
  const response = await apiClient.get(
    API_ENDPOINTS.APPOINTMENTS.GET_ALL_PATIENTS,
    { params }
  );
  return response.data;
};

/**
 * Appointments API module
 */
export const appointmentsApi = {
  getAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  getAvailableSlots,
  createSchedule,
  getAllSchedules,
  getScheduleById,
  updateSchedule,
  generateSlots,
  createNewAppointment,
  getAppointmentList,
  cancelAppointment,
  rescheduleAppointment,
  checkIn,
  cancelCheckIn,
  getPastFutureAppointments,
  getAppointmentDetails,
  fetchPayerList: async () => {
    const response = await apiClient.get<{
      success: boolean;
      message: string;
      data: Array<{ payerId: string; payerName: string; payerType?: string }>;
    }>(API_ENDPOINTS.APPOINTMENTS.FETCH_PAYER_LIST);
    return response.data.data;
  },
  getAllPatients,
};
