
import { forwardRef, useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { BillingItem, PaymentRecord } from '@/api/modules/billing';
import { convertAmountToWords } from '../../utils/numberToWords';

export interface InvoiceData {
    billNumber: string;
    billDate: string;
    visitId: string;
    encounterId?: string;
    visitType: string;
    doctorName: string;
    department: string;
    items: BillingItem[];
    subtotal: number;
    totalDiscount: number;
    totalGST: number;
    totalAmount: number;
    paidAmount: number;
    balanceAmount: number;
    paymentStatus: string;
    preparedBy: string;
    payments?: PaymentRecord[];
}

export interface PatientData {
    uhid: string;
    name: string;
    gender: string;
    age: number;
    phone: string;
    address: string;
}

export interface FacilityData {
    name: string;
    address: string;
    phone: string;
    email: string;
    logoUrl?: string;
    tenantLogoUrl?: string;
    gstin?: string;
    tenantName?: string;
}

interface InvoiceTemplateProps {
    invoice: InvoiceData;
    patient: PatientData;
    facility: FacilityData;
}

export const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceTemplateProps>(
    ({ invoice, patient, facility }, ref) => {

        const [facilityLogo, setFacilityLogo] = useState<string>('');
        const [tenantLogo, setTenantLogo] = useState<string>('');

        // Load images
        useEffect(() => {
            const loadLogo = async (url: string | undefined, setLogo: (val: string) => void) => {
                if (!url) return;

                if (url.startsWith('data:')) {
                    setLogo(url);
                    return;
                }

                // Try cache first
                const cached = sessionStorage.getItem(`file_cache_${url}`);
                if (cached) {
                    setLogo(cached);
                    return;
                }

                // Fetch if not in cache
                try {
                    const { getFile } = await import('@/lib/getFile');
                    const file = await getFile({ key: url });
                    if (file.dataUrl) {
                        setLogo(file.dataUrl);
                    }
                } catch (error) {
                    console.error('Failed to load logo:', url, error);
                    // Fallback to url if fetch fails (might be a public url)
                    setLogo(url);
                }
            };

            loadLogo(facility.logoUrl, setFacilityLogo);
            loadLogo(facility.tenantLogoUrl, setTenantLogo);
        }, [facility.logoUrl, facility.tenantLogoUrl]);

        // Helper to format currency
        const formatCurrency = (amount: number) => {
            return new Intl.NumberFormat('en-IN', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }).format(amount);
        };

        // Helper to number to words
        const amountInWords = (amount: number) => {
            return convertAmountToWords(amount);
        };

        const formatDate = (dateString: string) => {
            if (!dateString) return '';
            try {
                // Manual formatting to avoid dependency issues if date-fns is not available in this scope,
                // but utilizing the same logic pattern as the PDF to be safe.
                // Or better, since we can't easily add imports with replace_file_content if we don't replace the header,
                // we will stick to the manual implementation that matches the PDF output 'dd-MM-yyyy HH:mm'.
                // If date-fns is available, we could use it, but safe bet here is pure JS to match the pattern.
                const date = new Date(dateString);
                const day = date.getDate().toString().padStart(2, '0');
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                const year = date.getFullYear();
                const hours = date.getHours().toString().padStart(2, '0');
                const minutes = date.getMinutes().toString().padStart(2, '0');
                return `${day}-${month}-${year} ${hours}:${minutes}`;
            } catch (e) {
                return dateString;
            }
        };

        return (
            <div
                ref={ref}
                className="bg-white text-black p-8 font-sans text-sm w-[210mm] min-h-[297mm] mx-auto relative"
            >
                {/* Header */}
                <div className="flex justify-between items-start border-b-2 border-black pb-4 mb-4">
                    {/* Logo Left - Facility Logo */}
                    <div className="w-24 h-24 flex items-center justify-center border border-dashed border-gray-300">
                        {facilityLogo ? (
                            <img src={facilityLogo} alt="Facility Logo" className="max-w-full max-h-full object-contain" />
                        ) : (
                            <span className="text-xs text-gray-400">Facility Logo</span>
                        )}
                    </div>

                    {/* Center Info */}
                    <div className="text-center flex-1 px-4">
                        {facility.tenantName && <h3 className="text-xl font-bold uppercase mb-1">{facility.tenantName}</h3>}
                        <h1 className="text-2xl font-bold uppercase">{facility.name}</h1>
                        <p className="whitespace-pre-line text-sm">{facility.address}</p>
                        <p className="font-bold mt-1">Phone: {facility.phone}</p>
                        <p className="mt-1 text-sm">Email: {facility.email}</p>
                        {facility.gstin && <p className="mt-1 font-bold text-sm">GSTIN: {facility.gstin}</p>}
                        <p className="mt-1 text-xs text-gray-600">Powered by Squbix Digital</p>
                        <h2 className="text-xl font-bold mt-4 uppercase underline decoration-2 underline-offset-4">OUT PATIENT BILL CUM RECEIPT</h2>
                    </div>

                    {/* Logo Right - Tenant Logo */}
                    <div className="w-24 h-24 flex items-center justify-center border border-dashed border-gray-300">
                        {tenantLogo ? (
                            <img src={tenantLogo} alt="Tenant Logo" className="max-w-full max-h-full object-contain" />
                        ) : (
                            <span className="text-xs text-gray-400">Tenant Logo</span>
                        )}
                    </div>
                </div>

                {/* Patient & Bill Details */}
                <div className="grid grid-cols-2 gap-x-8 gap-y-1 mb-4">
                    <div className="space-y-1">
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">UHID</span>
                            <span>: {patient.uhid}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Patient Name</span>
                            <span>: {patient.name}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Gender/Age</span>
                            <span>: {patient.gender} / {patient.age} Yrs</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Contact No</span>
                            <span>: {patient.phone}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Address</span>
                            <span className="truncate">: {patient.address}</span>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Bill No</span>
                            <span>: {invoice.billNumber}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Bill Date</span>
                            <span>: {formatDate(invoice.billDate)}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Encounter No</span>
                            <span>: {invoice.encounterId || invoice.visitId || 'N/A'}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Presc. Doctor</span>
                            <span>: {invoice.doctorName || 'N/A'}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Department</span>
                            <span>: {invoice.department || 'N/A'}</span>
                        </div>
                        <div className="grid grid-cols-[100px_1fr]">
                            <span className="font-bold">Payer</span>
                            <span>: CASH PAYING</span>
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <div className="border-t-2 border-b-2 border-black mb-4">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b border-black">
                                <th className="text-left py-1 w-10">SL.</th>
                                <th className="text-left py-1 w-24">Code</th>
                                <th className="text-left py-1">Particulars</th>
                                <th className="text-right py-1 w-20">Rate</th>
                                <th className="text-right py-1 w-16">Unit</th>
                                <th className="text-right py-1 w-24">Total</th>
                                <th className="text-right py-1 w-24">Net Amt</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoice.items.filter(item => (item as any).status !== 'REMOVED').map((item, idx) => (
                                <tr key={idx} className="border-b border-gray-200 last:border-0">
                                    <td className="py-1">{idx + 1}</td>
                                    <td className="py-1">{item.itemCode}</td>
                                    <td className="py-1 uppercase">{item.itemName}</td>
                                    <td className="py-1 text-right">{formatCurrency(item.unitPrice || 0)}</td>
                                    <td className="py-1 text-right">{item.quantity}</td>
                                    <td className="py-1 text-right">{formatCurrency((item.unitPrice || 0) * item.quantity)}</td>
                                    <td className="py-1 text-right">{formatCurrency(item.totalAmount || 0)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Totals */}
                <div className="flex flex-col items-end space-y-1 font-bold text-sm mb-8">
                    <div className="w-64 flex justify-between border-b border-dashed border-gray-400 pb-1">
                        <span>Gross Amount</span>
                        <span>{formatCurrency(invoice.subtotal)}</span>
                    </div>
                    {invoice.totalDiscount > 0 && (
                        <div className="w-64 flex justify-between border-b border-dashed border-gray-400 pb-1">
                            <span>Discount</span>
                            <span>-{formatCurrency(invoice.totalDiscount)}</span>
                        </div>
                    )}
                    <div className="w-64 flex justify-between border-b border-dashed border-gray-400 pb-1">
                        <span>GST Amount</span>
                        <span>{formatCurrency(invoice.totalGST)}</span>
                    </div>
                    <div className="w-64 flex justify-between border-b border-black pb-1">
                        <span>Net Amount</span>
                        <span>{formatCurrency(invoice.totalAmount)}</span>
                    </div>
                    <div className="w-64 flex justify-between border-b border-black pb-1 text-lg">
                        <span>Amt Received</span>
                        <span>{formatCurrency(invoice.paidAmount)}</span>
                    </div>
                    {invoice.balanceAmount > 0 && (
                        <div className="w-64 flex justify-between border-b border-black pb-1 text-lg text-red-600">
                            <span>Balance Due</span>
                            <span>{formatCurrency(invoice.balanceAmount)}</span>
                        </div>
                    )}
                </div>

                {/* Footer Info */}
                <div className="mb-8">
                    <p className="mb-2"><strong>Amount Received in words:</strong> Rupees {amountInWords(invoice.paidAmount)}</p>
                    {invoice.payments && invoice.payments.length > 0 ? (
                        <div className="text-xs space-y-1">
                            <p className="font-bold mb-1">Payment Details:</p>
                            {invoice.payments.map((p, i) => (
                                <p key={i}>
                                    {formatDate(p.paymentDate)} - {p.paymentMode} - {formatCurrency(p.amount)}
                                </p>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs">By mode: {invoice.paymentStatus === 'PAID' ? 'CASH/ONLINE' : 'UNPAID'}</p>
                    )}
                </div>

                {/* Signatures */}
                <div className="flex justify-between items-end mt-16 mb-8">
                    <div className="text-center">
                        <p className="border-t border-black pt-1 w-48">Patient / Employee Signature</p>
                    </div>
                    <div className="text-right pb-4">
                        <p className="font-bold uppercase text-base">{invoice.preparedBy}</p>
                        <p className="font-bold text-xs mt-1">(Digitally Signed)</p>
                    </div>
                </div>

                {/* Prepared By & Date */}
                <div className="flex justify-between text-xs mt-auto pt-4 border-t border-gray-300">
                    <p>Printed By: {invoice.preparedBy || 'System'}</p>
                    <p>Prepared By: {invoice.preparedBy || 'System'}</p>
                    <p>Printed Date: {new Date().toLocaleString()}</p>
                </div>

                {/* Disclaimer */}
                <div className="mt-4 text-[10px] text-center text-gray-500">
                    ** This Card is Valid up to 10/01/2026 or 2 Visit ( First Consultation+1 Follow up Visit ) - Whichever is earlier. Not applicable for Psychiatry a Excluding Exempted Healthcare Services all other Services of Goods and Services are inclusive of CGST and SGST
                </div>

            </div>
        );
    }
);

InvoiceTemplate.displayName = 'InvoiceTemplate';
