import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf, Image, Font } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { InvoiceData, PatientData, FacilityData } from './InvoiceTemplate';
import { convertAmountToWords } from '../../utils/numberToWords';

// Register fonts if needed, but standard Helvetica is usually fine for basic things.
// styles
const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontFamily: 'Helvetica',
        fontSize: 10,
        lineHeight: 1.5,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderBottomWidth: 2,
        borderBottomColor: '#000',
        paddingBottom: 15,
        marginBottom: 15,
    },
    logoBox: {
        width: 80,
        height: 80,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: '#d1d5db',
    },
    logo: {
        width: '100%',
        height: '100%',
        objectFit: 'contain',
    },
    logoPlaceholder: {
        fontSize: 8,
        color: '#9ca3af',
    },
    centerInfo: {
        flex: 1,
        paddingHorizontal: 15,
        alignItems: 'center',
        textAlign: 'center',
    },
    facilityName: {
        fontSize: 18,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    facilityAddress: {
        fontSize: 10,
        marginBottom: 2,
    },
    facilityContact: {
        fontSize: 10,
        marginBottom: 2,
        fontWeight: 'bold',
    },
    facilityEmail: {
        fontSize: 10,
        marginBottom: 2,
    },
    gstin: {
        fontSize: 10,
        fontWeight: 'bold',
        marginTop: 2,
    },
    billTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        textTransform: 'uppercase',
        marginTop: 10,
        textDecoration: 'underline',
    },
    detailsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
        gap: 20,
    },
    detailsColumn: {
        flex: 1,
    },
    detailRow: {
        flexDirection: 'row',
        marginBottom: 2,
    },
    detailLabel: {
        width: 80,
        fontSize: 10,
        fontWeight: 'bold',
    },
    detailValue: {
        flex: 1,
        fontSize: 10,
    },
    table: {
        width: '100%',
        borderTopWidth: 2,
        borderBottomWidth: 2,
        borderBottomColor: '#000',
        borderTopColor: '#000',
        marginBottom: 15,
    },
    tableHeader: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingVertical: 5,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
        paddingVertical: 4,
    },
    th: {
        fontSize: 9,
        fontWeight: 'bold',
    },
    td: {
        fontSize: 9,
    },
    colSl: { width: '8%', textAlign: 'left' },
    colCode: { width: '15%', textAlign: 'left' },
    colParticulars: { flex: 1, textAlign: 'left' },
    colRate: { width: '12%', textAlign: 'right' },
    colUnit: { width: '8%', textAlign: 'right' },
    colTotal: { width: '15%', textAlign: 'right' },
    colNet: { width: '15%', textAlign: 'right' },

    totalsContainer: {
        alignItems: 'flex-end',
        marginBottom: 20,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 250,
        borderBottomWidth: 1,
        borderBottomStyle: 'dashed',
        borderBottomColor: '#9ca3af',
        paddingVertical: 2,
    },
    totalRowFinal: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 250,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingVertical: 2,
    },
    totalLabel: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    totalValue: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    amountReceivedRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 250,
        borderBottomWidth: 1,
        borderBottomColor: '#000',
        paddingVertical: 2,
        marginTop: 2,
    },
    amountReceivedText: {
        fontSize: 12,
        fontWeight: 'bold',
    },

    footerInfo: {
        marginBottom: 30,
    },
    footerText: {
        fontSize: 10,
        marginBottom: 2,
    },
    bold: {
        fontWeight: 'bold',
    },

    signatures: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginTop: 40,
        marginBottom: 20,
    },
    signatureBlock: {
        alignItems: 'center',
        width: 150,
    },
    signatureLine: {
        borderTopWidth: 1,
        borderTopColor: '#000',
        width: '100%',
        marginTop: 5,
    },
    signatureText: {
        fontSize: 10,
        textAlign: 'center',
    },

    bottomFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        borderTopColor: '#d1d5db',
        paddingTop: 10,
        marginTop: 'auto',
    },
    bottomText: {
        fontSize: 8,
        color: '#000',
    },
    disclaimer: {
        fontSize: 7,
        textAlign: 'center',
        color: '#6b7280',
        marginTop: 10,
    }
});

interface InvoicePDFProps {
    invoice: InvoiceData;
    patient: PatientData;
    facility: FacilityData & { tenantName?: string };
    facilityLogo?: string; // Resolved base64 or url
    tenantLogo?: string; // Resolved base64 or url
}

