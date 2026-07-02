export interface PayerDetails {
    payerId: string;
    payerName?: string;
    payerType?: string;
}

export interface CreateAppointmentPayload {
  patientId: string;
  registrationId: string;
  facilityId: string;
  employeeId?: string; // Resource/Doctor ID
  appointmentDate: string;
  startTime: string;
  endTime: string;
  appointmentType?: string;
  status: 'SCHEDULED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'WAITLIST';
  reasonForVisit?: string;
  notes?: string;
  visitType?: 'NEW' | 'FOLLOW_UP' | 'PROCEDURE' | 'CONSULTATION';
  consultationType?: 'IN_PERSON' | 'VIDEO' | 'AUDIO';
  
  // Payer details - NEW
  payerDetails?: PayerDetails;
}
