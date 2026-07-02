export interface Supplier {
  id?: string;
  _id?: string;
  supplierId?: string;
  supplierCode?: string;
  supplierName: string;
  contactPerson?: string;
  phone?: string;
  email?: string;
  address?: string;
  licenseNumber?: string;
  gstNumber?: string;
  isActive: boolean;
  status?: 'ACTIVE' | 'INACTIVE';
  createdAt?: string;
  updatedAt?: string;
}

export interface SupplierColumnMapping {
  id?: string;
  _id?: string;
  supplierId: string;
  supplierName?: string;
  mappingName?: string;
  mappingType?: 'PURCHASE_ORDER' | 'STOCK_RECEIVE';
  fileType?: "csv" | "xlsx" | string;
  isDefault?: boolean;
  mappings?: any; // Fallback for old data
  columnMappings?: {
    medicineName?: string;
    genericName?: string;
    brandName?: string;
    medicineCode?: string;
    composition?: string;
    manufacturer?: string;
    batchNumber?: string;
    expiryDate?: string;
    manufacturingDate?: string;
    quantity?: string;
    conversionFactor?: string;
    packFormula?: string;
    unitPrice?: string;
    mrp?: string;
    taxPercentage?: string;
    discountPercentage?: string;
    totalAmount?: string;
    purchaseUnit?: string;
    estimatedUnitPrice?: string;
  };
  dateFormat?: string;
  headerRowIndex?: number;
  dataStartRowIndex?: number;
  confidence?: number;
  usageCount?: number;
  lastUsedAt?: string | null;
  isActive?: boolean;
  facilityId?: string;
  createdBy?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Medicine {
  id: string;
  _id?: string;
  medicineName: string;
  genericName?: string;
  composition: string;
  manufacturer?: string;
  category?: string;
  form?: string;
  rackLocation?: string;

  // Unit & Conversion Model
  purchaseUnit: string;      // e.g., "BOX"
  purchaseUnitSize: number;  // e.g., 100
  stockUnit: string;         // e.g., "TABLET"
  dispensingUnit: string;    // e.g., "TABLET"
  currentStock?: number;     // In Base Units
  packFormula?: string;
  moq?: number;
  saleUnit?: string;
  looseUnit?: string;
  conversionFactor?: number;
  lastPurchasePrice?: number;
  allowLooseSale?: boolean;
}

export interface StockOrderItem {
  medicineId?: string;
  medicine: {
    medicineId?: string;
    medicineName: string;
    genericName?: string;
    composition?: string;
    category?: string;
    stockUnit?: string;
    packFormula?: string;
    moq?: number;
    purchaseUnitSize?: number;
    conversionFactor?: number;    // Total base units per purchaseUnit (e.g. 500 TABLETS per BOX)
    stripsPerBox?: number;        // Intermediate unit count (e.g. 50 STRIPS per BOX)
    unitsPerStrip?: number;       // Base units per intermediate unit (e.g. 10 TABLETS per STRIP)
    intermediateUnit?: string;    // e.g. "STRIP"
    purchaseUnit?: string;
    looseUnit?: string;
    saleUnit?: string;
    allowLooseSale?: boolean;
  };
  orderedQuantity: number;        // In Purchase Units (e.g. BOX)
  purchaseUnit: string;           // e.g., "BOX"
  conversionFactor: number;       // Total base units per purchaseUnit (e.g. 500)
  stripsPerBox?: number;          // Intermediate unit count per purchaseUnit (e.g. 50)
  unitsPerStrip?: number;         // Base units per intermediate unit (e.g. 10)
  intermediateUnit?: string;      // e.g. "STRIP"
  receivedQuantity?: number;
  estimatedUnitPrice: number;     // Price per Purchase Unit
  packFormula?: string;
  moq?: number;
  purchaseUnitSize?: number;
  saleUnit?: string;
  looseUnit?: string;
  allowLooseSale?: boolean;
}

export interface StockOrder {
  id?: string;
  _id?: string;
  orderId?: string;
  supplier: {
    supplierId: string;
    supplierName: string;
  };
  items: StockOrderItem[];
  expectedDeliveryDate: string;
  notes?: string;
  status: 'DRAFT' | 'PENDING' | 'PARTIALLY_RECEIVED' | 'RECEIVED' | 'CANCELLED' | 'CREATED'; // Keeping CREATED for compatibility if needed, but adding DRAFT
  orderDate?: string;
  supplierName?: string;
  itemCount?: number;
}

export interface BatchInfo {
  batchNumber: string;
  expiryDate: string;