export const InvoicePDFDocument: React.FC<InvoicePDFProps> = ({
    invoice,
    patient,
    facility,
    facilityLogo,
    tenantLogo,
}) => {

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
            return format(new Date(dateString), 'dd-MM-yyyy HH:mm');
        } catch (e) {
            return dateString;
        }
    };

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    {/* Facility Logo */}
                    <View style={styles.logoBox}>
                        {facilityLogo ? (
                            <Image src={facilityLogo} style={styles.logo} />
                        ) : (
                            <Text style={styles.logoPlaceholder}>Facility Logo</Text>
                        )}
                    </View>

                    {/* Center Info */}
                    {/* Center Info */}
                    <View style={styles.centerInfo}>
                        {facility.tenantName && <Text style={[styles.facilityName, { fontSize: 14, marginBottom: 2 }]}>{facility.tenantName}</Text>}
                        <Text style={styles.facilityName}>{facility.name}</Text>
                        <Text style={styles.facilityAddress}>{facility.address}</Text>
                        <Text style={styles.facilityContact}>Phone: {facility.phone}</Text>
                        <Text style={styles.facilityEmail}>Email: {facility.email}</Text>
                        {facility.gstin && <Text style={styles.gstin}>GSTIN: {facility.gstin}</Text>}
                        <Text style={{ fontSize: 9, marginTop: 4, color: '#4b5563' }}>
                            Powered by Squbix Digital
                        </Text>
                        <Text style={styles.billTitle}>OUT PATIENT BILL CUM RECEIPT</Text>
                    </View>

                    {/* Tenant Logo */}
                    <View style={styles.logoBox}>
                        {tenantLogo ? (
                            <Image src={tenantLogo} style={styles.logo} />
                        ) : (
                            <Text style={styles.logoPlaceholder}>Tenant Logo</Text>
                        )}
                    </View>
                </View>

                {/* Patient & Bill Details */}
                <View style={styles.detailsContainer}>
                    <View style={styles.detailsColumn}>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>UHID</Text>
                            <Text style={styles.detailValue}>: {patient.uhid}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Patient Name</Text>
                            <Text style={styles.detailValue}>: {patient.name}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Gender/Age</Text>
                            <Text style={styles.detailValue}>: {patient.gender} / {patient.age} Yrs</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Contact No</Text>
                            <Text style={styles.detailValue}>: {patient.phone}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Address</Text>
                            <Text style={styles.detailValue}>: {patient.address}</Text>
                        </View>
                    </View>

                    <View style={styles.detailsColumn}>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Bill No</Text>
                            <Text style={styles.detailValue}>: {invoice.billNumber}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Bill Date</Text>
                            <Text style={styles.detailValue}>: {formatDate(invoice.billDate)}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Encounter No</Text>
                            <Text style={styles.detailValue}>: {invoice.encounterId || invoice.visitId}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Presc. Doctor</Text>
                            <Text style={styles.detailValue}>: {invoice.doctorName}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Department</Text>
                            <Text style={styles.detailValue}>: {invoice.department}</Text>
                        </View>
                        <View style={styles.detailRow}>
                            <Text style={styles.detailLabel}>Payer</Text>
                            <Text style={styles.detailValue}>: CASH PAYING</Text>
                        </View>
                    </View>
                </View>

                {/* Items Table */}
                <View style={styles.table}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.th, styles.colSl]}>SL.</Text>
                        <Text style={[styles.th, styles.colCode]}>Code</Text>
                        <Text style={[styles.th, styles.colParticulars]}>Particulars</Text>
                        <Text style={[styles.th, styles.colRate]}>Rate</Text>
                        <Text style={[styles.th, styles.colUnit]}>Unit</Text>
                        <Text style={[styles.th, styles.colTotal]}>Total</Text>
                        <Text style={[styles.th, styles.colNet]}>Net Amt</Text>
                    </View>
                    {invoice.items.map((item, idx) => (
                        <View key={idx} style={styles.tableRow}>
                            <Text style={[styles.td, styles.colSl]}>{idx + 1}</Text>
                            <Text style={[styles.td, styles.colCode]}>{item.itemCode}</Text>
                            <Text style={[styles.td, styles.colParticulars]}>{item.itemName}</Text>
                            <Text style={[styles.td, styles.colRate]}>{formatCurrency(item.unitPrice || 0)}</Text>
                            <Text style={[styles.td, styles.colUnit]}>{item.quantity}</Text>
                            <Text style={[styles.td, styles.colTotal]}>{formatCurrency((item.unitPrice || 0) * item.quantity)}</Text>
                            <Text style={[styles.td, styles.colNet]}>{formatCurrency(item.totalAmount || 0)}</Text>
                        </View>
                    ))}
                </View>

                {/* Totals */}
                <View style={styles.totalsContainer}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Gross Amount</Text>
                        <Text style={styles.totalValue}>{formatCurrency(invoice.subtotal)}</Text>
                    </View>
                    {invoice.totalDiscount > 0 && (
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Discount</Text>
                            <Text style={styles.totalValue}>-{formatCurrency(invoice.totalDiscount)}</Text>
                        </View>
                    )}
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>GST Amount</Text>
                        <Text style={styles.totalValue}>{formatCurrency(invoice.totalGST)}</Text>
                    </View>
                    <View style={styles.totalRowFinal}>
                        <Text style={styles.totalLabel}>Net Amount</Text>
                        <Text style={styles.totalValue}>{formatCurrency(invoice.totalAmount)}</Text>
                    </View>
                    <View style={styles.amountReceivedRow}>
                        <Text style={[styles.totalLabel, { fontSize: 12 }]}>Amt Received</Text>
                        <Text style={styles.amountReceivedText}>{formatCurrency(invoice.paidAmount)}</Text>
                    </View>
                    {invoice.balanceAmount > 0 && (
                        <View style={[styles.amountReceivedRow, { borderBottomColor: '#ef4444' }]}>
                            <Text style={[styles.totalLabel, { fontSize: 12, color: '#ef4444' }]}>Balance Due</Text>
                            <Text style={[styles.amountReceivedText, { color: '#ef4444' }]}>{formatCurrency(invoice.balanceAmount)}</Text>
                        </View>
                    )}
                </View>

                {/* Footer Info */}
                <View style={styles.footerInfo}>
                    <Text style={styles.footerText}>
                        <Text style={styles.bold}>Amount Received in words: </Text>
                        Rupees {amountInWords(invoice.paidAmount)}
                    </Text>
                    {invoice.payments && invoice.payments.length > 0 ? (
                        <View style={{ marginTop: 2 }}>
                            <Text style={[styles.footerText, { fontSize: 8, fontWeight: 'bold' }]}>Payment Details:</Text>
                            {invoice.payments.map((p, i) => (
                                <Text key={i} style={[styles.footerText, { fontSize: 8 }]}>
                                    {formatDate(p.paymentDate)} - {p.paymentMode} - {formatCurrency(p.amount)}
                                </Text>
                            ))}
                        </View>
                    ) : (
                        <Text style={[styles.footerText, { fontSize: 8 }]}>By mode: {invoice.paymentStatus === 'PAID' ? 'CASH/ONLINE' : 'UNPAID'}</Text>
                    )}
                </View>

                {/* Signatures */}
                <View style={styles.signatures}>
                    <View style={styles.signatureBlock}>
                        <View style={styles.signatureLine} />
                        <Text style={styles.signatureText}>Patient / Employee Signature</Text>
                    </View>
                    <View style={[styles.signatureBlock, { alignItems: 'flex-end', width: 250 }]}>
                        <Text style={[styles.signatureText, styles.bold, { textTransform: 'uppercase', fontSize: 12, marginBottom: 2 }]}>{invoice.preparedBy}</Text>
                        <Text style={[styles.signatureText, styles.bold, { fontSize: 8 }]}>(Digitally Signed)</Text>
                    </View>
                </View>

                {/* Bottom Footer */}
                <View style={styles.bottomFooter}>
                    <Text style={styles.bottomText}>Printed By: {invoice.preparedBy || 'System'}</Text>
                    <Text style={styles.bottomText}>Prepared By: {invoice.preparedBy || 'System'}</Text>
                    <Text style={styles.bottomText}>Printed Date: {new Date().toLocaleString()}</Text>
                </View>

                <Text style={styles.disclaimer}>
                    ** This Card is Valid up to 10/01/2026 or 2 Visit ( First Consultation+1 Follow up Visit ) - Whichever is earlier. Not applicable for Psychiatry a Excluding Exempted Healthcare Services all other Services of Goods and Services are inclusive of CGST and SGST
                </Text>
            </Page>
        </Document>
    );
};

export const downloadInvoicePDF = async (props: InvoicePDFProps, filename: string) => {
    const blob = await pdf(<InvoicePDFDocument {...props} />).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};
