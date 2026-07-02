import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/contexts/AuthContext';
import type { Patient } from '@/types/fhir/patient';
import { format, differenceInYears } from 'date-fns';
import { Page, Text, View, Document, StyleSheet, Image, PDFViewer } from '@react-pdf/renderer';

interface RegistrationPDFProps {
  patient: Patient;
  onClose: () => void;
}

// Create styles
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 30,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#1f2937', // gray-800
    paddingBottom: 10,
  },
  headerLeft: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    maxWidth: '40%',
  },
  headerRight: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    maxWidth: '40%',
  },
  logo: {
    height: 50,
    objectFit: 'contain',
    marginBottom: 5,
  },
  tenantName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#111827',
  },
  facilityName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#111827',
    textAlign: 'right',
  },
  titleSection: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#d1d5db', // gray-300
    borderStyle: 'dashed',
    paddingTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
  },
  subtitle: {
    fontSize: 10,
    color: '#4b5563', // gray-600
    marginTop: 5,
  },
  profileSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    paddingBottom: 20,
  },
  profileInfo: {
    flex: 1,
  },
  patientName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000', // primary not avail in pdf
    marginBottom: 5,
  },
  uhid: {
    fontSize: 12,
    color: '#4b5563',
    marginBottom: 10,
  },
  photoContainer: {
    marginLeft: 20,
  },
  photo: {
    width: 100,
    height: 100,
    objectFit: 'cover',
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
    backgroundColor: '#f3f4f6',
    padding: 5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  col2: {
    width: '50%',
    marginBottom: 8,
    paddingRight: 10,
  },
  col: {
    marginBottom: 8,
  },
  label: {
    fontSize: 9,
    color: '#6b7280', // gray-500
    marginBottom: 2,
  },
  value: {
    fontSize: 11,
    color: '#111827',
    fontWeight: 'medium', // Helvetica doesn't support 'medium' explicitly usually, but standard is fine
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingTop: 10,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 9,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export function RegistrationPDF({ patient, onClose }: RegistrationPDFProps) {
  const { user } = useAuth();
  const { t } = useTranslation();

  const selectedFacility = user?.facilities?.find(f => f.facilityId === user.selectedFacilityId);

  // Extract Patient Data
  const name = patient.name?.[0];
  const fullName = `${name?.given?.[0] || ''} ${name?.given?.[1] || ''} ${name?.family || ''}`.trim();
  const mrn = patient.identifier?.[0]?.value || '';

  // Photo processing
  let photoData: string | undefined = undefined;
  if (patient.photo?.[0]?.data) {
    const data = patient.photo[0].data;
    const contentType = patient.photo[0].contentType || 'image/jpeg';
    // If data already has prefix, use it, otherwise add it
    photoData = data.startsWith('data:') ? data : `data:${contentType};base64,${data}`;
  }

  const phone = patient.telecom?.find(t => t.system === 'phone')?.value || '';
  const email = patient.telecom?.find(t => t.system === 'email')?.value || '';
  const address = patient.address?.[0];
  const age = patient.birthDate ? differenceInYears(new Date(), new Date(patient.birthDate)) : '';

  const bloodGroup = patient.extension?.find(e => e.url.includes('blood-group'))?.valueString;
  const primaryDoctor = patient.extension?.find(e => e.url.includes('primary-doctor'))?.valueString;
  const referringDoctor = patient.extension?.find(e => e.url.includes('referring-doctor'))?.valueString;

  const payerInfo = patient.extension?.find(e => e.url.includes('payer-info'))?.valueString?.split('|') || [];
  const payerName = payerInfo[0];
  const payerType = payerInfo[1];

  const insuranceInfo = patient.extension?.find(e => e.url.includes('insurance-details'))?.valueString?.split('|') || [];
  const insuranceProvider = insuranceInfo[0];
  const insurancePolicyNumber = insuranceInfo[1];
  const insuranceGroupNumber = insuranceInfo[2];
  const insuranceExpiryDate = insuranceInfo[3];

  const MyDocument = () => (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {user?.tenantImage && (
              <Image src={user.tenantImage} style={styles.logo} />
            )}
            {user?.tenantName && (
              <Text style={styles.tenantName}>{user.tenantName}</Text>
            )}
          </View>
          <View style={styles.headerRight}>
            {selectedFacility?.facilityImage && (
              <Image src={selectedFacility.facilityImage} style={styles.logo} />
            )}
            {selectedFacility?.name && (
              <Text style={styles.facilityName}>{selectedFacility.name}</Text>
            )}
          </View>
        </View>

        {/* Title */}
        <View style={styles.titleSection}>
          <Text style={styles.title}>{t('patientRegistration.pdf.title')}</Text>
          <Text style={styles.subtitle}>{t('patientRegistration.pdf.subtitle')}</Text>
        </View>

        {/* Profile & Photo */}
        <View style={styles.profileSection}>
          <View style={styles.profileInfo}>
            <Text style={styles.patientName}>{fullName}</Text>
            <Text style={styles.uhid}>UHID: {mrn}</Text>
            {/* Barcode fallback text since react-barcode isn't supported in react-pdf */}
            <View style={{ marginTop: 10, padding: 5, backgroundColor: '#f0f0f0', alignSelf: 'flex-start' }}>
              <Text style={{ fontFamily: 'Courier', fontSize: 14 }}>*{mrn}*</Text>
            </View>
          </View>
          {photoData && (
            <View style={styles.photoContainer}>
              <Image src={photoData} style={styles.photo} />
            </View>
          )}
        </View>

        {/* Personal Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.grid}>
            <View style={styles.col2}><Text style={styles.label}>First Name</Text><Text style={styles.value}>{name?.given?.[0] || '-'}</Text></View>
            {name?.given?.[1] && <View style={styles.col2}><Text style={styles.label}>Middle Name</Text><Text style={styles.value}>{name.given[1]}</Text></View>}
            <View style={styles.col2}><Text style={styles.label}>Last Name</Text><Text style={styles.value}>{name?.family || '-'}</Text></View>
            <View style={styles.col2}><Text style={styles.label}>Gender</Text><Text style={styles.value}>{patient.gender || '-'}</Text></View>
            <View style={styles.col2}><Text style={styles.label}>Date of Birth</Text><Text style={styles.value}>{patient.birthDate ? format(new Date(patient.birthDate), 'dd/MM/yyyy') : '-'}</Text></View>
            <View style={styles.col2}><Text style={styles.label}>Age</Text><Text style={styles.value}>{age ? `${age} years` : '-'}</Text></View>
            {patient.maritalStatus && <View style={styles.col2}><Text style={styles.label}>Marital Status</Text><Text style={styles.value}>{patient.maritalStatus.coding?.[0]?.code || '-'}</Text></View>}
            {bloodGroup && <View style={styles.col2}><Text style={styles.label}>Blood Group</Text><Text style={styles.value}>{bloodGroup}</Text></View>}
          </View>
        </View>

        {/* Contact Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Contact Information</Text>
          <View style={styles.grid}>
            <View style={styles.col2}><Text style={styles.label}>Phone</Text><Text style={styles.value}>{phone || '-'}</Text></View>
            <View style={styles.col2}><Text style={styles.label}>Email</Text><Text style={styles.value}>{email || '-'}</Text></View>
          </View>
        </View>

        {/* Address */}
        {address && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Address</Text>
            <View style={styles.grid}>
              <View style={{ width: '100%', marginBottom: 8 }}><Text style={styles.label}>Street Address</Text><Text style={styles.value}>{address.line?.[0] || '-'}</Text></View>
              <View style={styles.col2}><Text style={styles.label}>City</Text><Text style={styles.value}>{address.city || '-'}</Text></View>
              <View style={styles.col2}><Text style={styles.label}>State</Text><Text style={styles.value}>{address.state || '-'}</Text></View>
              <View style={styles.col2}><Text style={styles.label}>Postal Code</Text><Text style={styles.value}>{address.postalCode || '-'}</Text></View>
              <View style={styles.col2}><Text style={styles.label}>Country</Text><Text style={styles.value}>{address.country || '-'}</Text></View>
            </View>
          </View>
        )}

        {/* Payer Information */}
        {payerName && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payer Information</Text>
            <View style={styles.grid}>
              <View style={styles.col2}><Text style={styles.label}>Payer Name</Text><Text style={styles.value}>{payerName}</Text></View>
              {payerType && <View style={styles.col2}><Text style={styles.label}>Payer Type</Text><Text style={styles.value}>{payerType}</Text></View>}
            </View>
          </View>
        )}

        {/* Doctor Information */}
        {(primaryDoctor || referringDoctor) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Doctor Information</Text>
            <View style={styles.grid}>
              {primaryDoctor && <View style={styles.col2}><Text style={styles.label}>Primary Doctor</Text><Text style={styles.value}>{primaryDoctor}</Text></View>}
              {referringDoctor && <View style={styles.col2}><Text style={styles.label}>Referring Doctor</Text><Text style={styles.value}>{referringDoctor}</Text></View>}
            </View>
          </View>
        )}

        {/* Insurance Details */}
        {(insurancePolicyNumber || insuranceGroupNumber || insuranceExpiryDate) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Insurance Details</Text>
            <View style={styles.grid}>
              {insurancePolicyNumber && <View style={styles.col2}><Text style={styles.label}>Policy Number</Text><Text style={styles.value}>{insurancePolicyNumber}</Text></View>}
              {insuranceGroupNumber && <View style={styles.col2}><Text style={styles.label}>Group Number</Text><Text style={styles.value}>{insuranceGroupNumber}</Text></View>}
              {insuranceExpiryDate && <View style={styles.col2}><Text style={styles.label}>Expiry Date</Text><Text style={styles.value}>{format(new Date(insuranceExpiryDate), 'dd/MM/yyyy')}</Text></View>}
            </View>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Registration Date: {patient.createdAt ? format(new Date(patient.createdAt), 'dd/MM/yyyy HH:mm:ss') : format(new Date(), 'dd/MM/yyyy HH:mm:ss')}</Text>
          <Text style={styles.footerText}>This is an official registration document</Text>
        </View>

      </Page>
    </Document>
  );

  return (
    <div className="flex flex-col h-full w-full bg-gray-100">
      <div className="flex justify-between items-center p-4 bg-white border-b shadow-sm">
        <Button variant="outline" onClick={onClose} size="sm">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="text-sm font-medium text-gray-500">
          PDF Preview
        </div>
      </div>

      <div className="flex-1 w-full overflow-hidden">
        <PDFViewer width="100%" height="100%" className="w-full h-full border-none">
          <MyDocument />
        </PDFViewer>
      </div>
    </div>
  );
}
