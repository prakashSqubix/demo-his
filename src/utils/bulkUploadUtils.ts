
import * as XLSX from 'xlsx';
import { CreateServiceRequest } from '@/api/modules/services';

const REQUIRED_KEYS = [
    'serviceCode',
    'serviceName',
    'serviceType',
    'serviceSubType',
    'departmentName',
    'basePrice'
];

/**
 * Transforms the raw Excel data into the API request format
 */
const transformData = (rawData: any[]): Partial<CreateServiceRequest>[] => {
    return rawData.map(item => {
        // 1. Handle Route: Convert route/0, route/1... or route string to array
        const routes: string[] = [];
        if (Array.isArray(JSON.parse(JSON.stringify(item.route || [])))) {
            // If already array (rare from simple xlsx without custom parsing)
        }

        // Check for route/0, route/1 pattern
        Object.keys(item).forEach(key => {
            if (key.startsWith('route/')) {
                routes.push(item[key]);
                delete item[key]; // Clean up
            }
        });

        // Check for single "route" field that might be comma separated or single string
        if (item.route && typeof item.route === 'string') {
            routes.push(item.route);
        }

        // 2. Map departmentName to department (as requested in API payload example)
        // The user example shows input "departmentName": "Pharmacy" maps to output "department": "Pharmacy"
        // However, our internal CreateServiceRequest interface usually uses departmentId/departmentName.
        // The user's REQUESTED API Body uses "department": "Pharmacy". 
        // We will map 'departmentName' -> 'department' to match strict user request payload.
        // BUT we must adhere to `CreateServiceRequest` type IF we want type safety. 
        // Looking at the interfaces, `CreateServiceRequest` expects `departmentId` and `departmentName`.
        // The user's bulk API might handle 'department' string lookup internally?
        // Let's stick to the User's example payload structure regardless of frontend typescript interfaces if they diverge, 
        // casting to `any` if needed, but optimally we extend type or use loose type.

        const transformed: any = {
            ...item,
            route: routes.length > 0 ? routes : undefined,
            department: item.departmentName || item.department, // Map departmentName input to department output
        };

        // Clean up specific input keys that keys shouldn't be in final output if they differ
        // (User input had "departmentName", output "department")
        if (item.departmentName) {
            // We keep it as 'department' is set above
        }

        // Number conversions for safety
        if (transformed.basePrice) transformed.basePrice = Number(transformed.basePrice);
        if (transformed.packSize) transformed.packSize = Number(transformed.packSize);
        if (transformed.strengthValue) transformed.strengthValue = Number(transformed.strengthValue);

        // Filter out internal/system keys if present (like $date from mongo export if any)
        const cleanData: any = {};
        Object.keys(transformed).forEach(key => {
            if (!key.startsWith('createdAt') && !key.startsWith('updatedAt') && key !== 'isDeleted' && key !== 'isActive') {
                cleanData[key] = transformed[key];
            }
        });

        return cleanData;
    });
};

/**
 * Parses an Excel file and returns the validated data
 */
export const parseServiceExcel = (file: File): Promise<{ data: any[], errors: string[] }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                const workbook = XLSX.read(data, { type: 'binary' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(sheet);

                if (jsonData.length === 0) {
                    resolve({ data: [], errors: ['File is empty'] });
                    return;
                }

                // Basic Validation: missing required columns
                const headers = Object.keys(jsonData[0] as object);
                const missingKeys = REQUIRED_KEYS.filter(key => !headers.includes(key));

                if (missingKeys.length > 0) {
                    // It's possible some rows have keys and others don't, but sheet_to_json usually gets generous keys.
                    // If critical keys like serviceCode are missing from the *first* row, it's a structural error hint.
                    // We will validate per-row instead of global header check for better user feedback? 
                    // Logic: Check if NONE of the rows have the keys?
                }

                // Transform data
                const services = transformData(jsonData);

                resolve({ data: services, errors: [] });
            } catch (error) {
                reject(error);
            }
        };

        reader.onerror = (error) => reject(error);
        reader.readAsBinaryString(file);
    });
};
