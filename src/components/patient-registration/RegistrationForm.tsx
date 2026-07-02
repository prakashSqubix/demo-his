import { useState, useEffect, useRef, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { toast } from '@/hooks/use-toast';
import { Upload, X, Loader2, Check, ChevronsUpDown, Trash2, UserPlus, FileText, Plus, Pencil, Camera } from 'lucide-react';
import imageCompression from 'browser-image-compression';
import type { Patient } from '@/types/fhir/patient';
import { format, differenceInYears, subYears, intervalToDuration } from 'date-fns';
import { patientApi } from '@/api/modules/patient';
import { employeeApi } from '@/api/modules/employee';
import type { PatientRegistrationRequest, FileAttachment, IdentityItem } from '@/types/patientRegistration';
import { PayerType } from '@/types/payer';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getMultipleSignedUrls } from '@/lib/multiFileUploadUtil';
import { getFile } from '@/lib/getFile';
import { API_CONFIG } from '@/api/config';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VisitHistory } from './VisitHistory';
import { SmartDatePicker } from '@/components/ui/smart-date-picker';

// Extended patient type with custom fields for form
interface ExtendedPatientData extends Partial<Patient> {
  bloodGroup?: string;
  payerName?: string;
  payerId?: string;
  payerType?: string;
  primaryDoctor?: string;
  referringDoctor?: string;
  insurancePolicyNumber?: string;
  insuranceGroupNumber?: string;
  insuranceExpiryDate?: string;
  attachments?: FileAttachment[];
  identityProofs?: IdentityItem[];
  profilePic?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  parentName?: string;
  spouseName?: string;
}

const identityProofSchema = z.object({
  proofType: z.string().min(1, 'Proof type is required'),
  idDocument: z.string().min(1, 'ID document is required'),
  idNumber: z.string().min(1, 'ID number is required'),
  attachment: z.any().optional(),
  isVerified: z.boolean().optional(),
});

