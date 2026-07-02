import React from 'react';
import { Document, Page, Text, View, StyleSheet, pdf, Image } from '@react-pdf/renderer';
import { format } from 'date-fns';
import type { EMRData } from '@/types/emr';

// Create styles for PDF
const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontFamily: 'Helvetica',
        fontSize: 10,
    },
    header: {
        marginBottom: 20,
        borderBottom: '2px solid #3b82f6',
        paddingBottom: 15,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
    },
    logoAndNameContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    logo: {
        width: 50,
        height: 50,
        objectFit: 'contain',
    },
    facilityName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#3b82f6',
        marginBottom: 5,
    },
    facilityInfo: {
        fontSize: 9,
        color: '#666',
        marginBottom: 2,
    },
    appointmentBox: {
        backgroundColor: '#eff6ff',
        padding: 10,
        borderRadius: 4,
    },
    appointmentLabel: {
        fontSize: 8,
        color: '#3b82f6',
        textTransform: 'uppercase',
        marginBottom: 3,
    },
    appointmentDate: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#3b82f6',
    },
    patientInfo: {
        backgroundColor: '#f8fafc',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
        border: '1px solid #e2e8f0',
    },
    patientGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    patientField: {
        width: '50%',
        marginBottom: 8,
    },
    fieldLabel: {
        fontSize: 8,
        color: '#94a3b8',
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    fieldValue: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    section: {
        marginBottom: 15,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#64748b',
        textTransform: 'uppercase',
        marginBottom: 8,
        borderBottom: '1px solid #e2e8f0',
        paddingBottom: 4,
    },
    vitalsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    vitalBox: {
        backgroundColor: '#f8fafc',
        padding: 8,
        borderRadius: 4,
        border: '1px solid #e2e8f0',
        width: '30%',
    },
    vitalName: {
        fontSize: 8,
        color: '#64748b',
        marginBottom: 2,
    },
    vitalValue: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    diagnosisBorder: {
        borderLeft: '4px solid #3b82f6',
        paddingLeft: 10,
    },
    diagnosisItem: {
        flexDirection: 'row',
        marginBottom: 4,
        alignItems: 'center',
    },
    diagnosisName: {
        fontSize: 10,
        fontWeight: 'bold',
        marginRight: 8,
    },
    icdCode: {
        fontSize: 8,
        backgroundColor: '#f1f5f9',
        padding: '2 6',
        borderRadius: 2,
        color: '#64748b',
    },
    complaintTag: {
        backgroundColor: '#f8fafc',
        padding: '4 10',
        borderRadius: 12,
        marginRight: 6,
        marginBottom: 6,
    },
    rxHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    rxSymbol: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3b82f6',
        marginRight: 10,
        fontFamily: 'Times-Roman',
    },
    medicationTable: {
        border: '1px solid #e2e8f0',
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        padding: 8,
    },
    tableHeaderCell: {
        fontSize: 9,
        fontWeight: 'bold',
        color: '#64748b',
    },
    tableRow: {
        flexDirection: 'row',
        borderBottom: '1px solid #f1f5f9',
        padding: 10,
    },
    tableCell: {
        fontSize: 9,
        color: '#1e293b',
    },
    footer: {
        marginTop: 'auto',
        paddingTop: 20,
        borderTop: '1px solid #e2e8f0',
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    footerText: {
        fontSize: 8,
        color: '#94a3b8',
    },
    signature: {
        alignItems: 'center',
    },
    signatureName: {
        fontSize: 10,
        fontWeight: 'bold',
        marginTop: 30,
        borderTop: '1px solid #64748b',
        paddingTop: 5,
    },
    druviContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0fdf4', // green-50
        border: '1px solid #bbf7d0', // green-200
        borderRadius: 4,
        padding: '3 8',
        marginLeft: 'auto',
    },
    druviText: {
        fontSize: 8,
        color: '#166534', // green-800
        fontWeight: 'bold',
        textTransform: 'uppercase',
    },
});