  // Received Quantity in Purchase Units
  receivedQtyPurchaseUnit: number;
  bonusQtyPurchaseUnit?: number; // Optional Bonus
  purchaseUnit?: string; // Optional in new DTO
  conversionFactor: number;

  // Total Base Units
  quantity: number; // This is the 'totalBaseStockAdded'

  unitPrice: number; // Price per Purchase Unit
  totalAmount: number;
  mrp: number;
  taxPercentage?: number; // Added
  packFormula?: string; // Added
  saleUnit?: string;
  looseUnit?: string;
  allowLooseSale?: boolean;
}

export interface StockEntryItem {
  medicine: {
    medicineName: string;
    genericName?: string;
    composition?: string;
    category?: string;
    rackLocation?: string;
    purchaseUnit: string;
    purchaseUnitSize?: number;
    stockUnit?: string;
    conversionFactor?: number; // Added
    packFormula?: string; // Added
    saleUnit?: string;
    looseUnit?: string;
    allowLooseSale?: boolean;
    medicineId?: string;
  };
  batches: BatchInfo[];
  saleUnit?: string;
  looseUnit?: string;
  allowLooseSale?: boolean;
  packFormula?: string;
  conversionFactor?: number;
}

export interface StockEntry {
  id?: string;
  _id?: string;
  medicineOrderId?: string;
  stockOrderId?: string;
  entryType: 'PURCHASE' | 'RETURN' | 'OPENING_STOCK' | 'ADJUSTMENT' | 'TRANSFER_IN' | 'DONATION';
  supplier: {
    supplierId: string;
    supplierName: string;
  };
  items: StockEntryItem[];
  invoiceNumber: string;
  invoiceDate: string;
  totalInvoiceAmount: number;
  netAmountPayable: number;
  isVerified?: boolean;
  totalQuantity?: number;
  totalValue?: number;
  notes?: string; // Added
  status?: 'PENDING' | 'VERIFIED' | 'CANCELLED';
  itemCount?: number;
}

export interface PharmacyCartAllocatedBatch {
  batchId: string;
  baseQuantity: number;
  isLoose: boolean;
  unitPrice: number;
}

export interface PharmacyCartItem {
  cartItemId: string;
  medicineId: string;
  medicineName: string;
  batchId?: string;
  quantity: number;
  saleUnit: string;
  price: string | number;
  allocatedBatches: PharmacyCartAllocatedBatch[];
  salePrice?: number;
  gstPercent?: number;
  total: number;
  gstAmount?: number;
  isLoose?: boolean;
}

export interface PharmacyCartOrder {
  _id: string;
  customerId?: string | null;
  doctorName?: string | null;
  prescriptionUrl?: string | null;
  registrationId?: string | null;
  patientName?: string | null;
  patientPhone?: string | null;
  patientAddress?: string | null;
  visitId?: string | null;
  subtotal?: number;
  gst?: number;
  discountValue?: number;
  discountType?: string | null;
  grandTotal?: number;
  facilityId?: string | null;
  items: PharmacyCartItem[];
  discount?: number;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PharmacyCartPagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface PharmacyCartQueryResult {
  mode: 'orders' | 'items';
  orders: PharmacyCartOrder[];
  items: PharmacyCartItem[];
  pagination?: PharmacyCartPagination;
}

export interface PharmacyPaginatedResult<T> {
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  data: T[];
}

export interface PharmacySalesMedicineBatch {
  batchId: string;
  batchNumber: string;
  supplierId?: string;
  quantity?: number;
  availableSaleUnits?: number;
  expiryDate?: string | null;
  status?: string | null;
  conversionFactor?: number;
  packFormula?: string | null;
  mrp?: number;
  saleUnit?: string;
  looseUnit?: string;
  allowLooseSale?: boolean;
}

export interface PharmacySalesMedicine {
  _id: string;
  medicineId: string;
  medicineName: string;
  genericName?: string | null;
  manufacturer?: string | null;
  composition?: string | null;
  saleUnit: string;
  looseUnit?: string | null;
  conversionFactor?: number;
  allowLooseSale?: boolean;
  rackLocation?: string | null;
  availableSaleUnits?: number;
  availableLooseUnits?: number;
  nearestExpiry?: string | null;
  batches?: PharmacySalesMedicineBatch[];
}

export interface PharmacySalesInventoryBatch {
  batchId: string;
  batchNumber: string;
  expiryDate?: string | null;
  availableSaleUnits: number;
  mrp: number;
}

export interface PharmacySalesMedicineInventory {
  _id: string;
  medicineId: string;
  allowLooseSale: boolean;
  totalSaleUnits: number;
  batches: PharmacySalesInventoryBatch[];
}

export interface PharmacyCartItemInput {
  medicineId: string;
  medicineName: string;
  batchId: string;
  quantity: number;
  saleUnit: string;
  price?: string;
}

export interface PharmacyCartCreateItemInput {
  medicineId: string;
  medicineName: string;
  batchId: string;
  quantity: number;
  saleUnit: string;
  mrp: number;
  discountPercent: number;
  discountAmt: number;
  netAmount: number;
}

export interface PharmacyCartCreatePayload {
  patientName: string;
  patientPhone: string;
  patientAddress?: string;
  doctorName?: string;
  customerId?: string;
  registrationId?: string;
  items: PharmacyCartCreateItemInput[];
}

export interface PharmacyCartCreateResponse {
  cartId: string;
  patientName?: string | null;
  patientPhone?: string | null;
}

export interface PharmacyCartUpdateItemsPayload {
  items?: PharmacyCartCreateItemInput[];
  discountValue?: number;
  discountType?: string;
}

export interface Rack {
  _id?: string;
  rackName: string;
  rackCode: string;
  description?: string;
  isActive?: boolean;
}

export enum PharmacyUnit {
  TABLET = 'TABLET',
  CAPSULE = 'CAPSULE',
  STRIP = 'STRIP',
  BOX = 'BOX',
  BOTTLE = 'BOTTLE',
  ML = 'ML',
  VIAL = 'VIAL',
  AMPULE = 'AMPULE',
  PACK = 'PACK',
  CARTON = 'CARTON',
  TUBE = 'TUBE',
  EACH = 'EACH',
  GRAM = 'GRAM',
  MG = 'MG',
}

export interface SupplierCatalogueItem {
  _id?: string;
  supplierId: string;
  medicineId: string;
  medicineName?: string; // For display
  supplierMedicineCode?: string;
  supplierMedicineName?: string;
  purchaseUnit: string; // Changed from enum to string for flexibility
  purchaseUnitSize: number;
  lastPurchasePrice?: number;
  moq?: number; // Added
  leadTime?: number; // Added
  costPerUnit?: number; // Added
  packFormula?: string; // Added
  conversionFactor?: number; // Added
  allowLooseSale?: boolean; // Added
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryItem {
  _id: string;
  medicineId: string;
  stock: {
    currentQuantity: number;
    looseQuantity?: number;
    minThreshold: number;
  };
  rackLocation: string;
  medicine: Medicine;
  lastUpdated?: string;
}

export interface InventoryListItem {
  _id: string;
  name: string;
  rackLocation: string;
  category: string | null;
  totalStock: number;
  status: string;
  action: string;
  saleUnit?: string;
  looseUnit?: string;
  packFormula?: string;
  looseStock?: number;
  minThreshold?: number;
  nearestExpiry?: string;
}

export const PHARMACY_UNIT_HIERARCHY: Record<string, {
  allowedSubUnits: string[];
  level: number;
  isBase: boolean;
  inventoryTrackable?: boolean;
  dispensable?: boolean;
}> = {
  CARTON: {
    allowedSubUnits: ['BOX'],
    level: 1,
    isBase: false,
    inventoryTrackable: true,
  },
  BOX: {
    allowedSubUnits: ['STRIP', 'BOTTLE', 'VIAL', 'AMPOULE', 'TUBE'],
    level: 2,
    isBase: false,
    inventoryTrackable: true,
  },
  STRIP: {
    allowedSubUnits: ['TABLET', 'CAPSULE'],
    level: 3,
    isBase: false,
    inventoryTrackable: true,
  },
  TABLET: {
    allowedSubUnits: [],
    level: 4,
    isBase: true,
    inventoryTrackable: true,
    dispensable: true,
  },
  CAPSULE: {
    allowedSubUnits: [],
    level: 4,
    isBase: true,
    inventoryTrackable: true,
    dispensable: true,
  },
  VIAL: {
    allowedSubUnits: ['ML'],
    level: 3,
    isBase: true,
    inventoryTrackable: true,
    dispensable: true,
  },
  BOTTLE: {
    allowedSubUnits: ['ML'],
    level: 3,
    isBase: false,
    inventoryTrackable: true,
  },
  ML: {
    allowedSubUnits: [],
    level: 4,
    isBase: true,
    dispensable: true,
  },
  AMPOULE: {
    allowedSubUnits: [],
    level: 3,
    isBase: true,
    dispensable: true,
  },
  TUBE: {
    allowedSubUnits: ['GM'],
    level: 3,
    isBase: false,
  },
  GM: {
    allowedSubUnits: [],
    level: 4,
    isBase: true,
    dispensable: true,
  }
};

export interface DashboardData {
  inventoryValue: {
    totalPurchaseValue: number;
    totalMrpValue: number;
  };
  fastMovers: Array<{
    medicineName: string;
    totalDispensed: number;
  }>;
  slowMovers: Array<{
    medicineName: string;
    currentStock: number;
    dispensedLast30Days: number;
  }>;
  deadStock: Array<{
    medicineName: string;
    currentStock: number;
  }>;
  expiryBuckets: {
    '0-30': { count: number; value: number };
    '31-60': { count: number; value: number };
    '61-90': { count: number; value: number };
    '90+': { count: number; value: number };
  };
  stockOutRisk: Array<{
    medicineName: string;
    currentStock: number;
    dailyConsumptionAvg: number;
    estimatedDaysRemaining: number;
  }>;
  totalMedicines: number;
  todaysDispenses: number;
  insights: string[];
}

export interface StockMovement {
  _id: string;
  medicineId: string;
  medicineName: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  referenceId: string;
  referenceType: string;
  prevStock: number;
  newStock: number;
  remarks: string;
  createdBy: string;
  createdByName: string;
  facilityId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PharmacySaleItem {
  cartItemId: string;
  medicineId: string;
  medicineName: string;
  batchId: string;
  quantity: number;
  saleUnit: string;
  price: number;
  allocatedBatches: Array<{
    batchId: string;
    baseQuantity: number;
    isLoose: boolean;
    unitPrice: number;
  }>;
  salePrice: number;
  gstPercent: number;
  total: number;
  gstAmount: number;
  isLoose: boolean;
  returnableQty?: number;
  returnedQty?: number;
}

export interface PharmacySale {
  _id: string;
  invoiceNumber: string;
  cartId: string;
  customerId: string | null;
  patientName?: string;
  patientPhone?: string;
  doctorName: string;
  prescriptionUrl: string | null;
  items: PharmacySaleItem[];
  subtotal: number;
  gst: number;
  discount: number;
  grandTotal: number;
  facilityId: string;
  status: 'COMPLETED' | 'PARTIALLY_RETURNED' | 'FULLY_RETURNED';
  soldBy: string;
  soldByName: string;
  invoiceDate: string;
  createdAt: string;
}

export interface PharmacyReturnItem {
  medicineId: string;
  medicineName?: string;
  quantity: number;
  unit: string;
  returnBatches: Array<{
    batchId: string;
    returnQuantity: number;
  }>;
  refundAmount: number;
}

export interface PharmacyReturn {
  _id: string;
  invoiceId: string;
  invoiceNumber: string;
  items: PharmacyReturnItem[];
  refundAmount: number;
  returnedBy: string;
  returnedByName: string;
  facilityId: string;
  createdAt: string;
}

export interface CreateMedicineMasterDto {
  medicineName: string;
  genericName: string;
  medicineCode?: string;
  status?: string;
  composition?: string;
  brandName?: string;
  category?: string;
  strength?: string;
  unit?: string;
  form?: string;
  route?: string;
  schedule?: string;
  manufacturer?: string;
  hsnCode?: string;
  taxPercentage?: number;
  purchaseUnit?: string;
  purchaseUnitSize?: number;
  saleUnit?: string;
  looseUnit?: string;
  packFormula?: string;
  packagingSize?: string;
  storageConditions?: string;
  rackLocation?: string;
  leadTimeDays?: number;
  safetyThreshold?: number;
  price?: number;
  conversionFactor?: number;
  allowLooseSale?: boolean;
  reorderLevel?: number;
  description?: string;
}

export interface UpdateMedicineMasterDto extends Partial<CreateMedicineMasterDto> { }

export interface QueryMedicineMasterDto {
  page?: number;
  limit?: number;
  query?: string;
}

export interface MedicineMasterData extends CreateMedicineMasterDto {
  _id: string;
  normalizedComposition?: string;
  currentStock?: number;
  facilityId?: string;
  createdAt?: string;
  updatedAt?: string;
}