const strictNameRegex = /^[\p{L}\s'-]+$/u;
const nameErrorMessage = 'Only letters, accents, spaces, hyphens, and apostrophes allowed';

const formSchema = z.object({
  salutation: z.string().min(1, 'Salutation is required'),
  firstName: z.string().trim().min(1, 'First name is required').max(100, 'Max 100 characters').regex(strictNameRegex, nameErrorMessage),
  lastName: z.string().trim().min(1, 'Last name is required').max(100, 'Max 100 characters').regex(strictNameRegex, nameErrorMessage),
  middleName: z.string().trim().max(100, 'Max 100 characters').regex(/^[\p{L}\s'-]*$/u, nameErrorMessage).optional(),
  gender: z.enum(['male', 'female', 'other', 'unknown'], {
    errorMap: () => ({ message: 'Please select a gender' }),
  }),
  birthDate: z.string().min(1, 'Date of birth is required').refine((val) => {
    if (!val) return true;
    const date = new Date(val);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date <= today;
  }, { message: 'Date of birth cannot be in the future' }),
  age: z.string().refine((val) => {
    if (!val) return true;
    const num = parseInt(val, 10);
    return !isNaN(num) && num >= 0;
  }, { message: 'Age cannot be negative' }),
  phone: z.string().min(10, 'Valid phone number required'),
  email: z.string().email().optional().or(z.literal('')),
  facilityId: z.string().min(1, 'Facility is required'),
  addressLine: z.string().min(1, 'Address is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Country is required'),
  maritalStatus: z.string().optional(),
  bloodGroup: z.string().optional(),
  payerName: z.string().optional(),
  payerId: z.string().optional(),
  payerType: z.string().optional(),
  primaryDoctor: z.string().optional(),
  referringDoctor: z.string().optional(),
  insurancePolicyNumber: z.string().optional(),
  insuranceGroupNumber: z.string().optional(),
  insuranceExpiryDate: z.string().optional(),
  identityProofs: z.array(identityProofSchema).optional(),
  emergencyContactName: z.string().trim().max(100, 'Max 100 characters').regex(/^[\p{L}\s'-]*$/u, nameErrorMessage).optional(),
  emergencyContactPhone: z.string().optional(),
  parentName: z.string().trim().max(100, 'Max 100 characters').regex(/^[\p{L}\s'-]*$/u, nameErrorMessage).optional(),
  spouseName: z.string().trim().max(100, 'Max 100 characters').regex(/^[\p{L}\s'-]*$/u, nameErrorMessage).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface PatientSearchResult {
  _id: string;
  registrationId: number;
  firstName: string;
  middleName?: string;
  lastName: string;
  age: number;
  phone: string;
}

interface RegistrationFormProps {
  initialData?: ExtendedPatientData;
  onSubmit: (patient: Patient, isUpdate?: boolean, apiResponseData?: any) => void;
  readOnly?: boolean;
  isLoadingPatient?: boolean;
  onEdit?: () => void;
  onNewRegistration?: () => void;
  onCancelUpdate?: () => void;
  registrationId?: string;
  isSubmitting?: boolean;
  setIsSubmitting?: (val: boolean) => void;
  isPhotoProcessing?: boolean;
  setIsPhotoProcessing?: (val: boolean) => void;
}

const PROOF_TYPE_DOCUMENTS: Record<string, string[]> = {
  'Identity Proof': [
    'Aadhar Card',
    'PAN Card',
    'Driving License',
    'Voter ID',
    'Passport',
    'Ration Card'
  ],
  'Address Proof': [
    'Aadhar Card',
    'Driving License',
    'Voter ID',
    'Passport',
    'Electricity Bill',
    'Ration Card',
    'Other'
  ]
};

export function RegistrationForm({
  initialData,
  onSubmit,
  readOnly = false,
  onEdit,
  onNewRegistration,
  onCancelUpdate,
  registrationId,
  isLoadingPatient = false,
  isSubmitting: isSubmittingProp,
  setIsSubmitting: setIsSubmittingProp,
  isPhotoProcessing: isPhotoProcessingProp,
  setIsPhotoProcessing: setIsPhotoProcessingProp
}: RegistrationFormProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<(FileAttachment & { signedUrl?: string })[]>([]);
  const [identitySignedUrls, setIdentitySignedUrls] = useState<Record<string, string>>({});
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [isSubmittingInternal, setIsSubmittingInternal] = useState(false);
  const isSubmitting = isSubmittingProp !== undefined ? isSubmittingProp : isSubmittingInternal;
  const setIsSubmitting = setIsSubmittingProp !== undefined ? setIsSubmittingProp : setIsSubmittingInternal;

  const [isDragging, setIsDragging] = useState(false);

  const [isPhotoProcessingInternal, setIsPhotoProcessingInternal] = useState(false);
  const isPhotoProcessing = isPhotoProcessingProp !== undefined ? isPhotoProcessingProp : isPhotoProcessingInternal;
  const setIsPhotoProcessing = setIsPhotoProcessingProp !== undefined ? setIsPhotoProcessingProp : setIsPhotoProcessingInternal;

  // Update mode state
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [loadedPatientId, setLoadedPatientId] = useState<string | null>(null);
  const [loadedPatientRegId, setLoadedPatientRegId] = useState<number | null>(null);
  const [originalFormData, setOriginalFormData] = useState<FormData | null>(null);

  // Confirmation Request State
  const [showUpdateConfirm, setShowUpdateConfirm] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null);

  // Doctor fetching state
  const [doctors, setDoctors] = useState<{ id: string; name: string }[]>([]);
  const [payers, setPayers] = useState<{ payerId: string; payerName: string }[]>([]);
  const [isDoctorsLoading, setIsDoctorsLoading] = useState(true);
  const [isPayersLoading, setIsPayersLoading] = useState(true);
  const [isInitialPhotoLoading, setIsInitialPhotoLoading] = useState(false);
  const [registrationProgress, setRegistrationProgress] = useState<string | null>(null);
  const [isDesktopPhotoDialogOpen, setIsDesktopPhotoDialogOpen] = useState(false);
  const [isDesktopCameraDialogOpen, setIsDesktopCameraDialogOpen] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [availableCameras, setAvailableCameras] = useState<{ id: string; label: string }[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isCropDialogOpen, setIsCropDialogOpen] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [cropFileName, setCropFileName] = useState('patient-photo.jpg');
  const [cropImageSize, setCropImageSize] = useState({ width: 0, height: 0 });
  const [cropPreviewSize, setCropPreviewSize] = useState({ width: 0, height: 0 });
  const [cropRect, setCropRect] = useState({ x: 0, y: 0, width: 0, height: 0 });

  // Helper for rendering ReadOnly fields
  const ReadOnlyField = ({ value }: { value: string | undefined | null }) => (
    <div className="p-2 border rounded-md bg-muted/50 text-sm font-medium min-h-[2.5rem] flex items-center">
      {value || '-'}
    </div>
  );

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const cachedDoctors = sessionStorage.getItem('cached_doctors');
        if (cachedDoctors) {
          setDoctors(JSON.parse(cachedDoctors));
          setIsDoctorsLoading(false);
        }

        const response = await employeeApi.getAllDoctors({
          limit: 100 // fetch a reasonable amount
        });

        if (response) {
          // Handle nested response structure: response.data.data or response.data
          const employeesList = response.data?.data || (Array.isArray(response.data) ? response.data : []);

          const mappedDoctors = employeesList
            .map((doc: any) => {
              const fullName = `${doc.firstName || ''} ${doc.lastName || ''}`.trim();
              return {
                id: doc._id || doc.id || doc.employeeId,
                name: fullName.toLowerCase().startsWith('dr.') ? fullName : `Dr. ${fullName}`
              };
            });

          setDoctors(mappedDoctors);
          sessionStorage.setItem('cached_doctors', JSON.stringify(mappedDoctors));
        }
      } catch (error) {
        console.error("Failed to fetch doctors", error);
        // Fail silently, just won't have dropdown options
      } finally {
        setIsDoctorsLoading(false);
      }
    };

    const fetchPayers = async () => {
      try {
        const cachedPayers = sessionStorage.getItem('cached_payers');
        if (cachedPayers) {
          setPayers(JSON.parse(cachedPayers));
          setIsPayersLoading(false);
        }

        const data = await patientApi.fetchPayerList();
        if (Array.isArray(data)) {
          setPayers(data);
          sessionStorage.setItem('cached_payers', JSON.stringify(data));
        }
      } catch (error) {
        console.error("Failed to fetch payers", error);
      } finally {
        setIsPayersLoading(false);
      }
    };

    fetchDoctors();
    fetchPayers();
  }, []);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: initialData?.name?.[0]?.given?.[0] || '',
      lastName: initialData?.name?.[0]?.family || '',
      middleName: initialData?.name?.[0]?.given?.[1] || '',
      gender: initialData?.gender || 'unknown',
      birthDate: initialData?.birthDate || '',
      age: initialData?.birthDate ? differenceInYears(new Date(), new Date(initialData.birthDate)).toString() : '',
      phone: initialData?.telecom?.find(t => t.system === 'phone')?.value || '',
      email: initialData?.telecom?.find(t => t.system === 'email')?.value || '',
      facilityId: user?.selectedFacilityId?.toString() || '',
      addressLine: initialData?.address?.[0]?.line?.[0] || '',
      city: initialData?.address?.[0]?.city || 'Bhubaneswar',
      state: initialData?.address?.[0]?.state || 'Odisha',
      postalCode: initialData?.address?.[0]?.postalCode || '751024',
      country: initialData?.address?.[0]?.country || 'India',
      // Ensure optional fields are initialized to empty strings so inputs stay controlled
      maritalStatus: typeof initialData?.maritalStatus === 'string'
        ? initialData.maritalStatus
        : initialData?.maritalStatus?.text || '',
      bloodGroup: initialData?.bloodGroup || '',
      payerName: initialData?.payerName || (() => {
        try {
          const stored = sessionStorage.getItem('defaultPayer');
          return stored ? JSON.parse(stored).payerName : '';
        } catch { return ''; }
      })(),
      payerId: initialData?.payerId || (() => {
        try {
          const stored = sessionStorage.getItem('defaultPayer');
          return stored ? JSON.parse(stored).payerId : '';
        } catch { return ''; }
      })(),
      payerType: initialData?.payerType || '',
      primaryDoctor: initialData?.primaryDoctor || '',
      referringDoctor: initialData?.referringDoctor || '',
      insurancePolicyNumber: initialData?.insurancePolicyNumber || '',
      insuranceGroupNumber: initialData?.insuranceGroupNumber || '',
      insuranceExpiryDate: initialData?.insuranceExpiryDate || '',
      identityProofs: initialData?.identityProofs?.map(item => ({
        proofType: item.proofType,
        idDocument: item.idDocument,
        idNumber: item.idNumber,
        attachment: item.attachment,

        isVerified: item.isVerified
      })) || [],
      emergencyContactName: initialData?.emergencyContactName || '',
      emergencyContactPhone: initialData?.emergencyContactPhone || '',
      parentName: initialData?.parentName || '',
      spouseName: initialData?.spouseName || '',
    },
  });

  const { fields: identityFields, append: appendIdentity, remove: removeIdentity } = useFieldArray({
    control: form.control,
    name: "identityProofs",
  });

  const watchedIdentityItems = form.watch("identityProofs");
  const watchedBirthDate = form.watch("birthDate");
  const watchedMaritalStatus = form.watch("maritalStatus");
  const watchedAge = form.watch("age");

  const getDetailedAge = (dateStr: string) => {
    if (!dateStr) return '';
    const start = new Date(dateStr);
    const end = new Date();
    if (start > end) return '';

    // Check for valid date
    if (isNaN(start.getTime())) return '';

    const duration = intervalToDuration({ start, end });
    const parts = [];
    if (duration.years) parts.push(`${duration.years} Years`);
    if (duration.months) parts.push(`${duration.months} Months`);
    if (duration.days) parts.push(`${duration.days} Days`);

    return parts.length > 0 ? parts.join(' ') : '0 Days';
  };

  // Set default payer from session storage if not already set (re-check for race conditions)
  useEffect(() => {
    if (!form.getValues('payerId')) {
      const checkAndSetDefault = () => {
        try {
          const stored = sessionStorage.getItem('defaultPayer');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.payerId) {
              form.setValue('payerId', parsed.payerId);
            }
            if (parsed.payerName) {
              form.setValue('payerName', parsed.payerName);
            }
          }
        } catch (e) {
          console.error('Failed to parse default payer', e);
        }
      };

      checkAndSetDefault();
      // Optional: Check again after a small delay in case AuthContext is still fetching
      const timer = setTimeout(checkAndSetDefault, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  // Set facility and address from user context
  useEffect(() => {
    if (user?.selectedFacilityId) {
      form.setValue('facilityId', user.selectedFacilityId.toString());

      // Pre-fill address from selected facility if available and fields are using defaults/empty
      if (user.facilities) {
        const facility = user.facilities.find(f => f.facilityId === user.selectedFacilityId);
        if (facility) {
          const currentCity = form.getValues('city');
          const currentAddress = form.getValues('addressLine');

          // Only overwrite if it looks like we're using defaults or empty
          // We check 'city' as a proxy for the address block
          if (!currentAddress || !currentCity || currentCity === 'Bhubaneswar') {
            if (facility.city) form.setValue('city', facility.city);
            if (facility.state) form.setValue('state', facility.state);
            if (facility.country) form.setValue('country', facility.country);
            if (facility.pinCode) form.setValue('postalCode', facility.pinCode);
            if (facility.addressLine) form.setValue('addressLine', facility.addressLine);
          }
        }
      }
    }
  }, [user?.selectedFacilityId, user?.facilities, form]);

  // Load profile picture and attachments when initialData changes
  useEffect(() => {
    if (initialData) {
      if (initialData.profilePic || (initialData.photo && initialData.photo.length > 0)) {
        setIsInitialPhotoLoading(true);
      }

      // Handle Photo - either from data (base64) or profilePic (signed URL key)
      if (initialData.photo && initialData.photo[0] && initialData.photo[0].data) {
        const contentType = initialData.photo[0].contentType || 'image/png';
        setPhoto(`data:${contentType};base64,${initialData.photo[0].data}`);
        setPhotoFile(null);
        setIsInitialPhotoLoading(false);
      } else if (initialData.profilePic) {
        // Fetch file content for profile pic
        getFile({ key: initialData.profilePic }).then(res => {
          // getFile returns dataUrl which is ready for src
          if (res?.dataUrl) {
            setPhoto(res.dataUrl);
            setPhotoFile(null);
          }
        }).catch(err => {
          console.error("Failed to fetch profile picture file", err);
        }).finally(() => {
          setIsInitialPhotoLoading(false);
        });
      } else {
        setPhoto(null);
        setPhotoFile(null);
        setIsInitialPhotoLoading(false);
      }

      if (initialData.attachments && initialData.attachments.length > 0) {
        setAttachmentsLoading(true);
        // Set initial state without signed URLs
        setExistingAttachments(initialData.attachments);

        // Fetch signed URLs
        const keys = initialData.attachments.map(a => a.url).filter(k => !!k);
        if (keys.length > 0) {
          getMultipleSignedUrls(keys).then(res => {
            if (res.data && res.data.urls) {
              setExistingAttachments(prev => prev.map((att, i) => {
                // Try to match by index if keys order is preserved
                const signedUrl = res.data.urls[i];
                return { ...att, signedUrl };
              }));
            }
          }).catch(err => {
            console.error("Failed to fetch signed URLs for attachments", err);
          }).finally(() => {
            setAttachmentsLoading(false);
          });
        } else {
          setAttachmentsLoading(false);
        }
      } else {
        setExistingAttachments([]);
      }

      // Fetch signed URLs for identity items
      if (initialData.identityProofs && initialData.identityProofs.length > 0) {
        const identityKeys = initialData.identityProofs
          .map(item => item.attachment)
          .filter((att): att is string => typeof att === 'string' && !!att);

        if (identityKeys.length > 0) {
          getMultipleSignedUrls(identityKeys)
            .then(res => {
              if (res.data && res.data.urls) {
                const urlMap: Record<string, string> = {};
                identityKeys.forEach((key, index) => {
                  if (res.data.urls[index]) {
                    urlMap[key] = res.data.urls[index];
                  }
                });
                setIdentitySignedUrls(urlMap);
              }
            })
            .catch(err => {
              console.error("Failed to fetch signed URLs for identity items", err);
            });
        }
      }
    }
  }, [initialData]);

  // Handle changes to initialData (e.g. when patient loaded from parent)
  useEffect(() => {
    if (initialData) {
      let formData: FormData;
      let regId: number | null = null;
      let pId: string | null = null;
      let isUpdate = false;

      // Check if initialData is in "Flattened" format (has firstName)
      // This is what comes from patientApi.getPatientByIdWithFacility
      if ('firstName' in initialData) {
        const flatData = initialData as any;

        const genderMap: Record<string, 'male' | 'female' | 'other' | 'unknown'> = {
          'Male': 'male',
          'Female': 'female',
          'Other': 'other',
        };

        formData = {
          salutation: flatData.salutation || flatData.prefix || '',
          firstName: flatData.firstName || '',
          middleName: flatData.middleName || '',
          lastName: flatData.lastName || '',
          gender: genderMap[flatData.gender] || 'unknown',
          birthDate: flatData.dob ? flatData.dob.split('T')[0] : '',
          age: flatData.age?.toString() || (flatData.dob ? differenceInYears(new Date(), new Date(flatData.dob)).toString() : ''),
          phone: flatData.phone || '',
          email: flatData.email || '',
          facilityId: user?.selectedFacilityId?.toString() || form.getValues('facilityId'),
          addressLine: flatData.addressLine || '',
          city: flatData.city || 'Bhubaneswar',
          state: flatData.state || 'Odisha',
          postalCode: flatData.postalCode || '751024',
          country: flatData.country || 'India',
          maritalStatus: flatData.maritalStatus || '',
          bloodGroup: flatData.bloodGroup || '',
          payerName: flatData.payerName || '',
          payerId: flatData.payerId || '',
          payerType: flatData.payerType || '',
          primaryDoctor: flatData.primaryDoctor || '',
          referringDoctor: flatData.referringDoctor || '',
          insurancePolicyNumber: flatData.policyNumber || '',
          insuranceGroupNumber: flatData.groupNumber || '',
          insuranceExpiryDate: flatData.insuranceExpiry ? flatData.insuranceExpiry.split('T')[0] : '',

          identityProofs: flatData.identityProofs || [],
          emergencyContactName: flatData.emergencyContactName || '',
          emergencyContactPhone: flatData.emergencyContactPhone || '',
          parentName: flatData.parentName || '',
          spouseName: flatData.spouseName || '',
        };

        isUpdate = !!flatData._id;
        pId = flatData._id;
        regId = flatData.registrationId;

      } else {
        // Assume FHIR format (ExtendedPatientData)
        // This is what comes from Queue mapping or standard usage
        formData = {
          salutation: initialData?.name?.[0]?.prefix?.[0] || '',
          firstName: initialData?.name?.[0]?.given?.[0] || '',
          lastName: initialData?.name?.[0]?.family || '',
          middleName: initialData?.name?.[0]?.given?.[1] || '',
          gender: (initialData?.gender as 'male' | 'female' | 'other' | 'unknown') || 'unknown',
          birthDate: initialData?.birthDate ? new Date(initialData.birthDate).toISOString().split('T')[0] : '',
          age: initialData?.birthDate ? differenceInYears(new Date(), new Date(initialData.birthDate)).toString() : '',
          phone: initialData?.telecom?.find(t => t.system === 'phone')?.value || '',
          email: initialData?.telecom?.find(t => t.system === 'email')?.value || '',
          facilityId: user?.selectedFacilityId?.toString() || form.getValues('facilityId'),
          addressLine: initialData?.address?.[0]?.line?.[0] || '',
          city: initialData?.address?.[0]?.city || 'Bhubaneswar',
          state: initialData?.address?.[0]?.state || 'Odisha',
          postalCode: initialData?.address?.[0]?.postalCode || '751024',
          country: initialData?.address?.[0]?.country || 'India',
          maritalStatus: typeof initialData?.maritalStatus === 'string'
            ? initialData.maritalStatus
            : initialData?.maritalStatus?.text || '',
          bloodGroup: initialData?.bloodGroup || '',
          payerName: initialData?.payerName || '',
          payerId: (initialData as any)?.payerId || '',
          payerType: initialData?.payerType || '',
          primaryDoctor: initialData?.primaryDoctor || '',
          referringDoctor: initialData?.referringDoctor || '',
          insurancePolicyNumber: initialData?.insurancePolicyNumber || '',
          insuranceGroupNumber: initialData?.insuranceGroupNumber || '',
          insuranceExpiryDate: initialData?.insuranceExpiryDate ? new Date(initialData.insuranceExpiryDate).toISOString().split('T')[0] : '',

          identityProofs: initialData?.identityProofs || [],
          emergencyContactName: initialData?.emergencyContactName || '',
          emergencyContactPhone: initialData?.emergencyContactPhone || '',
          parentName: initialData?.parentName || '',
          spouseName: initialData?.spouseName || '',
        };

        isUpdate = !!initialData.id;
        pId = initialData.id || null;
        regId = (initialData as any).registrationId || null;
      }

      form.reset(formData);
      setOriginalFormData(formData);

      if (isUpdate) {
        setIsUpdateMode(true);
        setLoadedPatientId(pId);
        setLoadedPatientRegId(regId);
      } else {
        setIsUpdateMode(false);
        setLoadedPatientId(null);
        setLoadedPatientRegId(null);
      }
    } else {
      // initialData is null/undefined -> Reset to "New Registration" state

      const currentFacility = user?.facilities?.find(f => f.facilityId === user?.selectedFacilityId);

      form.reset({
        firstName: '',
        lastName: '',
        middleName: '',
        gender: 'unknown',
        birthDate: '',
        age: '',
        phone: '',
        email: '',
        facilityId: user?.selectedFacilityId?.toString() || '',
        addressLine: currentFacility?.addressLine || '',
        city: currentFacility?.city || 'Bhubaneswar',
        state: currentFacility?.state || 'Odisha',
        postalCode: currentFacility?.pinCode || '751024',
        country: currentFacility?.country || 'India',
        maritalStatus: '',
        bloodGroup: '',
        payerName: (() => {
          try {
            const stored = sessionStorage.getItem('defaultPayer');
            return stored ? JSON.parse(stored).payerName : '';
          } catch { return ''; }
        })(),
        payerId: (() => {
          try {
            const stored = sessionStorage.getItem('defaultPayer');
            return stored ? JSON.parse(stored).payerId : '';
          } catch { return ''; }
        })(),
        payerType: '',
        primaryDoctor: '',
        referringDoctor: '',
        insurancePolicyNumber: '',
        insuranceGroupNumber: '',
        insuranceExpiryDate: '',
        identityProofs: [],
        emergencyContactName: '',
        emergencyContactPhone: '',
        parentName: '',
        spouseName: '',
      });
      setOriginalFormData(null);
      setIsUpdateMode(false);
      setLoadedPatientId(null);
      setLoadedPatientRegId(null);
      setPhoto(null);
      setPhotoFile(null);
      setAttachments([]);
      setExistingAttachments([]);
      form.clearErrors();
    }
  }, [initialData, form, user]);

  // Generate diff of changed fields
  const getChangedFields = (currentData: FormData): Partial<PatientRegistrationRequest> => {
    if (!originalFormData) return {};

    const changes: any = {};
    const keys = Object.keys(currentData) as Array<keyof FormData>;

    keys.forEach(key => {
      if (currentData[key] !== originalFormData[key]) {
        const fieldMap: Record<string, string> = {
          insurancePolicyNumber: 'policyNumber',
          insuranceGroupNumber: 'groupNumber',
          insuranceExpiryDate: 'insuranceExpiry',
          birthDate: 'dob',
        };

        const apiKey = fieldMap[key] || key;

        if (key === 'gender') {
          const genderMap: Record<string, string> = {
            'male': 'Male',
            'female': 'Female',
            'other': 'Other',
            'unknown': 'Unknown',
          };
          changes[apiKey] = genderMap[currentData[key] as string] || 'Unknown';
        } else if (key === 'facilityId') {
          changes[apiKey] = parseInt(currentData[key] as string);
        } else if (key !== 'age') {
          changes[apiKey] = currentData[key];
        }
      }
    });

    return changes;
  };

  // Photo upload with drag and drop (compress images > 500KB automatically)
  const handlePhotoUpload = async (file: File) => {
    setIsPhotoProcessing(true);
    try {
      let processedFile = file;
      const isHeicLike =
        /heic|heif/i.test(file.type) ||
        /\.(heic|heif)$/i.test(file.name);

      // If file is greater than 500KB, attempt to compress it
      const MAX_BYTES = 500 * 1024;
      if (file.size > MAX_BYTES || isHeicLike) {
        try {
          const getCompressionOptions = (maxSizeMB: number, maxWidthOrHeight: number, initialQuality: number) => ({
            maxSizeMB,
            maxWidthOrHeight,
            useWebWorker: true,
            initialQuality,
            fileType: isHeicLike ? 'image/jpeg' : undefined,
          } as any);

          let compressedFile = await imageCompression(file, getCompressionOptions(0.45, 1024, 0.7));

          if (compressedFile && compressedFile.size > MAX_BYTES) {
            compressedFile = await imageCompression(
              compressedFile as File,
              getCompressionOptions(0.3, 900, 0.55)
            );
          }

          if (compressedFile && compressedFile.size > 0) {
            const useJpegName = compressedFile.type === 'image/jpeg' && !/\.jpe?g$/i.test(file.name);
            const nextName = useJpegName
              ? file.name.replace(/\.[^.]+$/, '') + '.jpg'
              : file.name;

            // Re-create file to preserve original name, as compression can result in 'blob' name
            processedFile = new File([compressedFile], nextName, {
              type: compressedFile.type,
              lastModified: new Date().getTime(),
            });
          }
        } catch (err) {
          // compression failed — show a toast but continue with original file
          toast({
            title: 'Compression Failed',
            description: 'Could not compress image automatically; using original file.',
            variant: 'destructive',
          });
        }
      }

      // If after compression file is still too large, reject
      if (processedFile.size > MAX_BYTES) {
        toast({
          title: 'File too large',
          description: 'Photo must be less than 500KB after optimization. Please retake or choose a smaller image.',
          variant: 'destructive',
        });
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const source = reader.result as string;
        const img = new Image();
        img.onload = () => {
          setCropSource(source);
          setCropFileName(processedFile.name || 'patient-photo.jpg');
          setCropImageSize({ width: img.naturalWidth, height: img.naturalHeight });
          setCropPreviewSize({ width: 0, height: 0 });
          setCropRect({ x: 0, y: 0, width: 0, height: 0 });
          setIsCropDialogOpen(true);
          setIsPhotoProcessing(false);
        };
        img.onerror = () => {
          setPhoto(source);
          setPhotoFile(processedFile);
          setIsPhotoProcessing(false);
        };
        img.src = source;
      };
      reader.readAsDataURL(processedFile);
    } catch (error) {
      toast({
        title: 'Upload Failed',
        description: 'Failed to process uploaded image',
        variant: 'destructive',
      });
      setIsPhotoProcessing(false);
    }
  };

  const handlePhotoInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) await handlePhotoUpload(file);
    // clear input so the same file can be re-selected later
    e.currentTarget.value = '';
  };

  const initializeCropRect = useCallback((previewWidth: number, previewHeight: number) => {
    if (!previewWidth || !previewHeight) return;

    const targetRatio = 3 / 4;
    const maxWidth = previewWidth * 0.7;
    const maxHeight = previewHeight * 0.8;
    let width = Math.min(maxWidth, maxHeight * targetRatio);
    let height = width / targetRatio;

    if (height > maxHeight) {
      height = maxHeight;
      width = height * targetRatio;
    }

    setCropRect({
      x: (previewWidth - width) / 2,
      y: (previewHeight - height) / 2,
      width,
      height,
    });
  }, []);

  const clampCropRect = useCallback((rect: { x: number; y: number; width: number; height: number }) => {
    const minWidth = 90;
    const minHeight = 120;
    const maxWidth = cropPreviewSize.width;
    const maxHeight = cropPreviewSize.height;

    let width = Math.max(minWidth, Math.min(rect.width, maxWidth));
    let height = Math.max(minHeight, Math.min(rect.height, maxHeight));
    let x = rect.x;
    let y = rect.y;

    if (x < 0) x = 0;
    if (y < 0) y = 0;
    if (x + width > maxWidth) x = maxWidth - width;
    if (y + height > maxHeight) y = maxHeight - height;

    return { x, y, width, height };
  }, [cropPreviewSize.height, cropPreviewSize.width]);

  const resetCropState = () => {
    setIsCropDialogOpen(false);
    setCropSource(null);
    setCropImageSize({ width: 0, height: 0 });
    setCropPreviewSize({ width: 0, height: 0 });
    setCropRect({ x: 0, y: 0, width: 0, height: 0 });
  };

  const handleApplyCrop = async () => {
    if (!cropSource || !cropImageSize.width || !cropImageSize.height || !cropPreviewSize.width || !cropPreviewSize.height) {
      resetCropState();
      return;
    }

    setIsPhotoProcessing(true);
    try {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Failed to load crop source'));
        image.src = cropSource;
      });

      const outputWidth = 450;
      const outputHeight = 600;
      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;

      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not create image canvas');
      const scaleX = cropImageSize.width / cropPreviewSize.width;
      const scaleY = cropImageSize.height / cropPreviewSize.height;
      const sx = cropRect.x * scaleX;
      const sy = cropRect.y * scaleY;
      const sw = cropRect.width * scaleX;
      const sh = cropRect.height * scaleY;

      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, outputWidth, outputHeight);
      context.drawImage(image, sx, sy, sw, sh, 0, 0, outputWidth, outputHeight);

      const croppedBlob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.88);
      });

      if (!croppedBlob) {
        throw new Error('Could not generate cropped image');
      }

      let finalFile = new File(
        [croppedBlob],
        cropFileName.replace(/\.[^.]+$/, '') + '.jpg',
        { type: 'image/jpeg', lastModified: Date.now() }
      );

      const MAX_BYTES = 500 * 1024;
      if (finalFile.size > MAX_BYTES) {
        const compressedFile = await imageCompression(finalFile, {
          maxSizeMB: 0.45,
          maxWidthOrHeight: 900,
          useWebWorker: true,
          initialQuality: 0.8,
          fileType: 'image/jpeg',
        } as any);

        finalFile = new File([compressedFile], finalFile.name, {
          type: compressedFile.type || 'image/jpeg',
          lastModified: Date.now(),
        });
      }

      if (finalFile.size > MAX_BYTES) {
        toast({
          title: 'File too large',
          description: 'Cropped photo must be less than 500KB. Please crop a bit tighter and try again.',
          variant: 'destructive',
        });
        return;
      }

      const finalReader = new FileReader();
      finalReader.onloadend = () => {
        setPhoto(finalReader.result as string);
        setPhotoFile(finalFile);
        resetCropState();
        setIsPhotoProcessing(false);
      };
      finalReader.readAsDataURL(finalFile);
    } catch (error) {
      console.error('Failed to crop image', error);
      toast({
        title: 'Crop Failed',
        description: 'Could not crop the photo. Please try again.',
        variant: 'destructive',
      });
      setIsPhotoProcessing(false);
    }
  };

  const beginCropInteraction = (
    event: React.PointerEvent<HTMLDivElement>,
    mode: 'drag' | 'resize'
  ) => {
    if (!cropRect.width || !cropRect.height) return;

    event.preventDefault();
    event.stopPropagation();
    cropInteractionRef.current = {
      mode,
      startX: event.clientX,
      startY: event.clientY,
      rect: cropRect,
    };
  };

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const interaction = cropInteractionRef.current;
      if (!interaction.mode || !cropPreviewSize.width || !cropPreviewSize.height) return;

      const dx = event.clientX - interaction.startX;
      const dy = event.clientY - interaction.startY;

      if (interaction.mode === 'drag') {
        setCropRect(clampCropRect({
          ...interaction.rect,
          x: interaction.rect.x + dx,
          y: interaction.rect.y + dy,
        }));
        return;
      }

      const targetRatio = 3 / 4;
      const minWidth = 90;
      const maxWidth = cropPreviewSize.width - interaction.rect.x;
      const maxHeight = cropPreviewSize.height - interaction.rect.y;
      let width = interaction.rect.width + dx;
      width = Math.max(minWidth, Math.min(width, maxWidth, maxHeight * targetRatio));
      const height = width / targetRatio;

      setCropRect(clampCropRect({
        x: interaction.rect.x,
        y: interaction.rect.y,
        width,
        height,
      }));
    };

    const handlePointerUp = () => {
      cropInteractionRef.current.mode = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [clampCropRect, cropPreviewSize.height, cropPreviewSize.width]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      // handle async upload, don't await to avoid blocking drop event
      void handlePhotoUpload(file);
    } else {
      toast({
        title: "Invalid file",
        description: "Please drop an image file",
        variant: "destructive",
      });
    }
  };

  const handleBirthDateChange = (date: string) => {
    if (date) {
      const selectedDate = new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Prevent future dates
      if (selectedDate > today) {
        form.setValue('birthDate', format(today, 'yyyy-MM-dd'));
        form.setValue('age', '0');
        return;
      }

      const age = differenceInYears(new Date(), selectedDate);
      form.setValue('age', Math.max(0, age).toString());
    }
  };

  // Split a full name into first, middle and last parts.
  const splitFullName = (value: string) => {
    if (!value) return null;
    const parts = value.trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return null;
    const first = parts[0];
    const last = parts[parts.length - 1];
    const middle = parts.length > 2 ? parts.slice(1, -1).join(' ') : '';
    return { first, middle, last };
  };

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cropImageRef = useRef<HTMLImageElement | null>(null);
  const cropInteractionRef = useRef<{
    mode: 'drag' | 'resize' | null;
    startX: number;
    startY: number;
    rect: { x: number; y: number; width: number; height: number };
  }>({
    mode: null,
    startX: 0,
    startY: 0,
    rect: { x: 0, y: 0, width: 0, height: 0 },
  });
  const hasCameraAccess =
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function';
  const isMobileLikeDevice =
    typeof navigator !== 'undefined' &&
    (
      /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
      (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches)
    );

  const openPhotoPicker = useCallback(() => {
    if (photoInputRef.current) {
      photoInputRef.current.click();
    }
  }, []);

  const stopCameraStream = useCallback(() => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
  }, []);

  const loadAvailableCameras = useCallback(async () => {
    if (!hasCameraAccess) {
      setAvailableCameras([]);
      return;
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices
        .filter((device) => device.kind === 'videoinput')
        .map((device, index) => ({
          id: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
        }));

      setAvailableCameras(cameras);
      if (!selectedCameraId && cameras.length > 0) {
        setSelectedCameraId(cameras[0].id);
      }
    } catch (error) {
      console.error('Failed to enumerate cameras', error);
      setAvailableCameras([]);
    }
  }, [hasCameraAccess, selectedCameraId]);

  const startCameraStream = useCallback(async () => {
    if (!hasCameraAccess) {
      setCameraError('Camera is not available on this device. Please choose a photo file instead.');
      return;
    }

    setIsStartingCamera(true);
    setCameraError(null);

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: selectedCameraId
            ? { deviceId: { exact: selectedCameraId } }
            : { facingMode: { ideal: 'user' } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      stopCameraStream();
      cameraStreamRef.current = stream;

      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        video.muted = true;
        video.playsInline = true;

        await new Promise<void>((resolve) => {
          if (video.readyState >= 1) {
            resolve();
            return;
          }

          const handleLoadedMetadata = () => {
            video.removeEventListener('loadedmetadata', handleLoadedMetadata);
            resolve();
          };

          video.addEventListener('loadedmetadata', handleLoadedMetadata);
        });

        await video.play();
      }

      const activeTrack = stream.getVideoTracks()[0];
      const activeDeviceId = activeTrack?.getSettings?.().deviceId;
      await loadAvailableCameras();
      if (activeDeviceId) {
        setSelectedCameraId(activeDeviceId);
      }
    } catch (error) {
      console.error('Failed to access desktop camera', error);
      setCameraError('Unable to access the camera. Check browser permissions or choose a file instead.');
    } finally {
      setIsStartingCamera(false);
    }
  }, [hasCameraAccess, loadAvailableCameras, selectedCameraId, stopCameraStream]);

  const handlePhotoAreaClick = () => {
    if (readOnly) return;

    if (!isMobileLikeDevice && hasCameraAccess) {
      setIsDesktopPhotoDialogOpen(true);
      return;
    }

    openPhotoPicker();
  };

  const handleOpenDesktopCamera = () => {
    setIsDesktopPhotoDialogOpen(false);
    void loadAvailableCameras();
    setIsDesktopCameraDialogOpen(true);
  };

  const handleCaptureDesktopPhoto = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      setCameraError('Camera preview is not ready yet. Please try again.');
      return;
    }

    if (!video.videoWidth || !video.videoHeight) {
      setCameraError('Camera preview is not ready yet. Please wait a moment and try again.');
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      setCameraError('Could not process the camera image. Please choose a file instead.');
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.92);
    });

    if (!blob) {
      setCameraError('Could not capture the photo. Please try again.');
      return;
    }

    const capturedFile = new File([blob], `patient-photo-${Date.now()}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });

    setIsDesktopCameraDialogOpen(false);
    await handlePhotoUpload(capturedFile);
  };

  useEffect(() => {
    if (!isDesktopCameraDialogOpen) {
      stopCameraStream();
      setCameraError(null);
      return;
    }

    void startCameraStream();

    return () => {
      stopCameraStream();
    };
  }, [isDesktopCameraDialogOpen, startCameraStream, stopCameraStream]);

  useEffect(() => {
    if (!isDesktopCameraDialogOpen || !selectedCameraId) return;
    void startCameraStream();
  }, [isDesktopCameraDialogOpen, selectedCameraId, startCameraStream]);

  const handleAgeChange = (age: string) => {
    if (age && !isNaN(Number(age))) {
      const ageNum = Number(age);
      // Prevent negative age
      if (ageNum < 0) {
        form.setValue('age', '0');
        form.setValue('birthDate', format(new Date(), 'yyyy-MM-dd'));
        return;
      }
      const birthDate = subYears(new Date(), ageNum);
      form.setValue('birthDate', format(birthDate, 'yyyy-MM-dd'));
    }
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setAttachments(prev => [...prev, ...files]);
  };



  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };



  const handleFormSubmit = async (data: FormData) => {
    setIsSubmitting(true);

    try {
      if (isUpdateMode && loadedPatientRegId) {
        // Confirm update
        setPendingFormData(data);
        setShowUpdateConfirm(true);
        setIsSubmitting(false); // Stop submitting state until confirmed
        return;
      }

      await executeRegistration(data);
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.response?.data?.message || error.message || "Failed to register patient",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmUpdate = async () => {
    if (!pendingFormData) return;
    setShowUpdateConfirm(false);
    setIsSubmitting(true);
    await executeUpdate(pendingFormData);
    setIsSubmitting(false);
    setPendingFormData(null);
  };

  const executeUpdate = async (data: FormData) => {
    try {
      // Update mode: send only changed fields, use registrationId
      const changes = getChangedFields(data);

      // Add file changes if exist
      if (photoFile) {
        (changes as any).profilePic = photoFile;
      } else if (!photo && ((initialData as any)?.profilePic || (initialData as any)?.photo?.length)) {
        // Profile picture was removed
        (changes as any).profilePic = "";
      }
      if (attachments.length > 0 || existingAttachments.length > 0) {
        // Send both new files (File objects) and existing attachments (FileAttachment objects)
        // Note: We strip the signedUrl property before sending back to API to avoid confusion, though API should ignore extra fields
        const cleanedExisting = existingAttachments.map(({ signedUrl, ...rest }) => rest);
        (changes as any).attachments = [...cleanedExisting, ...attachments];
      }

      if (data.identityProofs && data.identityProofs.length > 0) {
        (changes as any).identityProofs = data.identityProofs;
      }

      if (Object.keys(changes).length === 0) {
        toast({
          title: "No Changes",
          description: "No fields were modified",
        });
        return;
      }

      const response = await patientApi.updatePatientById(
        loadedPatientRegId!.toString(),
        parseInt(data.facilityId),
        changes,
        setRegistrationProgress
      );

      toast({
        title: "Success",
        description: response.message || "Patient updated successfully",
      });

      // Ensure we capture registrationId from response data if available, otherwise fallback
      const updatedRegistrationId = response.data?.registrationId?.toString() || loadedPatientRegId!.toString();

      const patient: Patient = {
        resourceType: 'Patient',
        id: updatedRegistrationId,
        identifier: [
          {
            system: 'http://hospital.example/mrn',
            value: updatedRegistrationId,
            use: 'official',
          }
        ],
        active: true,
        name: [
          {
            use: 'official',
            family: data.lastName,
            given: data.middleName ? [data.firstName, data.middleName] : [data.firstName],
          },
        ],
        telecom: [
          { system: 'phone', value: data.phone, use: 'mobile' },
          ...(data.email ? [{ system: 'email' as const, value: data.email, use: 'home' as const }] : []),
        ],
        gender: data.gender,
        birthDate: data.birthDate,
        address: [
          {
            use: 'home',
            line: [data.addressLine],
            city: data.city,
            state: data.state,
            postalCode: data.postalCode,
            country: data.country,
          },
        ],
        // Add extension for primary doctor so Book Appointment works correctly after update
        extension: [
          { url: 'primary-doctor', valueString: data.primaryDoctor }
        ]
      };

      // Prepare raw API data with correct format
      const rawApiData = {
        registrationId: updatedRegistrationId,
        firstName: data.firstName,
        lastName: data.lastName,
        middleName: data.middleName,
        dob: data.birthDate, // Already in yyyy-MM-dd format from form
        gender: data.gender === 'male' ? 'Male' : data.gender === 'female' ? 'Female' : 'Other',
        phone: data.phone,
        email: data.email,
        primaryDoctor: data.primaryDoctor,
        ...response.data // Include any other fields from API response
      };

      onSubmit(patient, true, rawApiData);
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.response?.data?.message || error.message || "Failed to update patient",
        variant: "destructive",
      });
    } finally {
      setRegistrationProgress(null);
    }
  };

  const executeRegistration = async (data: FormData) => {
    try {
      // Register mode: send all fields but remove empty keyss actual File objects for upload
      // Register mode: send all fields but remove empty keys
      const rawPayload = {
        salutation: data.salutation,
        firstName: data.firstName,
        middleName: data.middleName,
        lastName: data.lastName,
        dob: data.birthDate,
        gender: data.gender === 'male' ? 'Male' : data.gender === 'female' ? 'Female' : 'Other',
        phone: data.phone,
        email: data.email,
        facilityId: parseInt(data.facilityId),
        addressLine: data.addressLine,
        city: data.city,
        state: data.state,
        postalCode: data.postalCode,
        country: data.country,
        payerName: data.payerName,
        payerId: data.payerId,
        payerType: data.payerType,
        primaryDoctor: data.primaryDoctor,
        referringDoctor: data.referringDoctor,
        policyNumber: data.insurancePolicyNumber,
        groupNumber: data.insuranceGroupNumber,
        insuranceExpiry: data.insuranceExpiryDate,
        maritalStatus: data.maritalStatus,
        bloodGroup: data.bloodGroup,
        // age is visual only, derived from dob
        // pass real File objects so the API's upload helper can append them to FormData
        profilePic: photoFile || undefined,
        attachments: attachments.length > 0 ? attachments : undefined,

        identityProofs: data.identityProofs && data.identityProofs.length > 0 ? data.identityProofs : undefined,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        parentName: data.parentName,
        spouseName: data.spouseName,
      };

      // Filter out empty values
      const apiPayload = Object.entries(rawPayload).reduce((acc: any, [key, value]) => {
        if (value !== '' && value !== null && value !== undefined && !Number.isNaN(value)) {
          acc[key] = value;
        }
        return acc;
      }, {});

      const response = await patientApi.registerPatient(apiPayload as any, setRegistrationProgress);

      const patient: Patient = {
        resourceType: 'Patient',
        id: response.data.registrationId,
        identifier: [
          {
            system: 'http://hospital.example/mrn',
            value: response.data.registrationId,
            use: 'official',
          },
        ],
        active: true,
        name: [
          {
            use: 'official',
            family: data.lastName,
            given: data.middleName ? [data.firstName, data.middleName] : [data.firstName],
          },
        ],
        telecom: [
          { system: 'phone', value: data.phone, use: 'mobile' },
          ...(data.email ? [{ system: 'email' as const, value: data.email, use: 'home' as const }] : []),
        ],
        gender: data.gender,
        birthDate: data.birthDate,
        address: [
          {
            use: 'home',
            line: [data.addressLine],
            city: data.city,
            state: data.state,
            postalCode: data.postalCode,
            country: data.country,
          },
        ],
      };

      // Add photo if exists (parse data URL)
      if (photo) {
        const matches = photo.match(/^data:(.+);base64,(.+)$/);
        if (matches && matches.length === 3) {
          patient.photo = [{
            contentType: matches[1],
            data: matches[2]
          }];
        }
      }

      toast({
        title: "Success",
        description: response.message || "Patient registered successfully",
      });

      // Prepare raw API data with correct format
      const rawApiData = {
        registrationId: response.data.registrationId,
        firstName: data.firstName,
        lastName: data.lastName,
        middleName: data.middleName,
        dob: data.birthDate, // Already in yyyy-MM-dd format from form
        gender: data.gender === 'male' ? 'Male' : data.gender === 'female' ? 'Female' : 'Other',
        phone: data.phone,
        email: data.email,
        primaryDoctor: data.primaryDoctor,
        ...response.data // Include any other fields from API response
      };

      onSubmit(patient, false, rawApiData);
    } catch (error: any) {
      toast({
        title: "Registration Failed",
        description: error.response?.data?.message || error.message || "Failed to register patient",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* Loading Overlay */}
      {(isLoadingPatient || isDoctorsLoading || isPayersLoading || isInitialPhotoLoading) && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center rounded-lg">
          <Card className="w-[350px] shadow-lg border-primary/20">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                {t('patientRegistration.actions.initializing')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {isDoctorsLoading ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Check className="h-4 w-4 text-green-500" />}
                  <span className={cn("text-sm transition-colors", isDoctorsLoading ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {t('patientRegistration.actions.loadingDoctors')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {isPayersLoading ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <Check className="h-4 w-4 text-green-500" />}
                  <span className={cn("text-sm transition-colors", isPayersLoading ? "font-medium text-foreground" : "text-muted-foreground")}>
                    {t('patientRegistration.actions.loadingPayers')}
                  </span>
                </div>
                {isLoadingPatient && (
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      {t('patientRegistration.actions.loadingPatient')}
                    </span>
                  </div>
                )}
                {isInitialPhotoLoading && (
                  <div className="flex items-center gap-3">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span className="text-sm font-medium text-foreground">
                      {t('patientRegistration.actions.loadingPhoto')}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      <div className="space-y-4 relative">
        <Form {...form}>
          <form id="patient-registration-form" onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <fieldset className="space-y-4 group-disabled:opacity-90">
              {/* Personal Information */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle>{t('patientRegistration.form.personalInformation')}</CardTitle>
                  <div className="flex items-center gap-2">
                    {readOnly && registrationId && (
                      <VisitHistory registrationId={registrationId} />
                    )}

                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  {/* Profile photo column — 20% (md) / full width on mobile (comes first) */}
                  <div className="md:col-span-1 order-first md:order-none">
                    <div
                      className={`rounded-lg border p-3 transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-muted'
                        } ${readOnly ? '' : 'cursor-pointer'}`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={!readOnly ? handleDrop : undefined}
                      onClick={handlePhotoAreaClick}
                    >
                      {isPhotoProcessing ? (
                        <div className="w-full h-56 border-2 border-dashed rounded-lg flex flex-col items-center justify-center bg-muted">
                          <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
                          <span className="text-xs text-muted-foreground">Compressing...</span>
                        </div>
                      ) : photo ? (
                        <div className="relative w-full">
                          <img src={photo} alt="Patient" className="w-full h-56 rounded-lg object-cover" />
                          {!readOnly && (
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              className="absolute -top-2 -right-2 h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPhoto(null);
                                setPhotoFile(null);
                                if (photoInputRef.current) photoInputRef.current.value = '';
                              }}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      ) : (
                        <div className="w-full h-56 border-2 border-dashed rounded-lg flex flex-col items-center justify-center bg-muted px-4 text-center">
                          <Upload className="h-6 w-6 text-muted-foreground" />
                          {!readOnly && (
                            <span className="mt-3 text-xs text-muted-foreground">
                              {isMobileLikeDevice
                                ? 'Tap to add a photo from camera, library, or files'
                                : hasCameraAccess
                                  ? 'Click to use your camera or choose a file'
                                  : 'Click to choose a photo file'}
                            </span>
                          )}
                        </div>
                      )}
                      {!readOnly && (
                        <Input
                          id="photo"
                          ref={photoInputRef}
                          type="file"
                          accept="image/*,.heic,.heif"
                          onChange={(e) => handlePhotoInputChange(e)}
                          className="hidden"
                        />
                      )}
                    </div>
                  </div>

                  {/* Right side — 80%: the form fields */}
                  <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(loadedPatientRegId || registrationId) && (
                      <div className="md:col-span-3">
                        <Label className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">{t('patientRegistration.form.uhid')}: {loadedPatientRegId || registrationId}</Label>
                      </div>
                    )}

                    {readOnly ? (
                      <div className="md:col-span-3">
                        <Label>{t('patientRegistration.form.name')}</Label>
                        <ReadOnlyField
                          value={[
                            form.getValues('salutation'),
                            form.getValues('firstName'),
                            form.getValues('middleName'),
                            form.getValues('lastName')
                          ].filter(Boolean).join(' ')}
                        />
                      </div>
                    ) : (
                      <>
                        <FormField
                          control={form.control}
                          name="salutation"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.salutation')} <span className="text-red-500">*</span></FormLabel>
                              <Select
                                onValueChange={(val) => {
                                  field.onChange(val);
                                  if (val === 'Mr.') {
                                    form.setValue('gender', 'male');
                                  } else if (val === 'Mrs.' || val === 'Ms.') {
                                    form.setValue('gender', 'female');
                                  }
                                }}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger className="bg-yellow-50">
                                    <SelectValue placeholder={t('patientRegistration.form.select')} />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="Mr.">Mr.</SelectItem>
                                  <SelectItem value="Mrs.">Mrs.</SelectItem>
                                  <SelectItem value="Ms.">Ms.</SelectItem>
                                  <SelectItem value="Dr.">Dr.</SelectItem>
                                  <SelectItem value="Prof.">Prof.</SelectItem>
                                  <SelectItem value="Rev.">Rev.</SelectItem>
                                  <SelectItem value="Mx.">Mx.</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="firstName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.firstName')} <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                    field.onChange(e);
                                  }}
                                  onBlur={(e: React.FocusEvent<HTMLInputElement>) => {
                                    field.onBlur();
                                    const res = splitFullName(e.target.value);
                                    if (res) {
                                      form.setValue('firstName', res.first);
                                      form.setValue('middleName', res.middle);
                                      form.setValue('lastName', res.last);
                                    }
                                  }}
                                  onPaste={(e: React.ClipboardEvent<HTMLInputElement>) => {
                                    const pasted = e.clipboardData?.getData('text') || '';
                                    const res = splitFullName(pasted);
                                    if (res) {
                                      setTimeout(() => {
                                        form.setValue('firstName', res.first);
                                        form.setValue('middleName', res.middle);
                                        form.setValue('lastName', res.last);
                                      }, 0);
                                    }
                                  }}
                                  className="bg-yellow-50"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="middleName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.middleName')}</FormLabel>
                              <FormControl>
                                <Input {...field} className="bg-yellow-50" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="lastName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.lastName')} <span className="text-red-500">*</span></FormLabel>
                              <FormControl>
                                <Input {...field} className="bg-yellow-50" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </>
                    )}
                    <FormField
                      control={form.control}
                      name="gender"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.gender')} <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? (
                            <ReadOnlyField
                              value={
                                field.value
                                  ? field.value.charAt(0).toUpperCase() + field.value.slice(1)
                                  : '-'
                              }
                            />
                          ) : (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-yellow-50">
                                  <SelectValue placeholder={t('patientRegistration.form.selectGender')} />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="male">Male</SelectItem>
                                <SelectItem value="female">Female</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="birthDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.dob')} <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? (
                            <ReadOnlyField
                              value={(() => {
                                if (!field.value) return '';
                                const date = new Date(field.value);
                                return !isNaN(date.getTime()) ? format(date, 'dd MMM yyyy') : field.value;
                              })()}
                            />
                          ) : (
                            <FormControl>
                              <div className="w-full">
                                <SmartDatePicker
                                  date={field.value ? new Date(field.value) : undefined}
                                  onSelect={(date) => {
                                    if (date) {
                                      const dateStr = format(date, 'yyyy-MM-dd');
                                      field.onChange(dateStr);
                                      handleBirthDateChange(dateStr);
                                    }
                                  }}
                                  disabledDays={{ after: new Date() }}
                                  fromYear={1900}
                                  toYear={new Date().getFullYear()}
                                  label={t('patientRegistration.form.pickDate')}
                                />
                              </div>
                            </FormControl>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="age"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.age')} <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? (
                            <ReadOnlyField
                              value={
                                watchedBirthDate
                                  ? `${field.value} (${getDetailedAge(watchedBirthDate)})`
                                  : field.value
                              }
                            />
                          ) : (
                            <>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  min="0"
                                  max="150"
                                  onChange={(e) => {
                                    field.onChange(e);
                                    handleAgeChange(e.target.value);
                                  }}
                                  className="bg-yellow-50"
                                />
                              </FormControl>
                              {watchedBirthDate && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {getDetailedAge(watchedBirthDate)}
                                </p>
                              )}
                            </>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="maritalStatus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.maritalStatus')}</FormLabel>
                          {readOnly ? (
                            <ReadOnlyField value={field.value} />
                          ) : (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder={t('patientRegistration.form.selectStatus')} />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="Single">Single</SelectItem>
                                <SelectItem value="Married">Married</SelectItem>
                                <SelectItem value="Divorced">Divorced</SelectItem>
                                <SelectItem value="Widowed">Widowed</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="bloodGroup"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.bloodGroup')}</FormLabel>
                          {readOnly ? (
                            <ReadOnlyField value={field.value} />
                          ) : (
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder={t('patientRegistration.form.selectBloodGroup')} />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="A+">A+</SelectItem>
                                <SelectItem value="A-">A-</SelectItem>
                                <SelectItem value="B+">B+</SelectItem>
                                <SelectItem value="B-">B-</SelectItem>
                                <SelectItem value="AB+">AB+</SelectItem>
                                <SelectItem value="AB-">AB-</SelectItem>
                                <SelectItem value="O+">O+</SelectItem>
                                <SelectItem value="O-">O-</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Parent/Guardian Name - Show for Minors (Under 18) */}
                    {(() => {
                      const val = form.getValues('birthDate');
                      // Check if age < 18 or explicitly 0
                      const isMinor = (watchedAge && parseInt(watchedAge) < 18) ||
                        (val && differenceInYears(new Date(), new Date(val)) < 18);

                      if (isMinor) {
                        return (
                          <FormField
                            control={form.control}
                            name="parentName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>{t('patientRegistration.form.parentName')}</FormLabel>
                                {readOnly ? (
                                  <ReadOnlyField value={field.value} />
                                ) : (
                                  <FormControl>
                                    <Input {...field} placeholder="Parent or Guardian Name" className="bg-yellow-50" />
                                  </FormControl>
                                )}
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        );
                      }
                      return null;
                    })()}

                    {/* Spouse Name - Show if Married */}
                    {watchedMaritalStatus === 'Married' && (
                      <FormField
                        control={form.control}
                        name="spouseName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>{t('patientRegistration.form.spouseName')}</FormLabel>
                            {readOnly ? (
                              <ReadOnlyField value={field.value} />
                            ) : (
                              <FormControl>
                                <Input {...field} placeholder="Spouse Name" className="bg-yellow-50" />
                              </FormControl>
                            )}
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.contactInformation')}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.phone')} <span className="text-red-500">*</span></FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} placeholder="+1234567890" className="bg-yellow-50" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.email')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} type="email" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                    <div className="md:col-span-2">
                      <Label className="text-sm font-semibold text-muted-foreground">{t('patientRegistration.form.emergencyContact')}</Label>
                    </div>
                    <FormField
                      control={form.control}
                      name="emergencyContactName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.contactName')}</FormLabel>
                          {readOnly ? (
                            <ReadOnlyField value={field.value} />
                          ) : (
                            <FormControl>
                              <Input {...field} placeholder={t('patientRegistration.form.contactPersonName')} />
                            </FormControl>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="emergencyContactPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.contactPhone')}</FormLabel>
                          {readOnly ? (
                            <ReadOnlyField value={field.value} />
                          ) : (
                            <FormControl>
                              <Input {...field} placeholder={t('patientRegistration.form.emergencyPhone')} />
                            </FormControl>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Address */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.addressInformation')}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <FormField
                      control={form.control}
                      name="addressLine"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.address')} <span className="text-red-500">*</span></FormLabel>
                          {readOnly ? (
                            <ReadOnlyField value={field.value} />
                          ) : (
                            <FormControl>
                              <Textarea {...field} rows={2} className="bg-yellow-50" />
                            </FormControl>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.city')} <span className="text-red-500">*</span></FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} placeholder={t('patientRegistration.form.enterCity')} className="bg-yellow-50" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.state')} <span className="text-red-500">*</span></FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} className="bg-yellow-50" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="postalCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.postalCode')} <span className="text-red-500">*</span></FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} className="bg-yellow-50" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="country"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.country')} <span className="text-red-500">*</span></FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} className="bg-yellow-50" />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Insurance Details */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.insuranceInformation')}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="payerName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.payer')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <Select
                            onValueChange={(val) => {
                              field.onChange(val);
                              // Find and set payerId based on the selected payerName
                              const selectedPayer = payers.find(p => p.payerName === val);
                              if (selectedPayer) {
                                form.setValue('payerId', selectedPayer.payerId);
                                // Also try to set generic payer type if meaningful, but it might be better to let user select
                                // form.setValue('payerType', selectedPayer.payerType); 
                              }
                            }}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('patientRegistration.form.selectPayer')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {payers.map((payer) => (
                                <SelectItem key={payer.payerId} value={payer.payerName}>
                                  {payer.payerName}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {/* Hidden PayerId Field */}
                  <FormField
                    control={form.control}
                    name="payerId"
                    render={({ field }) => (
                      <input type="hidden" {...field} />
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="payerType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.payerType')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder={t('patientRegistration.form.selectPayerType')} />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value={PayerType.SELF_PAY}>Self Pay</SelectItem>
                              <SelectItem value={PayerType.INSURANCE}>Insurance</SelectItem>
                              <SelectItem value={PayerType.GOVERNMENT}>Government</SelectItem>
                              <SelectItem value={PayerType.CORPORATE}>Corporate</SelectItem>
                              <SelectItem value={PayerType.TPA}>TPA</SelectItem>
                              <SelectItem value={PayerType.NGO}>NGO</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="insurancePolicyNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.policyNumber')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="insuranceGroupNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.groupNumber')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <FormControl>
                            <Input {...field} />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="insuranceExpiryDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('patientRegistration.form.expiryDate')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField
                            value={(() => {
                              if (!field.value) return '';
                              const date = new Date(field.value);
                              return !isNaN(date.getTime()) ? format(date, 'dd MMM yyyy') : field.value;
                            })()}
                          />
                        ) : (
                          <FormControl>
                            <SmartDatePicker
                              date={field.value ? new Date(field.value) : undefined}
                              onSelect={(date) => {
                                if (date) {
                                  field.onChange(format(date, 'yyyy-MM-dd'));
                                }
                              }}
                              fromYear={new Date().getFullYear() - 5}
                              toYear={new Date().getFullYear() + 20}
                              label={t('patientRegistration.form.pickExpiryDate')}
                            />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Doctor Information */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.otherInformation')}</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="primaryDoctor"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>{t('patientRegistration.form.primaryDoctor')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <DoctorSelect
                            value={field.value}
                            onChange={field.onChange}
                            doctors={doctors}
                            placeholder={t('patientRegistration.form.searchDoctor')}
                          />
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="referringDoctor"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>{t('patientRegistration.form.referringDoctor')}</FormLabel>
                        {readOnly ? (
                          <ReadOnlyField value={field.value} />
                        ) : (
                          <DoctorSelect
                            value={field.value}
                            onChange={field.onChange}
                            doctors={doctors}
                            placeholder={t('patientRegistration.form.searchDoctor')}
                          />
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Identity Proofs */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.identityProof')}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {identityFields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end border p-4 rounded-md bg-muted/20 relative">
                      {/* Remove Button */}
                      {!readOnly && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 h-6 w-6 text-destructive hover:text-destructive/90"
                          onClick={() => removeIdentity(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}

                      {/* Proof Type */}
                      <div className="md:col-span-3">
                        <FormField
                          control={form.control}
                          name={`identityProofs.${index}.proofType`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.proofType')} <span className="text-red-500">*</span></FormLabel>
                              {readOnly ? (
                                <ReadOnlyField value={field.value} />
                              ) : (
                                <Select
                                  onValueChange={(val) => {
                                    field.onChange(val);
                                    // Reset ID Document when Proof Type changes
                                    form.setValue(`identityProofs.${index}.idDocument`, '');
                                  }}
                                  value={field.value}
                                >
                                  <FormControl>
                                    <SelectTrigger className="bg-yellow-50">
                                      <SelectValue placeholder={t('patientRegistration.form.select')} />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    <SelectItem value="Identity Proof">Identity Proof</SelectItem>
                                    <SelectItem value="Address Proof">Address Proof</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                  </SelectContent>
                                </Select>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* ID Document */}
                      <div className="md:col-span-3">
                        <FormField
                          control={form.control}
                          name={`identityProofs.${index}.idDocument`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.idDocument')} <span className="text-red-500">*</span></FormLabel>
                              {readOnly ? (
                                <ReadOnlyField value={field.value} />
                              ) : (
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                  disabled={!watchedIdentityItems?.[index]?.proofType}
                                >
                                  <FormControl>
                                    <SelectTrigger className="bg-yellow-50">
                                      <SelectValue placeholder={watchedIdentityItems?.[index]?.proofType ? t('patientRegistration.form.selectID') : t('patientRegistration.form.searchProofType')} />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {(PROOF_TYPE_DOCUMENTS[watchedIdentityItems?.[index]?.proofType] || []).map((doc) => (
                                      <SelectItem key={doc} value={doc}>
                                        {doc}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* ID Number */}
                      <div className="md:col-span-3">
                        <FormField
                          control={form.control}
                          name={`identityProofs.${index}.idNumber`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>{t('patientRegistration.form.idNumber')} <span className="text-red-500">*</span></FormLabel>
                              {readOnly ? (
                                <ReadOnlyField value={field.value} />
                              ) : (
                                <FormControl>
                                  <Input {...field} placeholder={t('patientRegistration.form.idNumber')} className="bg-yellow-50" />
                                </FormControl>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Attachment */}
                      <div className="md:col-span-3">
                        <FormItem>
                          <FormLabel>{t('patientRegistration.form.fileAttachments')}</FormLabel>
                          {readOnly ? (
                            <div className="flex items-center gap-2">
                              {(() => {
                                const attachment = watchedIdentityItems?.[index]?.attachment;
                                const isStringUrl = typeof attachment === 'string';
                                const isAttachmentObj = typeof attachment === 'object' && attachment !== null && 'url' in attachment;

                                // Resolve URL: if it's a string key, check our signed URLs map
                                let url = null;
                                if (isStringUrl) {
                                  url = identitySignedUrls[attachment] || attachment;
                                  // If the attachment string looks like a URL (http/https), use it directly
                                  if (attachment.startsWith('http')) {
                                    url = attachment;
                                  }
                                } else if (isAttachmentObj) {
                                  url = (attachment as any).url;
                                }

                                if (url) {
                                  return (
                                    <a
                                      href={url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                                    >
                                      <FileText className="h-3 w-3" />
                                      View File
                                    </a>
                                  );
                                }

                                return <span className="text-sm text-muted-foreground">No file</span>;
                              })()}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {(() => {
                                const attachment = watchedIdentityItems?.[index]?.attachment;

                                if (attachment instanceof File) {
                                  return (
                                    <div className="text-xs truncate max-w-[150px] p-2 bg-muted rounded">
                                      {attachment.name}
                                    </div>
                                  );
                                }

                                // Resolve URL for existing attachments in edit mode
                                let url = null;
                                if (typeof attachment === 'string') {
                                  url = identitySignedUrls[attachment] || attachment;
                                  if (attachment.startsWith('http')) url = attachment;
                                } else if ((attachment as any)?.url) {
                                  url = (attachment as any).url;
                                }

                                if (url) {
                                  return (
                                    <a
                                      href={url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-xs truncate max-w-[150px] p-2 bg-muted rounded hover:bg-muted/80 text-blue-600 flex items-center gap-1"
                                    >
                                      <FileText className="h-3 w-3" />
                                      View Existing
                                    </a>
                                  );
                                }

                                return null;
                              })()}

                              <div className="relative">
                                <Input
                                  type="file"
                                  className="hidden"
                                  id={`identity-file-${index}`}
                                  accept="image/*,.pdf"
                                  onChange={(e) => {
                                    if (e.target.files?.[0]) {
                                      form.setValue(`identityProofs.${index}.attachment`, e.target.files[0]);
                                    }
                                  }}

                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => document.getElementById(`identity-file-${index}`)?.click()}
                                >
                                  <Upload className="h-4 w-4 mr-2" />
                                  {t('patientRegistration.form.upload')}
                                </Button>
                              </div>
                            </div>
                          )}
                        </FormItem>
                      </div>
                    </div>
                  ))}

                  {!readOnly && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => appendIdentity({ proofType: '', idDocument: '', idNumber: '', attachment: undefined })}
                      className="mt-2"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      {t('patientRegistration.form.addIdentityProof')}
                    </Button>
                  )}
                </CardContent>
              </Card>

              {/* Attachments */}
              <Card>
                <CardHeader>
                  <CardTitle>{t('patientRegistration.form.documents')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {/* Attachments */}
                    {!readOnly && (
                      <div>
                        <Label htmlFor="attachments" className="cursor-pointer">
                          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                            <Upload className="h-4 w-4" />
                            {t('patientRegistration.form.uploadFiles')}
                          </div>
                        </Label>
                        <Input
                          id="attachments"
                          type="file"
                          multiple
                          accept="image/*,application/pdf"
                          onChange={handleAttachmentUpload}
                          className="cursor-pointer"
                        />
                      </div>
                    )}
                    {(existingAttachments.length > 0 || attachments.length > 0) && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium">Uploaded Files:</p>

                        {/* Existing Attachments */}
                        {existingAttachments.map((file, index) => (
                          <div key={`existing-${index}`} className="flex items-center justify-between p-2 border rounded text-sm bg-muted/30">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileText className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                              {file.signedUrl ? (
                                <a
                                  href={file.signedUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="truncate text-blue-600 hover:underline"
                                >
                                  {file.filename}
                                </a>
                              ) : (
                                <span className="truncate">{file.filename}</span>
                              )}
                              <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(2)} KB)</span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setExistingAttachments(prev => prev.filter((_, i) => i !== index));
                              }}
                              className={readOnly ? "hidden" : ""}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}

                        {/* New Attachments */}
                        {attachments.map((file, index) => (
                          <div key={`new-${index}`} className="flex items-center justify-between p-2 border rounded text-sm">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <Upload className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                              <span className="truncate">{file.name}</span>
                              <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(2)} KB)</span>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeAttachment(index)}
                              // Hide delete button in readOnly mode
                              className={readOnly ? "hidden" : ""}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

            </fieldset>

            <div className="flex items-center justify-end gap-2 mt-8 pt-6 border-t">
              {readOnly ? (
                <>
                  {onNewRegistration && (
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      onClick={(e) => {
                        e.preventDefault();
                        onNewRegistration();
                      }}
                    >
                      <UserPlus className="mr-2 h-4 w-4" />
                      {t('patientRegistration.actions.new')}
                    </Button>
                  )}
                  {onEdit && (
                    <Button
                      type="button"
                      size="default"
                      onClick={(e) => {
                        e.preventDefault();
                        onEdit();
                      }}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      {t('patientRegistration.actions.edit')}
                    </Button>
                  )}
                </>
              ) : (
                <>
                  {isUpdateMode && onCancelUpdate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="default"
                      onClick={(e) => {
                        e.preventDefault();
                        onCancelUpdate();
                      }}
                    >
                      {t('patientRegistration.actions.cancel')}
                    </Button>
                  )}
                  <Button type="submit" size="default" disabled={isSubmitting || isPhotoProcessing}>
                    {(isSubmitting || isPhotoProcessing) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isPhotoProcessing
                      ? t('patientRegistration.actions.processing')
                      : isSubmitting
                        ? (isUpdateMode ? t('patientRegistration.actions.updating') : t('patientRegistration.actions.registering'))
                        : (isUpdateMode ? t('patientRegistration.actions.update') : t('patientRegistration.actions.register'))
                    }
                  </Button>
                </>
              )}
            </div>
          </form>
        </Form>
      </div >
      <Dialog open={isDesktopPhotoDialogOpen} onOpenChange={setIsDesktopPhotoDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Patient Photo</DialogTitle>
            <DialogDescription>
              Use your laptop or desktop camera, or choose an existing image file.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <Button type="button" className="w-full" onClick={handleOpenDesktopCamera}>
              <Camera className="h-4 w-4 mr-2" />
              Use Camera
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setIsDesktopPhotoDialogOpen(false);
                window.setTimeout(() => {
                  openPhotoPicker();
                }, 0);
              }}
            >
              <Upload className="h-4 w-4 mr-2" />
              Choose File
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={isDesktopCameraDialogOpen} onOpenChange={setIsDesktopCameraDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Capture Patient Photo</DialogTitle>
            <DialogDescription>
              Allow camera access in your browser, position the patient in frame, and capture the image.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {availableCameras.length > 1 && (
              <div className="space-y-2">
                <Label>Select Camera</Label>
                <Select value={selectedCameraId} onValueChange={setSelectedCameraId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a camera" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCameras.map((camera) => (
                      <SelectItem key={camera.id} value={camera.id}>
                        {camera.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="overflow-hidden rounded-lg border bg-muted">
              {isStartingCamera ? (
                <div className="flex h-72 items-center justify-center">
                  <div className="text-center text-sm text-muted-foreground">
                    <Loader2 className="mx-auto mb-2 h-6 w-6 animate-spin text-primary" />
                    Starting camera...
                  </div>
                </div>
              ) : cameraError ? (
                <div className="flex h-72 items-center justify-center px-6 text-center text-sm text-muted-foreground">
                  {cameraError}
                </div>
              ) : (
                <video ref={videoRef} className="h-72 w-full bg-black object-contain" autoPlay playsInline muted />
              )}
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsDesktopCameraDialogOpen(false);
                window.setTimeout(() => {
                  openPhotoPicker();
                }, 0);
              }}
            >
              <Upload className="h-4 w-4 mr-2" />
              Choose File Instead
            </Button>
            <Button type="button" variant="outline" onClick={() => void startCameraStream()} disabled={isStartingCamera}>
              Retry Camera
            </Button>
            <Button type="button" onClick={() => void handleCaptureDesktopPhoto()} disabled={isStartingCamera || !!cameraError}>
              <Camera className="h-4 w-4 mr-2" />
              Capture Photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={isCropDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            resetCropState();
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crop Patient Photo</DialogTitle>
            <DialogDescription>
              Drag the passport-size box over the full photo and resize it using the corner handle before saving.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex justify-center">
              <div className="max-h-[70vh] overflow-auto rounded-lg border bg-muted p-3">
                <div className="relative inline-block">
                  {cropSource && (
                    <>
                      <img
                        ref={cropImageRef}
                        src={cropSource}
                        alt="Crop source"
                        className="block max-h-[60vh] w-auto max-w-full rounded-md select-none"
                        onLoad={(event) => {
                          const image = event.currentTarget;
                          const previewWidth = image.clientWidth;
                          const previewHeight = image.clientHeight;
                          setCropPreviewSize({ width: previewWidth, height: previewHeight });
                          initializeCropRect(previewWidth, previewHeight);
                        }}
                      />
                      {cropRect.width > 0 && cropRect.height > 0 && (
                        <div
                          className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                          style={{
                            left: cropRect.x,
                            top: cropRect.y,
                            width: cropRect.width,
                            height: cropRect.height,
                          }}
                          onPointerDown={(event) => beginCropInteraction(event, 'drag')}
                        >
                          <div className="pointer-events-none absolute inset-0 border border-white/50" />
                          <div
                            className="absolute bottom-0 right-0 h-5 w-5 translate-x-1/2 translate-y-1/2 cursor-se-resize rounded-full border-2 border-white bg-primary"
                            onPointerDown={(event) => beginCropInteraction(event, 'resize')}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Drag the selection box to reposition it. Drag the bottom-right handle to resize while keeping the passport ratio.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={resetCropState}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void handleApplyCrop()} disabled={isPhotoProcessing}>
              {isPhotoProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Apply Crop
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={showUpdateConfirm} onOpenChange={setShowUpdateConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Patient Details</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update the patient details? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setShowUpdateConfirm(false);
              setPendingFormData(null);
            }}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmUpdate}>Update</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {registrationProgress && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
          <div className="flex flex-col items-center space-y-4 p-6 bg-card rounded-lg shadow-lg border animate-in fade-in zoom-in duration-300">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <div className="space-y-2 text-center">
              <h3 className="text-lg font-semibold">Processing</h3>
              <p className="text-sm text-muted-foreground">{registrationProgress}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function DoctorSelect({
  value,
  onChange,
  doctors,
  placeholder
}: {
  value?: string;
  onChange: (val: string) => void;
  doctors: { id: string; name: string }[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <FormControl>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn(
              "w-full justify-between font-normal",
              !value && "text-muted-foreground"
            )}
          >
            {value || placeholder}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </FormControl>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Search doctor..."
            onValueChange={(search) => setInputValue(search)}
          />
          <CommandList>
            <CommandEmpty>
              <div className="p-2">
                <p className="text-sm text-muted-foreground mb-2">No doctor found.</p>
                {/* Allow manual entry if no match or just want to type */}
                {inputValue && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => {
                      onChange(inputValue);
                      setOpen(false);
                    }}
                  >
                    <Check className="mr-2 h-4 w-4 opacity-0" />
                    Use "{inputValue}"
                  </Button>
                )}
              </div>
            </CommandEmpty>
            <CommandGroup>
              {doctors.map((doctor) => (
                <CommandItem
                  key={doctor.id}
                  value={doctor.name}
                  onSelect={(currentValue) => {
                    // On selection, we set the name
                    onChange(currentValue === value ? "" : currentValue);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      value === doctor.name ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {doctor.name}
                </CommandItem>
              ))}
              {/* Also show the manual option always at the bottom if creating new */}
              {inputValue && !doctors.some(d => d.name.toLowerCase() === inputValue.toLowerCase()) && (
                <CommandItem
                  value={inputValue}
                  onSelect={() => {
                    onChange(inputValue);
                    setOpen(false);
                  }}
                >
                  <Check className="mr-2 h-4 w-4 opacity-0" />
                  Use custom: "{inputValue}"
                </CommandItem>
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
