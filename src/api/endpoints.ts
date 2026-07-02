// API Endpoint Definitions
// Organized by module for scalability and maintainability

/**
 * Centralized API endpoint definitions organized by business domain.
 * 
 * To add a new module:
 * 1. Add a new key to API_ENDPOINTS (e.g., BILLING, PATIENT, PHARMACY)
 * 2. Define endpoint paths as string constants
 * 3. Use 'as const' assertion for type safety
 * 4. Create corresponding module file in src/api/modules/
 * 
 * Example:
 * BILLING: {
 *   CREATE_INVOICE: '/billing/create-invoice',
 *   GET_INVOICES: '/billing/invoices',
 * }
 */
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/users/login-user',
    REFRESH_TOKEN: '/users/refresh',
    LOGOUT: '/users/logout',
    SELECT_TENANT: '/users/select-tenant',
    SELECT_FACILITY: '/users/select-facility',
    SELECT_ROLE: '/users/select-role',
    SWITCH_ROLE: '/users/switch-role',
    SWITCH_FACILITY: '/users/switch-facility',
    FORGOT_PASSWORD: '/users/forgot-password',
    RESET_PASSWORD: '/users/reset-password',
  },
  RBAC: {
    CREATE_ROLE: '/rbac/create-role',
    GET_ROLE: '/rbac/get-role',
    GET_OWN_ROLE: '/rbac/get-own-role',
    GET_ALL_ROLES: '/rbac/all-roles',
    UPDATE_ROLE: '/rbac/update-role',
    DELETE_ROLE: '/rbac/delete-role',
  },
  PATIENT: {
    CREATE_REGISTRATION: '/patient-registration/create-patient',
    GET_ALL_PATIENTS: '/patient-registration/get-all-patients',
    SEARCH: '/patient-registration/search',
    GET_BY_ID: '/patient-registration/get-patient-by-id',
    UPDATE: '/patient-registration/update-patient-by-id',
    GET_LATEST_VISIT_HISTORY: '/patient-registration/get-latest-visit-history',
    FETCH_PAYER_LIST: '/patient-registration/fetch-payer-list',
  },
  FACILITY: {
    REGISTER: '/facility/register',
    GET_ALL: '/facility/get-all-facilities',
    GET_BY_ID: '/facility/get-facilities-by-id',
    UPDATE: '/facility/update-facility',
    UPDATE_STATUS: '/facility/update-facility-status',
    DELETE: '/facility/delete-facility',
  },
  USERS: {
    CREATE: '/users/create-user',
    GET_ALL: '/users/get-all-users',
    GET_BY_ID: '/users/get-user-by-id',
    UPDATE: '/users/update-user-by-id',
    DELETE: '/users/delete-user-by-id',
    GET_OWN_DATA: '/users/get-own-user-data',
  },
  APPOINTMENTS: {
    CREATE: '/appointments/create',
    GET_ALL: '/appointments',
    GET_BY_ID: '/appointments',
    UPDATE: '/appointments/update',
    DELETE: '/appointments/delete',
    GET_SLOTS: '/appointments/slots',
    SAVE_SCHEDULE: '/appointment/save-schedule',
    GET_ALL_SCHEDULES: '/appointment/get-all-schedules',
    GET_SCHEDULE_BY_ID: '/appointment/get-schedule',
    UPDATE_SCHEDULE: '/appointment/update-schedule',
    GENERATE_SLOTS: '/appointment/generate-slots',
    CREATE_APPOINTMENT: '/appointment/create-appointment',
    GET_APPOINTMENT_LIST: '/appointment/appointment-list',
    CANCEL_APPOINTMENT: '/appointment/cancel-appointment',
    RESCHEDULE_APPOINTMENT: '/appointment/move-appointment',
    GET_PAST_FUTURE_APPOINTMENTS: '/appointment/get-past-future-appointments',
    CHECK_IN: '/appointment/check-in',
    FETCH_PAYER_LIST: '/appointment/fetch-payer-list',
    GET_DETAILS: '/appointment/get-appointment-details',
    GET_ALL_PATIENTS: '/appointment/get-all-patients',
    CANCEL_CHECK_IN: '/appointment/cancel-check-in',
  },
  FILE_UPLOAD: {
    UPLOAD_SINGLE: '/file-upload/upload-single',
    SIGNED_URL: '/file-upload/signed-url',
    LAB_RECORDS: '/file-upload/lab-records',
  },
  EMPLOYEE: {
    CREATE: '/employee/create-employee',
    GET_ALL: '/employee/get-all-employees',
    GET_ALL_DOCTORS: '/employee/get-all-doctors',
    GET_BY_ID: '/employee/get-employee-by-id',
    UPDATE: '/employee/update-employee-by-id',
    DELETE: '/employee/delete-employee-by-id',
  },
  TENANT: {
    GET_BY_ID: '/tenant/get-tenant-by-id',
    UPDATE: '/tenant/update-tenant',
    LIST_SEQUENCES: '/tenant/list-sequences',
    SET_SEQUENCE: '/tenant/set-sequence',
    DELETE_SEQUENCE: '/tenant/delete-sequence',
    UPDATE_SEQUENCE: '/tenant/update-sequence',
  },
  DEPARTMENT: {
    CREATE: '/departments',
    GET_ALL: '/departments',
    ADD: '/departments/add',
    UPDATE: '/departments',
    DELETE: '/departments',
  },
  DASHBOARD: {
    GET_ALL_CARDS: '/dashboard/all-card-data',
    CONFIGURE: '/dashboard/configure-dashboard',
    UPDATE: '/dashboard/update-dashboard',
    GET_DASHBOARD: '/dashboard/get-dashboard',
    GET_ALL_DASHBOARDS: '/dashboard/get-all-dashboards',
    GET_BY_ID: '/dashboard/get-dashboard-by-id',
    PREVIEW: '/dashboard/preview',
  },
  EMR: {
    GET_VISIT_LIST: '/emr/visit-list',
    GET_EMR_DATA: '/emr/get-emr-data',
    SAVE_EMR_DATA: '/emr/save-emr-data',
    UPDATE_VISIT_STATUS: '/emr/update-visit-status',
    GET_VISIT_HISTORY: '/emr/visit-history',
    GET_SECTION_VISIT_HISTORY: '/emr/section-visit-history',
    GET_PATIENT_BY_ID: '/emr/get-patient-by-id',
    SEARCH_SERVICES: '/emr/service',
    GET_LAB_RECORDS: '/emr/doctor/get-lab-records',
  },
  REPORT_BUILDER: {
    LIST: 'report-builder/templates',
    GENERATE_PDF: 'emr/prescription/generate',
  },
  AUDIT: {
    GET_LOGS: '/audit/logs',
    GET_SUMMARY: '/audit/summary',
    GET_USER_LOGS: '/audit/user',
    GET_SENSITIVE_LOGS: '/audit/sensitive',
  },
  BILLING: {
    PREVIEW_ITEMS: '/billing/preview-items',
    CREATE_BILL: '/billing',
    GET_SUMMARY: '/billing/billing-summary',
    GET_PATIENT_BILLS: '/billing/patient',
    SEARCH_SERVICES: '/billing/services/search',
    SIGNED_VISITS: '/billing/emr/signed-visits',
    QUERY_BILLS: '/billing/query',
    GET_PATIENT_BY_ID: '/billing/get-patient-by-id',
    GET_BILL_DETAILS: '/billing/details', // + /:billNumber
    RECORD_PAYMENT: '/billing/payment',
    GET_ALL_PATIENTS: '/billing/get-all-patients',
    ADD_ITEMS: '/billing', // + /:billNumber/items
    UPDATE_BILL: '/billing/update', // + /:billNumber
    CANCEL_BILL: (billNumber: string) => `/billing/${billNumber}/cancel`,
    GET_LAB_ORDERS: '/billing/lab-orders',
  },
  SERVICES: {
    GET: '/service',
    GET_BY_ID: '/service',
    SEARCH: '/service/search',
    CREATE: '/service',
    UPDATE: '/service',
    DELETE: '/service/delete',
    CHECK_CODE: '/service/check',
    BULK: '/service/bulk',
  },
  PAYER: {
    CREATE: '/payer-master',
    GET_ALL: '/payer-master',
    GET_BY_ID: '/payer-master', // + /:id
    UPDATE: '/payer-master', // + /:id
    SERVICE_RULE: {
      CREATE: '/payer-service-rule',
      GET_ALL: '/payer-service-rule', // query params can be added
      UPDATE: '/payer-service-rule', // + /:ruleId
    },
    SET_DEFAULT: '/payer-master', // + /:id/set-default
    GET_DEFAULT: '/payer-master/default',
  },
  TARIFF: {
    PLAN: {
      GET_ALL: '/tariff-plan',
      CREATE: '/tariff-plan',
      GET_BY_ID: '/tariff-plan', // + /:id
      UPDATE: '/tariff-plan', // + /:id
    },
    RATE: {
      CREATE: '/tariff-rate', // POST
      GET: '/tariff-rate', 
      UPDATE: '/tariff-rate', // + /:id
      GET_ALL: '/tariff-rate',
    },
    RULES: {
      CREATE: '/tariff-rule',
      GET_ALL: '/tariff-rule',
      UPDATE: '/tariff-rule', // + /:ruleId
      GET_BY_ID: '/tariff-rule',
    }
  },
  LMS: {
    LAB_ORDERS: '/lms/lab-orders',
    PENDING_SAMPLES: '/lms/samples/pending',
    COLLECT_SAMPLE: '/lms/samples/collect',
    ENTER_RESULT: '/lms/results',
    UPDATE_RESULT: '/lms/results', // + /:resultId
    VERIFY_RESULT: '/lms/results/verify',
    GENERATE_REPORT: '/lms/reports/generate',
    GET_REPORT: '/lms/reports', // + /:labOrderId
    GET_BY_VISIT: '/lms/results/visit', // + /:visitId
  },
  PHARMACY: {
    SUPPLIER: '/pharmacy/supplier',
    SUPPLIERS: '/pharmacy/suppliers',
    SUPPLIER_MAPPING: '/pharmacy/supplier-mapping',
    SUPPLIER_MAPPING_BY_SUPPLIER: (supplierId: string) => `/pharmacy/supplier-mapping/${supplierId}`,
    SUPPLIER_MAPPING_BY_ID: (id: string) => `/pharmacy/supplier-mapping/${id}`,
    MEDICINE_SEARCH: '/pharmacy/medicine/search',
    SALES_CART: '/pharmacy/sales/cart',
    SALES_CART_CANCEL: (cartId: string) => `/pharmacy/sales/cart/${cartId}/cancel`,
    SALES_MEDICINES_SEARCH: '/pharmacy/sales/medicines/search',
    SALES_MEDICINE_INVENTORY: (medicineId: string) => `/pharmacy/sales/medicines/${medicineId}/inventory`,
    SALES_MEDICINE_ALTERNATIVES: (medicineId: string) => `/pharmacy/sales/medicines/${medicineId}/alternatives`,
    SALES_CART_UPDATE_ITEMS: (cartId: string) => `/pharmacy/sales/cart/${cartId}/updateItems`,
    IMPORT_CART_TO_BILLING: (cartId: string) => `/billing/pharmacy/import-cart/${cartId}`,
    PHARMACY_PAYMENT: '/billing/pharmacy/payment',
    SALES_LIST: '/pharmacy/sales/fetch-list',
    SALES_RETURNS: '/pharmacy/sales/return',
    SALES_RETURN_CANCEL: (returnId: string) => `/pharmacy/sales/return/${returnId}/cancel`,
    SALES_CREDIT_NOTE: '/pharmacy/sales/credit-note',
    SALES_REFUND: '/pharmacy/sales/refund',
    SALES_CUSTOMER_CREDITS: '/pharmacy/sales/customer-credits',
    SALES_APPLY_CREDIT: (cartId: string) => `/pharmacy/sales/cart/${cartId}/apply-credit`,
    SALES_RETURNABLE_ITEMS: (invoiceId: string) => `/pharmacy/sales/invoice/${invoiceId}/returnable-items`,
    INVENTORY: '/pharmacy/inventory',
    LOW_STOCK: '/pharmacy/low-stock',
    EXPIRY_CALENDAR: '/pharmacy/expiry-calendar',
    MOVEMENTS: '/pharmacy/inventory/:id/movements',
    GLOBAL_MOVEMENTS: '/pharmacy/movements',
    MEDICINE_MASTER: '/pharmacy/medicine-master',
    MEDICINE_MASTER_BY_ID: (id: string) => `/pharmacy/medicine-master/${id}`,
    ORDER: '/pharmacy/order',
    ORDERS: '/pharmacy/orders',
    STOCK_ENTRY: '/pharmacy/stock-entry',
    STOCK_ENTRY_BY_ID: (id: string) => `/pharmacy/stock-entry/${id}`,
    STOCK_ENTRY_VERIFY: (id: string) => `/pharmacy/stock-entry/${id}/verify`,
    RACK: '/pharmacy/rack',
    RACKS: '/pharmacy/racks',
    CATALOGUE: '/pharmacy/supplier/catalogue',
    CATALOGUE_BY_SUPPLIER: (supplierId: string) => `/pharmacy/supplier/catalogue/${supplierId}`,
    SALES_INVOICE_SEARCH: '/pharmacy/sales/invoice/search',
    SALES_RETURN_DETAILS: (returnId: string) => `/pharmacy/sales/return/${returnId}`,
    SALES_RETURN_VERIFY: (returnId: string) => `/pharmacy/sales/return/${returnId}/verify`,
    SALES_CREDIT_NOTES_LIST: '/pharmacy/sales/credit-notes',
    SALES_CREDIT_NOTE_DETAILS: (cnId: string) => `/pharmacy/sales/credit-notes/${cnId}`,
    DASHBOARD: '/pharmacy/dashboard',
    EXPIRY_STOCK: '/pharmacy/expiry-management/stock',
    EXPIRY_ACTION: '/pharmacy/expiry-management/action',
    EXPIRY_REPORTS: '/pharmacy/expiry-management/reports',
    AUTO_ORDERS: '/pharmacy/auto-orders',
    AUTO_ORDER_BY_ID: (id: string) => `/pharmacy/auto-orders/${id}`,
    AUTO_ORDER_VERIFY: (id: string) => `/pharmacy/auto-orders/${id}/verify`,
    AUTO_ORDER_CANCEL: (id: string) => `/pharmacy/auto-orders/${id}/cancel`,
  },
} as const;
