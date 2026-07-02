import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Download, Stethoscope, Pill, FlaskConical, FileText, Activity } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SecureImage } from '@/components/ui/secure-image';
import type { EMRData } from '@/types/emr';
import { format } from 'date-fns';
import { downloadPrescriptionPDF } from './PrescriptionPDFReact';
import { toast } from 'sonner';

interface PrescriptionPDFProps {
   patient: {
      name: string;
      id: string; // UHID
      gender: string;
      age?: number | string;
      dob?: string;
      phone?: string;
      address?: string;
   };
   visit: {
      date: string;
      doctorName: string;
      department?: string;
      encounterId?: string;
   };
   tenant?: {
      name: string;
      image?: string;
   };
   facility?: {
      name: string;
      image?: string;
      address?: string;
      email?: string;
      phone?: string;
   };
   emrData: EMRData;
   onClose: () => void;
}

type PageSize = 'a4' | 'letter' | 'legal';

const PAGE_DIMENSIONS: Record<PageSize, { width: string; minHeight: string; pdfFormat: string }> = {
   a4: { width: '210mm', minHeight: '297mm', pdfFormat: 'a4' },
   letter: { width: '216mm', minHeight: '279mm', pdfFormat: 'letter' },
   legal: { width: '216mm', minHeight: '356mm', pdfFormat: 'legal' }
};

