import { useState, useEffect } from 'react';
import { emrApi } from '@/api/modules/emr';
import { EMRPatientDemographics } from '@/types/emr';
import { toast } from '@/hooks/use-toast';

export function usePatientDemographics(idParam?: string) {
    const [patient, setPatient] = useState<EMRPatientDemographics | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        // If no ID provided, do nothing or reset
        if (!idParam) {
            setPatient(null);
            return;
        }

        const fetchPatient = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await emrApi.getPatientById(idParam);

                // Calculate age if not present but DOB is
                if (data.dob && (data.age === undefined || data.age === null)) {
                    const birthDate = new Date(data.dob);
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const m = today.getMonth() - birthDate.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                    }
                    data.age = age;
                }

                // Compute full name if not present, including salutation if available
                if (!data.fullName) {
                    const parts = [
                        data.firstName,
                        data.middleName,
                        data.lastName
                    ].filter(Boolean); // Filter out any null/undefined/empty strings
                    data.fullName = parts.join(' ');
                }

                setPatient(data);
            } catch (err: any) {
                console.error('Failed to fetch patient demographics:', err);
                setError(err);
                toast({
                    title: "Error fetching patient details",
                    description: err.message || "Could not load patient demographics",
                    variant: "destructive"
                });
            } finally {
                setLoading(false);
            }
        };

        fetchPatient();
    }, [idParam]);

    return { patient, loading, error };
}