interface PrescriptionPDFDocumentProps {
    patient: {
        name: string;
        id: string;
        gender: string;
        age?: number | string;
        phone?: string;
        address?: string;
    };
    visit: {
        date: string;
        doctorName: string;
        department?: string;
        encounterId?: string;
    };
    facility?: {
        name: string;
        address?: string;
        email?: string;
        phone?: string;
        image?: string; // Base64 data URL from sessionStorage
    };
    tenant?: {
        name: string;
        image?: string; // Base64 data URL from sessionStorage
    };
    emrData: EMRData;
}

// React-PDF Document Component
export const PrescriptionPDFDocument: React.FC<PrescriptionPDFDocumentProps> = ({
    patient,
    visit,
    facility,
    tenant,
    emrData,
}) => (
    <Document>
        <Page size="A4" style={styles.page}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerRow}>
                    <View style={styles.logoAndNameContainer}>
                        {(facility?.image || tenant?.image) && (
                            <Image
                                src={facility?.image || tenant?.image || ''}
                                style={styles.logo}
                            />
                        )}
                        <View>
                            <Text style={styles.facilityName}>
                                {facility?.name || tenant?.name || 'Medical Center'}
                            </Text>
                            {facility?.address && <Text style={styles.facilityInfo}>{facility.address}</Text>}
                            {(facility?.email || facility?.phone) && (
                                <Text style={styles.facilityInfo}>
                                    {[facility?.email, facility?.phone].filter(Boolean).join(' | ')}
                                </Text>
                            )}
                        </View>
                    </View>
                    <View style={styles.appointmentBox}>
                        <Text style={styles.appointmentLabel}>Appointment Details</Text>
                        <Text style={styles.appointmentDate}>{format(new Date(visit.date), 'dd MMM yyyy')}</Text>
                        {visit.encounterId && (
                            <Text style={styles.facilityInfo}>ID: {visit.encounterId}</Text>
                        )}
                    </View>
                </View>
            </View>

            {/* Patient Info */}
            <View style={styles.patientInfo}>
                <View style={styles.patientGrid}>
                    <View style={styles.patientField}>
                        <Text style={styles.fieldLabel}>Patient Name</Text>
                        <Text style={styles.fieldValue}>{patient.name}</Text>
                    </View>
                    <View style={styles.patientField}>
                        <Text style={styles.fieldLabel}>UHID / Patient ID</Text>
                        <Text style={styles.fieldValue}>{patient.id}</Text>
                    </View>
                    <View style={styles.patientField}>
                        <Text style={styles.fieldLabel}>Gender</Text>
                        <Text style={styles.fieldValue}>{patient.gender}</Text>
                    </View>
                    <View style={styles.patientField}>
                        <Text style={styles.fieldLabel}>Age</Text>
                        <Text style={styles.fieldValue}>{patient.age ? `${patient.age} Yrs` : '-'}</Text>
                    </View>
                    <View style={{ width: '100%', marginBottom: 8 }}>
                        <Text style={styles.fieldLabel}>Consulting Doctor</Text>
                        <Text style={styles.fieldValue}>{visit.doctorName}</Text>
                        {visit.department && <Text style={styles.facilityInfo}>{visit.department}</Text>}
                    </View>
                </View>
            </View>

            {/* Vitals */}
            {emrData.vitals && emrData.vitals.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Vitals</Text>
                    <View style={styles.vitalsGrid}>
                        {emrData.vitals.map((vital: any, i: number) => (
                            <View key={i} style={styles.vitalBox}>
                                <Text style={styles.vitalName}>{vital.name}</Text>
                                <Text style={styles.vitalValue}>{vital.value} {vital.unit}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Diagnosis */}
            {emrData.diagnosis.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Diagnosis</Text>
                    <View style={styles.diagnosisBorder}>
                        {emrData.diagnosis.map((d, i) => (
                            <View key={i} style={styles.diagnosisItem}>
                                <Text style={styles.diagnosisName}>{d.diagnosisName}</Text>
                                {d.icdCode && <Text style={styles.icdCode}>{d.icdCode}</Text>}
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Chief Complaints */}
            {emrData.chiefComplaint.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Chief Complaints</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {emrData.chiefComplaint.map((cc, i) => (
                            <View key={i} style={styles.complaintTag}>
                                <Text style={{ fontSize: 9 }}>
                                    {cc.complaintName}
                                    {cc.duration && ` (${cc.duration} ${cc.durationType})`}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Medications */}
            {emrData.pharmacy.length > 0 && (
                <View style={styles.section} wrap={false}>
                    <View style={styles.rxHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <Text style={styles.rxSymbol}>℞</Text>
                            <Text style={styles.sectionTitle}>Medications</Text>
                        </View>
                        {emrData.druviStatus?.isCertified && (
                            <View style={styles.druviContainer}>
                                <Text style={styles.druviText}>✓ DruVI Certified</Text>
                            </View>
                        )}
                    </View>
                    <View style={styles.medicationTable}>
                        <View style={styles.tableHeader}>
                            <Text style={[styles.tableHeaderCell, { width: '35%' }]}>Medicine</Text>
                            <Text style={[styles.tableHeaderCell, { width: '20%' }]}>Dosage</Text>
                            <Text style={[styles.tableHeaderCell, { width: '20%' }]}>Frequency</Text>
                            <Text style={[styles.tableHeaderCell, { width: '25%' }]}>Duration</Text>
                        </View>
                        {emrData.pharmacy.map((med, i) => (
                            <View key={i} style={styles.tableRow} wrap={false}>
                                <View style={{ width: '35%' }}>
                                    <Text style={[styles.tableCell, { fontWeight: 'bold' }]}>{med.medicineName}</Text>
                                    {med.instructions && (
                                        <Text style={[styles.tableCell, { fontSize: 8, color: '#64748b', fontStyle: 'italic' }]}>
                                            {med.instructions}
                                        </Text>
                                    )}
                                </View>
                                <Text style={[styles.tableCell, { width: '20%' }]}>{med.dosageAmount} {med.dosageUnit}</Text>
                                <Text style={[styles.tableCell, { width: '20%' }]}>{med.frequency}</Text>
                                <Text style={[styles.tableCell, { width: '25%' }]}>{med.duration} {med.durationType}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Lab Tests */}
            {emrData.service.length > 0 && (
                <View style={styles.section} wrap={false}>
                    <Text style={styles.sectionTitle}>Lab Tests & Services</Text>
                    {emrData.service.map((s, i) => (
                        <View key={i} style={{ marginBottom: 6 }}>
                            <Text style={{ fontSize: 10, fontWeight: 'bold' }}>{s.testOrServiceName}</Text>
                            {s.instructions && (
                                <Text style={{ fontSize: 8, color: '#64748b', fontStyle: 'italic' }}>
                                    {s.instructions}
                                </Text>
                            )}
                        </View>
                    ))}
                </View>
            )}

            {/* Instructions */}
            {(emrData.instructions.length > 0 || emrData.summary) && (
                <View style={styles.section} wrap={false}>
                    <Text style={styles.sectionTitle}>Advice / Plan</Text>
                    <View style={{ backgroundColor: '#fef3c7', padding: 10, borderRadius: 4, border: '1px solid #fde047' }}>
                        {emrData.summary && <Text style={{ fontSize: 10, marginBottom: 6 }}>{emrData.summary}</Text>}
                        {emrData.instructions.map((inst, i) => (
                            <Text key={i} style={{ fontSize: 9, marginBottom: 3 }}>• {inst.generalInstructions}</Text>
                        ))}
                    </View>
                </View>
            )}

            {/* Footer */}
            <View style={styles.footer}>
                <View>
                    <Text style={styles.footerText}>Generated on {format(new Date(), 'dd MMM yyyy HH:mm')}</Text>
                    <Text style={styles.footerText}>This is a computer generated prescription</Text>
                </View>
                <View style={styles.signature}>
                    <Text style={styles.signatureName}>{visit.doctorName}</Text>
                    <Text style={styles.footerText}>Signature</Text>
                </View>
            </View>
        </Page>
    </Document>
);

// Function to generate and download PDF
export const downloadPrescriptionPDF = async (props: PrescriptionPDFDocumentProps, filename: string) => {
    const blob = await pdf(<PrescriptionPDFDocument {...props} />).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};
