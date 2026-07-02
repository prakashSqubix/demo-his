/**
 * Pharmacy Module API Functions
 * 
 * Provides typed functions for pharmacy-related operations.
 */

import { apiClient } from '../client';
import { API_ENDPOINTS } from '../endpoints';
import type {
  Supplier,
  Medicine,
  StockOrder,
  StockEntry,
  Rack,
  InventoryItem,
  InventoryListItem, SupplierCatalogueItem,
  PharmacyCartCreatePayload,
  PharmacyCartCreateResponse,
  PharmacyCartItem,
  PharmacyCartUpdateItemsPayload,
  PharmacyCartOrder,
  PharmacyCartPagination,
  PharmacyCartQueryResult,
  PharmacyPaginatedResult,
  PharmacySalesInventoryBatch,
  PharmacySalesMedicine,
  PharmacySalesMedicineBatch,
  PharmacySalesMedicineInventory,
  PharmacySale,
  PharmacyReturn,
} from '@/types/pharmacy';

const emptyCartQueryResult: PharmacyCartQueryResult = {
  mode: 'items',
  orders: [],
  items: [],
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null;
};

const isPharmacyCartItem = (value: unknown): value is PharmacyCartItem => {
  return isRecord(value) && typeof value.cartItemId === 'string';
};

const isPharmacyCartOrder = (value: unknown): value is PharmacyCartOrder => {
  return isRecord(value) && Array.isArray(value.items);
};

const toCartPagination = (value: unknown): PharmacyCartPagination | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }

  return {
    currentPage: Number(value.currentPage) || 1,
    totalPages: Number(value.totalPages) || 1,
    totalItems: Number(value.totalItems) || 0,
    itemsPerPage: Number(value.itemsPerPage) || 0,
  };
};

const flattenCartItems = (orders: PharmacyCartOrder[]): PharmacyCartItem[] => {
  return orders.flatMap((order) => order.items || []);
};

const normalizeCartQueryResult = (payload: unknown): PharmacyCartQueryResult => {
  if (isRecord(payload)) {
    const nestedData = payload.data;
    const pagination = toCartPagination(payload.pagination);

    if (Array.isArray(nestedData)) {
      const shouldTreatAsOrders = nestedData.length === 0 ? Boolean(pagination) : nestedData.some(isPharmacyCartOrder);

      if (shouldTreatAsOrders) {
        const orders = nestedData.filter(isPharmacyCartOrder);
        return {
          mode: 'orders',
          orders,
          items: flattenCartItems(orders),
          pagination,
        };
      }

      return {
        mode: 'items',
        orders: [],
        items: nestedData.filter(isPharmacyCartItem),
        pagination,
      };
    }
  }

  if (Array.isArray(payload)) {
    if (payload.some(isPharmacyCartOrder)) {
      const orders = payload.filter(isPharmacyCartOrder);
      return {
        mode: 'orders',
        orders,
        items: flattenCartItems(orders),
      };
    }

    return {
      mode: 'items',
      orders: [],
      items: payload.filter(isPharmacyCartItem),
    };
  }

  return emptyCartQueryResult;
};

const toOptionalString = (value: unknown): string | undefined => {
  return typeof value === 'string' && value.trim() ? value : undefined;
};

const toOptionalNumber = (value: unknown): number | undefined => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const toOptionalBoolean = (value: unknown): boolean | undefined => {
  return typeof value === 'boolean' ? value : undefined;
};

const emptyPaginatedResult = <T>(): PharmacyPaginatedResult<T> => ({
  total: 0,
  totalPages: 1,
  page: 1,
  limit: 0,
  data: [],
});

const toSalesMedicineBatch = (value: unknown): PharmacySalesMedicineBatch | null => {
  if (!isRecord(value)) {
    return null;
  }

  const batchNumber = toOptionalString(value.batchNumber) || toOptionalString(value.batchId);

  if (!batchNumber) {
    return null;
  }

  return {
    batchId: toOptionalString(value.batchId) || batchNumber,
    batchNumber,
    supplierId: toOptionalString(value.supplierId),
    quantity: toOptionalNumber(value.quantity),
    availableSaleUnits: toOptionalNumber(value.availableSaleUnits),
    expiryDate: toOptionalString(value.expiryDate) || null,
    status: toOptionalString(value.status) || null,
    conversionFactor: toOptionalNumber(value.conversionFactor),
    packFormula: toOptionalString(value.packFormula) || null,
    mrp: toOptionalNumber(value.mrp),
    saleUnit: toOptionalString(value.saleUnit),
    looseUnit: toOptionalString(value.looseUnit),
    allowLooseSale: toOptionalBoolean(value.allowLooseSale),
  };
};