export function PrescriptionPDF({ patient, visit, emrData, tenant, facility, onClose }: PrescriptionPDFProps) {
   const [pageSize, setPageSize] = useState<PageSize>('a4');
   const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
   const [tenantLogo, setTenantLogo] = useState<string>('');
   const [facilityLogo, setFacilityLogo] = useState<string>('');
   const prescriptionRef = useRef<HTMLDivElement>(null);

   // Load images from sessionStorage
   useEffect(() => {
      // Load facility logo
      if (facility?.image) {
         if (facility.image.startsWith('data:')) {
            setFacilityLogo(facility.image);
         } else {
            const cachedLogo = sessionStorage.getItem(`file_cache_${facility.image}`);
            if (cachedLogo) {
               setFacilityLogo(cachedLogo);
            } else {
               setFacilityLogo(facility.image);
            }
         }
      }

      // Load tenant logo
      if (tenant?.image) {
         if (tenant.image.startsWith('data:')) {
            setTenantLogo(tenant.image);
         } else {
            const cachedTenantLogo = sessionStorage.getItem(`file_cache_${tenant.image}`);
            if (cachedTenantLogo) {
               setTenantLogo(cachedTenantLogo);
            } else {
               setTenantLogo(tenant.image);
            }
         }
      }
   }, [facility?.image, tenant?.image]);

   const handleDownloadPDF = async () => {
      setIsGeneratingPDF(true);

      try {
         await downloadPrescriptionPDF(
            {
               patient: {
                  name: patient.name,
                  id: patient.id,
                  gender: patient.gender,
                  age: patient.age,
                  phone: patient.phone,
                  address: patient.address,
               },
               visit: {
                  date: visit.date,
                  doctorName: visit.doctorName,
                  department: visit.department,
                  encounterId: visit.encounterId,
               },
               facility: facility ? {
                  name: facility.name,
                  address: facility.address,
                  email: facility.email,
                  phone: facility.phone,
                  image: facilityLogo || undefined, // Pass loaded logo
               } : undefined,
               tenant: tenant ? {
                  name: tenant.name,
                  image: tenantLogo || undefined, // Pass loaded logo  
               } : undefined,
               emrData,
            },
            `Prescription-${patient.name.replace(/\s+/g, '-')}-${format(new Date(), 'yyyyMMdd')}.pdf`
         );

         toast.success('Prescription PDF downloaded successfully');
      } catch (error) {
         console.error('Error generating prescription PDF:', error);
         toast.error('Failed to generate prescription PDF');
      } finally {
         setIsGeneratingPDF(false);
      }
   };

   const currentDim = PAGE_DIMENSIONS[pageSize];

   return (
      <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-200">
         {/* Action Bar */}
         <div className="flex justify-between items-center bg-card border-b p-4 rounded-t-lg">
            <div className="flex items-center gap-4">
               <h2 className="text-lg font-semibold">Prescription Preview</h2>
               <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Size:</span>
                  <Select value={pageSize} onValueChange={(v: PageSize) => setPageSize(v)}>
                     <SelectTrigger className="w-[100px] h-8">
                        <SelectValue placeholder="Size" />
                     </SelectTrigger>
                     <SelectContent>
                        <SelectItem value="a4">A4</SelectItem>
                        <SelectItem value="letter">Letter</SelectItem>
                        <SelectItem value="legal">Legal</SelectItem>
                     </SelectContent>
                  </Select>
               </div>
            </div>
            <div className="flex gap-2">
               <Button variant="outline" onClick={onClose} size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Close
               </Button>
               <Button
                  onClick={handleDownloadPDF}
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  disabled={isGeneratingPDF}
               >
                  <Download className="h-4 w-4 mr-2" />
                  {isGeneratingPDF ? 'Generating...' : 'Download PDF'}
               </Button>
            </div>
         </div>

         {/* Prescription Content - Scrollable */}
         <div className="flex-1 overflow-auto bg-muted/30 p-8 flex justify-center">
            <div
               ref={prescriptionRef}
               data-pdf-element="true"
               id="prescription-pdf"
               className="bg-white text-black shadow-2xl relative flex flex-col transition-all duration-300"
               style={{
                  fontFamily: 'Inter, sans-serif',
                  width: currentDim.width,
                  minHeight: currentDim.minHeight,
                  padding: '15mm'
               }}
            >
               {/* Header / Clinic Info */}
               <div className="border-b-2 border-primary/20 pb-6 mb-6 flex justify-between items-start">
                  <div className="flex items-start gap-4">
                     {(tenantLogo || facilityLogo) && (
                        <div className="h-16 w-16 flex items-center justify-center">
                           <img
                              src={facilityLogo || tenantLogo}
                              alt="Logo"
                              className="max-h-16 max-w-16 object-contain"
                           />
                        </div>
                     )}
                     <div>
                        <h1 className="text-2xl font-bold text-primary tracking-tight">
                           {facility?.name || tenant?.name || 'Medical Center'}
                        </h1>
                        {tenant?.name && facility?.name && tenant.name !== facility.name && (
                           <p className="text-xs text-slate-500 font-medium">{tenant.name}</p>
                        )}
                        <div className="mt-2 text-sm text-slate-600 space-y-0.5">
                           {facility?.address && <p>{facility.address}</p>}
                           <p>
                              {[facility?.email, facility?.phone].filter(Boolean).join(' | ')}
                           </p>
                        </div>
                     </div>
                  </div>
                  <div className="text-right">
                     <div className="bg-primary/5 px-4 py-2 rounded-lg inline-block">
                        <p className="text-xs font-semibold text-primary/70 uppercase tracking-wider">Appointment Details</p>
                        <p className="font-bold text-lg text-primary">{format(new Date(visit.date), 'dd MMM yyyy')}</p>
                        {visit.encounterId && <p className="text-xs text-slate-500 font-mono mt-0.5">ID: {visit.encounterId}</p>}
                     </div>
                  </div>
               </div>

               {/* Patient Info Bar */}
               <div className="bg-slate-50 rounded-xl p-4 mb-8 border border-slate-100 grid grid-cols-2 gap-y-4 gap-x-8 break-inside-avoid">
                  <div>
                     <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Patient Name</p>
                     <p className="font-bold text-lg text-slate-900">{patient.name}</p>
                  </div>
                  <div>
                     <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">UHID / Patient ID</p>
                     <p className="font-medium text-slate-700 font-mono">{patient.id}</p>
                  </div>
                  <div className="flex gap-8">
                     <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Gender</p>
                        <p className="font-medium text-slate-700 capitalize">{patient.gender}</p>
                     </div>
                     <div>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Age</p>
                        <p className="font-medium text-slate-700">{patient.age ? `${patient.age} Yrs` : '-'}</p>
                     </div>
                  </div>
                  <div>
                     <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-0.5">Consulting Doctor</p>
                     <p className="font-bold text-slate-900">{visit.doctorName}</p>
                     {visit.department && <p className="text-xs text-slate-500">{visit.department}</p>}
                  </div>
               </div>

               {/* Clinical Content */}
               <div className="space-y-6 flex-1">

                  {/* 1. Vitals Section */}
                  {emrData.vitals && emrData.vitals.length > 0 && (
                     <div className="break-inside-avoid">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3 border-b border-slate-200 pb-2">Vitals</h3>
                        <div className="grid grid-cols-3 gap-3">
                           {emrData.vitals.map((vital: any, i: number) => (
                              <div key={i} className="bg-slate-50 rounded p-2 border border-slate-100">
                                 <p className="text-xs text-slate-500">{vital.name}</p>
                                 <p className="text-sm font-bold text-slate-900">{vital.value} {vital.unit}</p>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}

                  {/* 2. Diagnosis & Chief Complaints */}
                  <div className="grid grid-cols-1 gap-4 break-inside-avoid">
                     {emrData.diagnosis.length > 0 && (
                        <div className="border-l-4 border-blue-500 pl-4 py-1">
                           <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                              Diagnosis
                           </h3>
                           <div className="space-y-1">
                              {emrData.diagnosis.map((d, i) => (
                                 <div key={i} className="flex items-center gap-2 text-slate-900">
                                    <span className="font-medium">{d.diagnosisName}</span>
                                    {d.icdCode && <span className="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-500 font-mono">{d.icdCode}</span>}
                                 </div>
                              ))}
                           </div>
                        </div>
                     )}

                     {emrData.chiefComplaint.length > 0 && (
                        <div className="border-l-4 border-slate-300 pl-4 py-1">
                           <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Chief Complaints</h3>
                           <div className="flex flex-wrap gap-2">
                              {emrData.chiefComplaint.map((cc, i) => (
                                 <span key={i} className="text-slate-700 bg-slate-50 px-3 py-1 rounded-full text-sm">
                                    {cc.complaintName}
                                    {cc.duration ? <span className="text-slate-400 ml-1 text-xs">({cc.duration} {cc.durationType})</span> : ''}
                                 </span>
                              ))}
                           </div>
                        </div>
                     )}
                  </div>

                  {/* 3. Rx / Medications - Enhanced Design */}
                  {emrData.pharmacy.length > 0 && (
                     <div className="pt-2 break-inside-avoid">
                        <div className="flex items-center gap-2 mb-4 break-inside-avoid">
                           <div className="bg-primary/10 text-primary p-2 rounded-lg">
                              <span className="font-serif font-bold text-2xl">Rx</span>
                           </div>
                           <h3 className="text-lg font-bold text-slate-800">Medications</h3>
                        </div>

                        <table className="w-full text-left text-sm">
                           <thead className="bg-slate-50 border-y border-slate-100">
                              <tr>
                                 <th className="py-3 px-4 font-semibold text-slate-500 w-[40%]">Medicine</th>
                                 <th className="py-3 px-4 font-semibold text-slate-500 w-[20%]">Dosage</th>
                                 <th className="py-3 px-4 font-semibold text-slate-500 w-[20%]">Frequency</th>
                                 <th className="py-3 px-4 font-semibold text-slate-500 w-[20%]">Duration</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-slate-100">
                              {emrData.pharmacy.map((med, i) => (
                                 <tr key={i} className="group break-inside-avoid">
                                    <td className="py-4 px-4 align-top">
                                       <div className="font-bold text-slate-900 text-base">{med.medicineName}</div>
                                       {med.instructions && (
                                          <div className="text-xs text-slate-500 italic mt-1 flex items-center gap-1">
                                             <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block"></span>
                                             {med.instructions}
                                          </div>
                                       )}
                                    </td>
                                    <td className="py-4 px-4 text-slate-700 align-top">{med.dosageAmount} {med.dosageUnit}</td>
                                    <td className="py-4 px-4 text-slate-700 align-top capitalize">{med.frequency}</td>
                                    <td className="py-4 px-4 text-slate-700 align-top">{med.duration} {med.durationType}</td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  )}

                  {/* 4. Lab Tests / Services */}
                  {emrData.service.length > 0 && (
                     <div className="bg-slate-50 rounded-xl p-5 border border-slate-100 break-inside-avoid">
                        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2">Lab Tests & Services</h3>
                        <ul className="space-y-3">
                           {emrData.service.map((s, i) => (
                              <li key={i} className="flex justify-between items-start text-sm">
                                 <span className="font-semibold text-slate-800">{s.testOrServiceName}</span>
                                 <div className="text-right">
                                    {s.dateAndTime && <span className="block text-slate-600 text-xs">{s.dateAndTime}</span>}
                                    {s.instructions && <span className="block text-slate-500 text-xs italic">{s.instructions}</span>}
                                 </div>
                              </li>
                           ))}
                        </ul>
                     </div>
                  )}

                  {/* 5. Advise / Instructions */}
                  {(emrData.instructions.length > 0 || emrData.summary) && (
                     <div className="break-inside-avoid">
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Advice / Plan</h3>
                        <div className="bg-amber-50/50 border border-amber-100 rounded-lg p-4 text-sm text-slate-800 space-y-2 leading-relaxed">
                           {emrData.summary && <p className="mb-2 font-medium">{emrData.summary}</p>}
                           <ul className="list-disc pl-5 space-y-1">
                              {emrData.instructions.map((inst, i) => (
                                 <li key={i} className="text-slate-700">{inst.generalInstructions}</li>
                              ))}
                           </ul>
                        </div>
                     </div>
                  )}
               </div>

               {/* Footer */}
               <div className="mt-auto pt-12 break-inside-avoid">
                  <div className="flex justify-between items-end">
                     <div className="text-xs text-slate-400">
                        <p>Generated on {format(new Date(), 'dd MMM yyyy HH:mm')}</p>
                        <p className="mt-1">This is a computer generated prescription.</p>
                     </div>
                     <div className="text-center">
                        {/* Signature Area */}
                        <div className="h-16 mb-2 flex items-end justify-center">
                           <span className="font-cursive text-2xl text-slate-600 opacity-70 italic">{visit.doctorName}</span>
                        </div>
                        <div className="border-t border-slate-300 w-48 pt-2">
                           <p className="font-bold text-sm text-slate-800">{visit.doctorName}</p>
                           <p className="text-xs text-slate-500">Signature</p>
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
