import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useTranslation } from 'react-i18next';
import { Activity } from 'lucide-react';
import { VitalSign } from '@/types/emr';

interface VitalsHistoryCardProps {
    vitals: VitalSign[];
}

// Helper to find a vital by name
const getVital = (vitals: VitalSign[], name: string) => vitals.find(v => v.name === name);

// Helper for color coding
const getVitalColor = (name: string, value: number, unit: string) => {
    if (isNaN(value)) return 'text-foreground';

    switch (name) {
        case 'BP Systolic':
            if (value < 90) return 'text-orange-500'; // Low
            if (value <= 120) return 'text-foreground'; // Normal
            if (value < 140) return 'text-yellow-600'; // Elevated/Stage 1
            return 'text-red-600'; // Stage 2+

        case 'BP Diastolic':
            if (value < 60) return 'text-orange-500';
            if (value <= 80) return 'text-foreground';
            if (value < 90) return 'text-yellow-600';
            return 'text-red-600';

        case 'Heart Rate': // bpm
            if (value < 50) return 'text-red-600';
            if (value < 60) return 'text-yellow-600';
            if (value <= 100) return 'text-foreground';
            if (value <= 120) return 'text-yellow-600';
            return 'text-red-600';

        case 'SpO2': // %
            if (value >= 95) return 'text-foreground';
            if (value >= 90) return 'text-yellow-600';
            return 'text-red-600';

        case 'Temperature':
            // Convert F to C for check
            const tempC = unit === '°F' || unit === 'F' ? (value - 32) * 5 / 9 : value;
            if (tempC < 35) return 'text-red-600';
            if (tempC < 36.1) return 'text-yellow-600';
            if (tempC <= 37.5) return 'text-foreground';
            if (tempC <= 38.3) return 'text-yellow-600';
            return 'text-red-600';

        case 'Respiratory Rate':
            if (value < 12) return 'text-yellow-600';
            if (value <= 20) return 'text-foreground';
            if (value <= 24) return 'text-yellow-600';
            return 'text-red-600';

        default:
            return 'text-foreground';
    }
};

export const VitalsHistoryCard = ({ vitals = [] }: VitalsHistoryCardProps) => {
    const { t } = useTranslation();
    // Get BP values for combined display
    const bpSystolic = getVital(vitals, 'BP Systolic');
    const bpDiastolic = getVital(vitals, 'BP Diastolic');
    const heartRate = getVital(vitals, 'Heart Rate');
    const temperature = getVital(vitals, 'Temperature');
    const respiratoryRate = getVital(vitals, 'Respiratory Rate');
    const spO2 = getVital(vitals, 'SpO2');
    const height = getVital(vitals, 'Height');
    const weight = getVital(vitals, 'Weight');

    // Calculate BMI if height and weight are available
    const calculateBMI = () => {
        if (height?.value && weight?.value) {
            let h = parseFloat(String(height.value));
            let w = parseFloat(String(weight.value));

            if (!isNaN(h) && !isNaN(w) && h > 0 && w > 0) {
                // Normalize to m and kg
                if (height.unit === 'ft') h = h * 0.3048;
                if (height.unit === 'in') h = h * 0.0254;
                if (height.unit === 'cm') h = h / 100;

                if (weight.unit === 'lbs') w = w * 0.453592;

                const bmi = w / (h * h);
                return bmi.toFixed(1);
            }
        }
        return null;
    };

    const bmi = calculateBMI();

    // Helper to render a vital value with proper formatting
    const renderVitalValue = (vital: VitalSign | undefined, label: string) => {
        if (!vital?.value) return null;

        const numValue = parseFloat(String(vital.value));
        const colorClass = getVitalColor(vital.name, numValue, vital.unit);

        return (
            <div className="flex justify-between items-center py-1 border-b border-muted/50 last:border-0">
                <span className="text-sm text-muted-foreground">{label}</span>
                <span className={`font-medium text-sm ${colorClass}`}>
                    {vital.value} <span className="text-xs text-muted-foreground">{vital.unit}</span>
                </span>
            </div>
        );
    };

    // Special BP rendering
    const renderBloodPressure = () => {
        if (!bpSystolic?.value || !bpDiastolic?.value) return null;

        const sysValue = parseFloat(String(bpSystolic.value));
        const diaValue = parseFloat(String(bpDiastolic.value));
        const sysColor = getVitalColor('BP Systolic', sysValue, bpSystolic.unit);
        const diaColor = getVitalColor('BP Diastolic', diaValue, bpDiastolic.unit);

        return (
            <div className="flex justify-between items-center py-1 border-b border-muted/50">
                <span className="text-sm text-muted-foreground">{t('emr.vitals.bloodPressure')}</span>
                <span className="font-medium text-sm">
                    <span className={sysColor}>{bpSystolic.value}</span>
                    <span className="text-muted-foreground mx-1">/</span>
                    <span className={diaColor}>{bpDiastolic.value}</span>
                    <span className="text-xs text-muted-foreground ml-1">{bpSystolic.unit}</span>
                </span>
            </div>
        );
    };

    if (!vitals || vitals.length === 0) {
        return (
            <Card>
                <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-primary" />
                        <CardTitle className="text-base">{t('emr.vitals.title')}</CardTitle>
                    </div>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground">{t('emr.vitals.noVitals')}</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-2">
                <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">{t('emr.vitals.title')}</CardTitle>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {/* Blood Pressure - Combined Display */}
                    {renderBloodPressure()}

                    {/* Other Vitals */}
                    {renderVitalValue(heartRate, t('emr.vitals.heartRate'))}
                    {renderVitalValue(temperature, t('emr.vitals.temperature'))}
                    {renderVitalValue(respiratoryRate, t('emr.vitals.respiratoryRate'))}
                    {renderVitalValue(spO2, t('emr.vitals.spo2'))}
                    {renderVitalValue(height, t('emr.vitals.height'))}
                    {renderVitalValue(weight, t('emr.vitals.weight'))}

                    {/* BMI if calculable */}
                    {bmi && (
                        <div className="flex justify-between items-center py-1 border-b border-muted/50 last:border-0">
                            <span className="text-sm text-muted-foreground">{t('emr.vitals.bmi')}</span>
                            <span className="font-medium text-sm text-foreground">
                                {bmi}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};