const toSalesMedicine = (value: unknown): PharmacySalesMedicine | null => {
  if (!isRecord(value)) {
    return null;
  }

  const medicineId = toOptionalString(value.medicineId) || toOptionalString(value._id);
  const medicineName = toOptionalString(value.medicineName);
  const saleUnit = toOptionalString(value.saleUnit);

  if (!medicineId || !medicineName || !saleUnit) {
    return null;
  }

  const batches = Array.isArray(value.batches)
    ? value.batches
        .map(toSalesMedicineBatch)
        .filter((batch): batch is PharmacySalesMedicineBatch => batch !== null)
    : undefined;

  return {
    _id: toOptionalString(value._id) || medicineId,
    medicineId,
    medicineName,
    genericName: toOptionalString(value.genericName) || null,
    manufacturer: toOptionalString(value.manufacturer) || null,
    composition: toOptionalString(value.composition) || null,
    saleUnit,
    looseUnit: toOptionalString(value.looseUnit) || null,
    conversionFactor: toOptionalNumber(value.conversionFactor),
    allowLooseSale: toOptionalBoolean(value.allowLooseSale),
    rackLocation: toOptionalString(value.rackLocation) || null,
    availableSaleUnits: toOptionalNumber(value.availableSaleUnits),
    availableLooseUnits: toOptionalNumber(value.availableLooseUnits),
    nearestExpiry: toOptionalString(value.nearestExpiry) || null,
    batches,
  };
};

const toPaginatedResult = <T>(
  payload: unknown,
  mapper: (value: unknown) => T | null
): PharmacyPaginatedResult<T> => {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    return emptyPaginatedResult<T>();
  }

  const data = payload.data
    .map(mapper)
    .filter((item): item is T => item !== null);

  return {
    total: toOptionalNumber(payload.total) || data.length,
    totalPages: toOptionalNumber(payload.totalPages) || 1,
    page: toOptionalNumber(payload.page) || 1,
    limit: toOptionalNumber(payload.limit) || data.length,
    data,
  };
};

const toSalesInventoryBatch = (value: unknown): PharmacySalesInventoryBatch | null => {
  if (!isRecord(value)) {
    return null;
  }

  const batchNumber = toOptionalString(value.batchNumber) || toOptionalString(value.batchId);

  if (!batchNumber) {
    return null;
  }

  return {
    batchId: batchNumber,
    batchNumber,
    expiryDate: toOptionalString(value.expiryDate) || null,
    availableSaleUnits: toOptionalNumber(value.availableSaleUnits) || 0,
    mrp: toOptionalNumber(value.mrp) || 0,
  };
};

const toSalesMedicineInventory = (payload: unknown): PharmacySalesMedicineInventory | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const medicineId = toOptionalString(payload.medicineId);

  if (!medicineId) {
    return null;
  }

  const batches = Array.isArray(payload.batches)
    ? payload.batches
        .map(toSalesInventoryBatch)
        .filter((batch): batch is PharmacySalesInventoryBatch => batch !== null)
    : [];

  return {
    _id: toOptionalString(payload._id) || medicineId,
    medicineId,
    allowLooseSale: Boolean(payload.allowLooseSale),
    totalSaleUnits: toOptionalNumber(payload.totalSaleUnits) || 0,
    batches,
  };
};

const toCartCreateResponse = (payload: unknown): PharmacyCartCreateResponse | null => {
  if (!isRecord(payload)) {
    return null;
  }

  const cartId = toOptionalString(payload.cartId) || toOptionalString(payload._id);

  if (!cartId) {
    return null;
  }

  return {
    cartId,
    patientName: toOptionalString(payload.patientName) || null,
    patientPhone: toOptionalString(payload.patientPhone) || null,
  };
};

