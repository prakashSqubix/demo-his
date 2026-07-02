import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import Barcode from 'react-barcode';
import type { Patient } from '@/types/fhir/patient';
import { format } from 'date-fns';
import { generatePDF } from '@/lib/pdfGenerator';
import { toast } from 'sonner';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface RegistrationCardProps {
  patient: Patient;
}

export function RegistrationCard({ patient }: RegistrationCardProps) {
  const { t } = useTranslation();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleDownloadPDF = async () => {
    if (!cardRef.current) return;

    setIsGeneratingPDF(true);
    try {
      await generatePDF(cardRef.current, {
        filename: `Registration-Card-${patient.identifier?.[0]?.value}.pdf`,
        orientation: 'portrait',
        format: 'a4',
        quality: 0.95,
        scale: 2,
      });
      toast.success(t('patientRegistration.messages.pdfSuccess'));
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error(t('patientRegistration.messages.pdfError'));
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const name = patient.name?.[0];
  const fullName = `${name?.given?.[0] || ''} ${name?.given?.[1] || ''} ${name?.family || ''}`.trim();
  const uhid = patient.identifier?.[0]?.value || '';
  const photo = patient.photo?.[0]?.data;
  const phone = patient.telecom?.find(t => t.system === 'phone')?.value || '';
  const address = patient.address?.[0];
  const addressStr = address ? `${address.line?.[0]}, ${address.city}, ${address.state} ${address.postalCode}` : '';
  const bloodGroup = patient.extension?.find(e => e.url.includes('blood-group'))?.valueString;
  const primaryDoctor = patient.extension?.find(e => e.url.includes('primary-doctor'))?.valueString;

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button onClick={handleDownloadPDF} disabled={isGeneratingPDF}>
          <Download className="h-4 w-4 mr-2" />
          {isGeneratingPDF ? t('patientRegistration.actions.generating') : t('patientRegistration.actions.downloadCard')}
        </Button>
      </div>

      <div ref={cardRef} data-pdf-element="true" id="registration-card">
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="border-b-2 border-border">
            <div className="text-center">
              <h2 className="text-2xl font-bold uppercase">{t('patientRegistration.actions.printCard')}</h2>
              <p className="text-sm text-muted-foreground">{t('common.hospitalManagementSystem')}</p>
              <p className="text-xs text-muted-foreground mt-2">{t('patientRegistration.form.uhid')}: {uhid}</p>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-[1fr,auto] gap-4">
              <div className="space-y-3">
                <div className="flex">
                  <span className="font-semibold w-32">{t('patientRegistration.form.name')}:</span>
                  <span>{fullName}</span>
                </div>
                <div className="flex">
                  <span className="font-semibold w-32">{t('patientRegistration.form.gender')}:</span>
                  <span className="capitalize">{patient.gender}</span>
                </div>
                <div className="flex">
                  <span className="font-semibold w-32">{t('patientRegistration.form.dob')}:</span>
                  <span>{patient.birthDate ? format(new Date(patient.birthDate), 'dd/MM/yyyy') : ''}</span>
                </div>
                {bloodGroup && (
                  <div className="flex">
                    <span className="font-semibold w-32">{t('patientRegistration.form.bloodGroup')}:</span>
                    <span>{bloodGroup}</span>
                  </div>
                )}
                <div className="flex">
                  <span className="font-semibold w-32">{t('patientRegistration.form.phone')}:</span>
                  <span>{phone}</span>
                </div>
                <div className="flex">
                  <span className="font-semibold w-32">{t('patientRegistration.form.address')}:</span>
                  <span className="text-sm">{addressStr}</span>
                </div>
                {primaryDoctor && (
                  <div className="flex">
                    <span className="font-semibold w-32">{t('patientRegistration.form.primaryDoctor')}:</span>
                    <span>{primaryDoctor}</span>
                  </div>
                )}
              </div>

              {photo && (
                <div>
                  <img
                    src={`data:image/jpeg;base64,${photo}`}
                    alt="Patient"
                    className="w-32 h-32 object-cover border-2 border-border rounded"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-border text-center">
              <Barcode
                value={uhid}
                width={1.5}
                height={50}
                displayValue={true}
                margin={5}
                fontSize={12}
              />
              <p className="text-xs text-muted-foreground mt-2">
                {t('patientRegistration.labels.registrationDate')}: {patient.createdAt ? format(new Date(patient.createdAt), 'dd/MM/yyyy HH:mm') : format(new Date(), 'dd/MM/yyyy HH:mm')}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