/**
 * Supplier Master APIs
 */
export const pharmacyApi = {
  getCartOrders: async (params?: { name?: string; phone?: string; page?: number; limit?: number }): Promise<PharmacyCartQueryResult> => {
    const queryParams: Record<string, any> = {};

    if (params?.name) queryParams.name = params.name;
    if (params?.phone) queryParams.phone = params.phone;
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;

    const response = await apiClient.get(
      API_ENDPOINTS.PHARMACY.SALES_CART,
      { params: queryParams }
    );
    return normalizeCartQueryResult(response.data.data);
  },

  searchSalesMedicines: async (query: string): Promise<PharmacyPaginatedResult<PharmacySalesMedicine>> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_MEDICINES_SEARCH, {
      params: { q: query },
    });
    return toPaginatedResult(response.data.data, toSalesMedicine);
  },

  getSalesMedicineInventory: async (medicineId: string): Promise<PharmacySalesMedicineInventory | null> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_MEDICINE_INVENTORY(medicineId));
    return toSalesMedicineInventory(response.data.data);
  },

  getSalesMedicineAlternatives: async (medicineId: string): Promise<PharmacyPaginatedResult<PharmacySalesMedicine>> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_MEDICINE_ALTERNATIVES(medicineId));
    return toPaginatedResult(response.data.data, toSalesMedicine);
  },

  searchCustomers: async (query: string): Promise<any> => {
    const response = await apiClient.get(`/pharmacy/customers/search?q=${encodeURIComponent(query)}`);
    return response.data;
  },

  getCustomerSummary: async (patientIdOrPhone: string): Promise<any> => {
    const response = await apiClient.get(`/pharmacy/customers/${encodeURIComponent(patientIdOrPhone)}/summary`);
    return response.data.data;
  },

  getCustomerTimeline: async (patientIdOrPhone: string): Promise<any[]> => {
    const response = await apiClient.get(`/pharmacy/customers/${encodeURIComponent(patientIdOrPhone)}/timeline`);
    return response.data.data;
  },

  createCartOrder: async (payload: PharmacyCartCreatePayload): Promise<PharmacyCartCreateResponse> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_CART, payload);
    const responseData = response.data?.data || response.data;
    const cartResponse = toCartCreateResponse(responseData);

    if (!cartResponse) {
      throw new Error('Cart creation response did not include a cart identifier.');
    }

    return cartResponse;
  },

  updateCartItems: async (cartId: string, payload: PharmacyCartUpdateItemsPayload): Promise<PharmacyCartItem[]> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_CART_UPDATE_ITEMS(cartId), payload);
    return Array.isArray(response.data.data)
      ? response.data.data.filter(isPharmacyCartItem)
      : [];
  },

  importCartToBilling: async (cartId: string): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.IMPORT_CART_TO_BILLING(cartId));
    return response.data?.data || response.data;
  },

  cancelCart: async (cartId: string): Promise<any> => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.SALES_CART_CANCEL(cartId));
    return response.data;
  },

  processPharmacyPayment: async (payload: { billId: string, amount: number, paymentMode: string, transactionId?: string, referenceNumber?: string, notes?: string }): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.PHARMACY_PAYMENT, payload);
    return response.data;
  },

  // Dashboard
  getDashboard: async (): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.DASHBOARD || '/pharmacy');
    return response.data.data;
  },

  // Inventory
  getInventory: async (params?: { query?: string; rackLocation?: string; category?: string; page?: number; limit?: number }): Promise<{ data: InventoryListItem[], pagination: any }> => {
    const defaultParams = { limit: 25, ...params };
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.INVENTORY, { params: defaultParams });
    return response.data.data;
  },
  getInventoryById: async (id: string): Promise<InventoryItem> => {
    const response = await apiClient.get(`${API_ENDPOINTS.PHARMACY.INVENTORY}/${id}`);
    return response.data.data || response.data;
  },
  getLowStock: async (threshold?: number): Promise<InventoryListItem[]> => {
    const params = threshold ? { threshold } : {};
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.LOW_STOCK, { params });
    const rawData = response.data.data || [];
    return rawData.map((item: any) => ({
      _id: item._id,
      name: item.medicineName || item.name,
      rackLocation: item.rackLocation || 'General',
      category: item.category,
      totalStock: item.currentStock || item.totalStock || 0,
      status: item.status || 'ACTIVE',
      action: ''
    }));
  },
  getInventoryMovements: async (medicineId: string, params?: { page?: number; limit?: number; type?: string }) => {
    const url = API_ENDPOINTS.PHARMACY.MOVEMENTS.replace(':id', medicineId);
    const response = await apiClient.get(url, { params });
    return response.data.data;
  },
  getGlobalMovements: async (params?: { page?: number; limit?: number; type?: string }) => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.GLOBAL_MOVEMENTS, { params });
    return response.data.data;
  },

  // Suppliers
  createSupplier: async (data: Supplier) => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SUPPLIER, data);
    return response.data;
  },
  getSuppliers: async (params?: { query?: string; isActive?: boolean }): Promise<Supplier[]> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SUPPLIERS, { params });
    // Structure: response.data.data.data (paginated array)
    return response.data.data?.data || response.data.data || response.data || [];
  },
  getSupplierById: async (id: string): Promise<Supplier> => {
    const response = await apiClient.get(`${API_ENDPOINTS.PHARMACY.SUPPLIER}/${id}`);
    return response.data.data || response.data;
  },
  updateSupplier: async (id: string, data: Partial<Supplier>) => {
    const response = await apiClient.put(`${API_ENDPOINTS.PHARMACY.SUPPLIER}/${id}`, data);
    return response.data;
  },
  deactivateSupplier: async (id: string) => {
    const response = await apiClient.delete(`${API_ENDPOINTS.PHARMACY.SUPPLIER}/${id}`);
    return response.data;
  },
  // Supplier Mappings
  getSupplierMappings: async (supplierId: string, mappingType?: string): Promise<any[]> => {
    const params: any = {};
    if (mappingType) params.mappingType = mappingType;
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SUPPLIER_MAPPING_BY_SUPPLIER(supplierId), { params });
    return response.data.data || [];
  },
  saveSupplierMapping: async (mapping: any): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SUPPLIER_MAPPING, mapping);
    return response.data.data || response.data;
  },
  updateSupplierMapping: async (supplierId: string, mappingId: string, mapping: any): Promise<any> => {
    const response = await apiClient.patch(API_ENDPOINTS.PHARMACY.SUPPLIER_MAPPING_BY_ID(mappingId), mapping);
    return response.data.data || response.data;
  },
  deleteSupplierMapping: async (supplierId: string, mappingId: string): Promise<any> => {
    // Soft-delete specific mapping by patching isActive to false
    const response = await apiClient.patch(API_ENDPOINTS.PHARMACY.SUPPLIER_MAPPING_BY_ID(mappingId), { isActive: false });
    return response.data.data || response.data;
  },
  // Stock Orders (Purchase Orders)
  searchMedicines: async (query: string, supplierId?: string): Promise<Medicine[]> => {
    const params: any = { query };
    if (supplierId) params.supplierId = supplierId;
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.MEDICINE_SEARCH, { params });
    return response.data.data?.data || response.data.data || response.data || [];
  },
  createOrder: async (data: StockOrder) => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.ORDER, data);
    return response.data;
  },
  getOrders: async (params?: { orderId?: string; status?: string; supplierId?: string; page?: number; limit?: number }): Promise<{ data: StockOrder[], pagination: any }> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.ORDERS, { params });
    return response.data.data;
  },
  getOrderById: async (id: string): Promise<StockOrder> => {
    const response = await apiClient.get(`${API_ENDPOINTS.PHARMACY.ORDER}/${id}`);
    return response.data.data || response.data;
  },
  updateOrder: async (id: string, data: Partial<StockOrder>) => {
    const response = await apiClient.put(`${API_ENDPOINTS.PHARMACY.ORDER}/${id}`, data);
    return response.data;
  },

  // Stock Entry (Receiving)
  createStockEntry: async (data: StockEntry) => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.STOCK_ENTRY, data);
    return response.data;
  },
  getStockEntries: async (params?: { page?: number; limit?: number }): Promise<{ data: StockEntry[], pagination: any }> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.STOCK_ENTRY, { params });
    return response.data.data;
  },
  getStockEntryById: async (id: string): Promise<StockEntry> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.STOCK_ENTRY_BY_ID(id));
    return response.data.data || response.data;
  },
  verifyStockEntry: async (id: string) => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.STOCK_ENTRY_VERIFY(id));
    return response.data;
  },

  // Rack Management
  createRack: async (data: Rack) => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.RACK, data);
    return response.data;
  },
  getRacks: async (): Promise<Rack[]> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.RACKS);
    return response.data.data?.data || response.data.data || response.data || [];
  },
  updateRack: async (id: string, data: Partial<Rack>) => {
    const response = await apiClient.put(`${API_ENDPOINTS.PHARMACY.RACK}/${id}`, data);
    return response.data;
  },
  deleteRack: async (id: string) => {
    const response = await apiClient.delete(`${API_ENDPOINTS.PHARMACY.RACK}/${id}`);
    return response.data;
  },

  // Supplier Catalogue
  getSupplierCatalogue: async (supplierId: string): Promise<any[]> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.CATALOGUE_BY_SUPPLIER(supplierId));
    return response.data.data?.data || response.data.data || response.data || [];
  },
  addToSupplierCatalogue: async (data: Partial<SupplierCatalogueItem>): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.CATALOGUE, data);
    return response.data;
  },
  bulkCreateCatalogue: async (supplierId: string, items: any[]): Promise<any> => {
    const response = await apiClient.post(`${API_ENDPOINTS.PHARMACY.CATALOGUE}/bulk`, {
      supplierId,
      items
    });
    return response.data;
  },
  updateCatalogueItem: async (id: string, data: any): Promise<any> => {
    const response = await apiClient.put(`${API_ENDPOINTS.PHARMACY.CATALOGUE}/${id}`, data);
    return response.data;
  },
  deleteCatalogueItem: async (id: string): Promise<any> => {
    const response = await apiClient.delete(`${API_ENDPOINTS.PHARMACY.CATALOGUE}/${id}`);
    return response.data;
  },

  // Pharmacy Sales & Returns
  getPharmacySales: async (params: { page: number; limit: number; invoiceNumber?: string; patientName?: string;
    patientPhone?: string; query?: string }): Promise<PharmacyPaginatedResult<PharmacySale>> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_LIST, { params });
    return response.data.data;
  },
  getPharmacyReturns: async (params: { page: number; limit: number; invoiceNumber?: string; patientName?: string; patientPhone?: string; query?: string }): Promise<PharmacyPaginatedResult<PharmacyReturn>> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_RETURNS, { params });
    return response.data.data;
  },

  completePharmacyBilling: async (payload: any): Promise<any> => {
    const response = await apiClient.post('/billing/pharmacy/complete-billing', payload);
    return response.data?.data || response.data;
  },
  processPharmacyReturn: async (data: any): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_RETURNS, data);
    return response.data;
  },
  cancelSalesReturn: async (returnId: string): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_RETURN_CANCEL(returnId));
    return response.data;
  },
  generateCreditNote: async (returnId: string, refundMode: string = 'CREDIT'): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_CREDIT_NOTE, { returnId, refundMode });
    return response.data;
  },
  processRefund: async (returnId: string, refundMode: string = 'CASH'): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_REFUND, { returnId, refundMode });
    return response.data;
  },
  getCustomerCredits: async (patientPhone: string): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_CUSTOMER_CREDITS, { params: { patientPhone } });
    return response.data.data;
  },
  applyCredit: async (cartId: string, creditNoteIds: string[], amount: number): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_APPLY_CREDIT(cartId), { creditNoteIds, amount });
    return response.data;
  },
  refundCreditNoteBalance: async (cnId: string, refundMode: string = 'CASH', transactionRef?: string): Promise<any> => {
    const body: Record<string, string> = { refundMode };
    if (transactionRef) body.transactionRef = transactionRef;
    const response = await apiClient.post(`${API_ENDPOINTS.PHARMACY.SALES_CREDIT_NOTE}/${cnId}/refund`, body);
    return response.data;
  },
  getReturnableItems: async (invoiceId: string): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_RETURNABLE_ITEMS(invoiceId));
    return response.data.data;
  },

  // New return management APIs
  searchInvoices: async (params: {
    invoiceNumber?: string;
    patientName?: string;
    patientPhone?: string;
    registrationId?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_INVOICE_SEARCH, { params });
    return response.data.data;
  },

  getReturnDetails: async (returnId: string): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_RETURN_DETAILS(returnId));
    return response.data.data;
  },

  verifyReturn: async (returnId: string, dto: {
    items: { medicineId: string; action: 'APPROVE' | 'REJECT'; pharmacistNotes?: string }[];
    pharmacistNotes?: string;
  }): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.SALES_RETURN_VERIFY(returnId), dto);
    return response.data;
  },

  getCreditNoteList: async (params: {
    creditNoteNumber?: string;
    patientPhone?: string;
    patientName?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_CREDIT_NOTES_LIST, { params });
    return response.data.data;
  },

  getCreditNoteDetails: async (cnId: string): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.SALES_CREDIT_NOTE_DETAILS(cnId));
    return response.data.data;
  },

  // Auto Orders
  getAutoOrders: async (params?: { status?: string; page?: number; limit?: number }): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.AUTO_ORDERS, { params });
    return response.data;
  },
  getAutoOrderById: async (id: string): Promise<any> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.AUTO_ORDER_BY_ID(id));
    return response.data.data;
  },
  createAutoOrder: async (payload: any): Promise<any> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.AUTO_ORDERS, payload);
    return response.data;
  },
  updateAutoOrder: async (id: string, payload: any): Promise<any> => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.AUTO_ORDER_BY_ID(id), payload);
    return response.data;
  },
  // Verify sends back the same shape as received from GET /pharmacy/auto-orders/:id
  verifyAutoOrder: async (id: string, orderPayload: any): Promise<any> => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.AUTO_ORDER_VERIFY(id), orderPayload);
    return response.data;
  },
  cancelAutoOrder: async (id: string): Promise<any> => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.AUTO_ORDER_CANCEL(id));
    return response.data;
  },

  // Expiry Management
  getExpiredStock: async (facilityId?: string, page: number = 1, limit: number = 10) => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.EXPIRY_STOCK, { params: { facilityId, page, limit } });
    return response.data;
  },
  performDisposalAction: async (payload: any) => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.EXPIRY_ACTION, payload);
    return response.data;
  },
  getExpiryReports: async (type: string, facilityId?: string) => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.EXPIRY_REPORTS, { params: { type, facilityId } });
    return response.data;
  },

  // Medicine Master
  getMedicineMasterList: async (params?: import('@/types/pharmacy').QueryMedicineMasterDto): Promise<{ data: import('@/types/pharmacy').MedicineMasterData[], pagination: any }> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.MEDICINE_MASTER, { params });
    return response.data.data;
  },
  getMedicineMasterById: async (id: string): Promise<import('@/types/pharmacy').MedicineMasterData> => {
    const response = await apiClient.get(API_ENDPOINTS.PHARMACY.MEDICINE_MASTER_BY_ID(id));
    return response.data.data || response.data;
  },
  createMedicineMaster: async (data: import('@/types/pharmacy').CreateMedicineMasterDto): Promise<import('@/types/pharmacy').MedicineMasterData> => {
    const response = await apiClient.post(API_ENDPOINTS.PHARMACY.MEDICINE_MASTER, data);
    return response.data.data || response.data;
  },
  updateMedicineMaster: async (id: string, data: import('@/types/pharmacy').UpdateMedicineMasterDto): Promise<import('@/types/pharmacy').MedicineMasterData> => {
    const response = await apiClient.put(API_ENDPOINTS.PHARMACY.MEDICINE_MASTER_BY_ID(id), data);
    return response.data.data || response.data;
  },
  deleteMedicineMaster: async (id: string): Promise<any> => {
    const response = await apiClient.delete(API_ENDPOINTS.PHARMACY.MEDICINE_MASTER_BY_ID(id));
    return response.data;
  },
};
