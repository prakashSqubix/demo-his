import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Activity, History } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { VitalSign } from '@/types/emr';
import { SectionAIModifier } from './SectionAIModifier';

interface VitalsCardProps {
    vitals: VitalSign[];
    isEditing: boolean;
    onUpdate: (newVitals: VitalSign[]) => void;
    onHistoryClick: () => void;
}

type VitalLimit = {
    min: number;
    max: number;
    step?: number;
};

// Helper to find a vital by name
const getVital = (vitals: VitalSign[], name: string) => vitals.find(v => v.name === name);

const getVitalLimit = (name: string, unit: string): VitalLimit | undefined => {
    switch (name) {
        case 'BP Systolic':
            return { min: 60, max: 250, step: 1 };
        case 'BP Diastolic':
            return { min: 40, max: 150, step: 1 };
        case 'Heart Rate':
            return { min: 30, max: 220, step: 1 };
        case 'Respiratory Rate':
            return { min: 5, max: 60, step: 1 };
        case 'SpO2':
            return { min: 50, max: 100, step: 1 };
        case 'Temperature':
            return unit === '°C'
                ? { min: 30, max: 45, step: 0.1 }
                : { min: 86, max: 113, step: 0.1 };
        case 'Height':
            return unit === 'ft'
                ? { min: 1, max: 8, step: 0.01 }
                : { min: 30, max: 250, step: 0.1 };
        case 'Weight':
            return unit === 'lbs'
                ? { min: 4, max: 660, step: 0.1 }
                : { min: 2, max: 300, step: 0.1 };
        default:
            return undefined;
    }
};

const clampVitalValue = (name: string, value: string | number, unit: string): string | number => {
    if (value === '') return '';

    const limits = getVitalLimit(name, unit);
    if (!limits) return value;

    const parsed = typeof value === 'number' ? value : parseFloat(String(value));
    if (Number.isNaN(parsed)) return '';

    const clamped = Math.min(limits.max, Math.max(limits.min, parsed));
    if (!limits.step) return clamped;

    const decimalPlaces = String(limits.step).includes('.')
        ? String(limits.step).split('.')[1].length
        : 0;

    const stepped = Math.round(clamped / limits.step) * limits.step;
    return Number(stepped.toFixed(decimalPlaces));
};

// Helper for color coding
const getVitalColor = (name: string, value: number, unit: string) => {
    if (isNaN(value)) return 'text-foreground';

    // Normalize to standard units for comparison if needed
    // For simplicity, assuming standard input ranges or converting locally for check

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

        case 'Temperature': {
            // Convert F to C for check
            const tempC = unit === '°F' || unit === 'F' ? (value - 32) * 5 / 9 : value;
            if (tempC < 35) return 'text-red-600';
            if (tempC < 36.1) return 'text-yellow-600';
            if (tempC <= 37.5) return 'text-foreground';
            if (tempC <= 38.3) return 'text-yellow-600';
            return 'text-red-600';
        }

        case 'Respiratory Rate':
            if (value < 12) return 'text-yellow-600';
            if (value <= 20) return 'text-foreground';
            if (value <= 24) return 'text-yellow-600';
            return 'text-red-600';

        default:
            return 'text-foreground';
    }
};

export const VitalsCard = ({ vitals = [], isEditing, onUpdate, onHistoryClick }: VitalsCardProps) => {
    const { t } = useTranslation();
    // Local state for BMI calculation display
    const [bmi, setBmi] = useState<string | null>(null);
    const [bmiColor, setBmiColor] = useState<string>('text-foreground');

    // Helper to update a specific vital
    const updateVital = (name: string, value: string | number, unit: string) => {
        const newVitals = [...vitals];
        const index = newVitals.findIndex(v => v.name === name);

        // Validate timestamp
        const timestamp = new Date().toISOString();

        if (index >= 0) {
            if (value === '' && !isEditing) {
                // If clearing (though usually we don't clear completely in edit unless intended)
                // Actually better to keep it empty string if cleared
            }
            newVitals[index] = { ...newVitals[index], value, unit, timestamp };
        } else {
            newVitals.push({ name, value, unit, timestamp });
        }

        // Clean up empty vitals if needed, but for controlled inputs keeping them is fine
        // Filter out completely empty ones only on saving usually, but let's keep array clean?
        // User logic: if value is empty, maybe remove? But standard fields often remain visible.
        // For standard fields we construct them from available data.

        onUpdate(newVitals.filter(v => v.name !== name || v.value !== '')); // Remove empty, but this makes input jumping. 
        // Correction: Don't remove while typing.

        // Better strategy: Just update or add.
        const cleanIndex = vitals.findIndex(v => v.name === name);
        if (cleanIndex >= 0) {
            const updated = [...vitals];
            updated[cleanIndex] = { ...updated[cleanIndex], value, unit, timestamp };
            onUpdate(updated);
        } else {
            onUpdate([...vitals, { name, value, unit, timestamp }]);
        }
    };

    const enforceVitalRange = (name: string, value: string | number, unit: string) => {
        const clampedValue = clampVitalValue(name, value, unit);
        if (String(clampedValue) !== String(value)) {
            updateVital(name, clampedValue, unit);
        }
    };

    // Unit Conversion Logics
    const convertTemp = (val: number, toUnit: '°C' | '°F') => {
        if (isNaN(val)) return '';
        if (toUnit === '°C') return ((val - 32) * 5 / 9).toFixed(1);
        return ((val * 9 / 5) + 32).toFixed(1);
    };

    const convertWeight = (val: number, toUnit: 'kg' | 'lbs') => {
        if (isNaN(val)) return '';
        if (toUnit === 'kg') return (val * 0.453592).toFixed(2); // lbs to kg
        return (val * 2.20462).toFixed(2); // kg to lbs
    };

    const convertHeight = (val: number, toUnit: 'cm' | 'ft') => {
        // Note: if 'ft', we usually mean 'ft' decimal or handle inches separately. 
        // Implementing simpler swap for now: cm <-> ft (decimal)
        if (isNaN(val)) return '';
        if (toUnit === 'cm') return (val * 30.48).toFixed(1); // ft to cm
        return (val / 30.48).toFixed(2); // cm to ft
    };

    // Effects for BMI
    useEffect(() => {
        const heightVital = getVital(vitals, 'Height');
        const weightVital = getVital(vitals, 'Weight');

        if (heightVital?.value && weightVital?.value) {
            let h = parseFloat(String(heightVital.value));
            let w = parseFloat(String(weightVital.value));

            if (!isNaN(h) && !isNaN(w) && h > 0 && w > 0) {
                // Normalize to m and kg
                if (heightVital.unit === 'ft') h = h * 0.3048;
                if (heightVital.unit === 'in') h = h * 0.0254; // If we support inches
                if (heightVital.unit === 'cm') h = h / 100;

                if (weightVital.unit === 'lbs') w = w * 0.453592;

                const calculatedBmi = w / (h * h);
                setBmi(calculatedBmi.toFixed(1));

                // BMI Color
                if (calculatedBmi < 18.5) setBmiColor('text-blue-500'); // Underweight
                else if (calculatedBmi < 25) setBmiColor('text-green-600'); // Normal
                else if (calculatedBmi < 30) setBmiColor('text-yellow-600'); // Overweight
                else setBmiColor('text-red-600'); // Obese
            } else {
                setBmi(null);
            }
        } else {
            setBmi(null);
        }
    }, [vitals]);

    // Render a specific vital field
    const renderField = (label: string, name: string, defaultUnit: string, unitOptions: string[], placeholder: string = "0") => {
        const vital = getVital(vitals, name);
        const value = vital?.value || '';
        const unit = vital?.unit || defaultUnit;
        const limits = getVitalLimit(name, unit);
        const numValue = parseFloat(String(value));
        const colorClass = getVitalColor(name, numValue, unit);

        if (isEditing) {
            return (
                <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">{label}</label>
                    <div className="flex gap-1">
                        <Input
                            type="number"
                            value={value}
                            onChange={(e) => updateVital(name, e.target.value, unit)}
                            onBlur={(e) => enforceVitalRange(name, e.target.value, unit)}
                            placeholder={placeholder}
                            min={limits?.min}
                            max={limits?.max}
                            step={limits?.step}
                            className={`h-8 text-sm ${colorClass}`}
                        />
                        {unitOptions.length > 1 ? (
                            <Select
                                value={unit}
                                onValueChange={(newUnit) => {
                                    // Calculate new value based on conversion
                                    if (value) {
                                        let newVal = value;
                                        if (name === 'Temperature') {
                                            if (unit !== newUnit && (newUnit === '°C' || newUnit === '°F')) {
                                                newVal = convertTemp(parseFloat(String(value)), newUnit);
                                            }
                                        } else if (name === 'Weight') {
                                            if (unit !== newUnit && (newUnit === 'kg' || newUnit === 'lbs')) {
                                                newVal = convertWeight(parseFloat(String(value)), newUnit);
                                            }
                                        } else if (name === 'Height') {
                                            // Support simplified cm <-> ft switch for now
                                            if (unit !== newUnit && (newUnit === 'cm' || newUnit === 'ft')) {
                                                newVal = convertHeight(parseFloat(String(value)), newUnit);
                                            }
                                        }
                                        const enforcedConvertedValue = clampVitalValue(name, newVal, newUnit);
                                        updateVital(name, enforcedConvertedValue, newUnit);
                                    } else {
                                        updateVital(name, "", newUnit);
                                    }
                                }}
                            >
                                <SelectTrigger className="h-8 w-[60px] px-1 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {unitOptions.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        ) : (
                            <div className="flex items-center justify-center h-8 px-2 bg-muted rounded text-xs text-muted-foreground border min-w-[45px]">
                                {unit}
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        // View Mode
        return (
            <div className="flex flex-col p-2 bg-muted/30 rounded border min-h-[60px]">
                <span className="text-xs text-muted-foreground mb-1">{label}</span>
                {value ? (
                    <span className={`font-semibold text-sm ${colorClass}`}>
                        {value} <span className="text-xs font-normal text-muted-foreground">{unit}</span>
                    </span>
                ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                )}
            </div>
        );
    };

    return (
        <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{t('emr.vitals.title')}</CardTitle>
                </div>
                <div className="flex items-center gap-1">
                    {isEditing && (
                        <SectionAIModifier
                            sectionName="Vitals"
                            data={{ vitals }}
                            onUpdate={(newData: Record<string, unknown>) => onUpdate(newData.vitals as VitalSign[])}
                        />
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 ml-auto"
                        title={t('emr.history.title')}
                        onClick={onHistoryClick}
                    >
                        <History className="h-4 w-4" />
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {/* Blood Pressure - Combined in one cell */}
                    {isEditing ? (
                        <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">{t('emr.vitals.bloodPressure')}</label>
                            <div className="flex gap-1">
                                    <Input
                                        type="number"
                                        value={getVital(vitals, 'BP Systolic')?.value || ''}
                                        onChange={(e) => updateVital('BP Systolic', e.target.value, 'mmHg')}
                                        onBlur={(e) => enforceVitalRange('BP Systolic', e.target.value, 'mmHg')}
                                        placeholder={t('emr.vitals.sys')}
                                        min={60}
                                        max={250}
                                        step={1}
                                        className={`h-8 text-sm ${getVitalColor('BP Systolic', parseFloat(String(getVital(vitals, 'BP Systolic')?.value || '0')), 'mmHg')}`}
                                    />
                                <span className="flex items-center text-muted-foreground">/</span>
                                    <Input
                                        type="number"
                                        value={getVital(vitals, 'BP Diastolic')?.value || ''}
                                        onChange={(e) => updateVital('BP Diastolic', e.target.value, 'mmHg')}
                                        onBlur={(e) => enforceVitalRange('BP Diastolic', e.target.value, 'mmHg')}
                                        placeholder={t('emr.vitals.dia')}
                                        min={40}
                                        max={150}
                                        step={1}
                                        className={`h-8 text-sm ${getVitalColor('BP Diastolic', parseFloat(String(getVital(vitals, 'BP Diastolic')?.value || '0')), 'mmHg')}`}
                                    />
                                <div className="flex items-center justify-center h-8 px-2 bg-muted rounded text-xs text-muted-foreground border min-w-[45px]">
                                    mmHg
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col p-2 bg-muted/30 rounded border min-h-[60px]">
                            <span className="text-xs text-muted-foreground mb-1">{t('emr.vitals.bloodPressure')}</span>
                            {getVital(vitals, 'BP Systolic')?.value && getVital(vitals, 'BP Diastolic')?.value ? (
                                <span className="font-semibold text-sm">
                                    <span className={getVitalColor('BP Systolic', parseFloat(String(getVital(vitals, 'BP Systolic')?.value)), 'mmHg')}>
                                        {getVital(vitals, 'BP Systolic')?.value}
                                    </span>
                                    <span className="text-muted-foreground mx-1">/</span>
                                    <span className={getVitalColor('BP Diastolic', parseFloat(String(getVital(vitals, 'BP Diastolic')?.value)), 'mmHg')}>
                                        {getVital(vitals, 'BP Diastolic')?.value}
                                    </span>
                                    <span className="text-xs font-normal text-muted-foreground ml-1">mmHg</span>
                                </span>
                            ) : (
                                <span className="text-sm text-muted-foreground">-</span>
                            )}
                        </div>
                    )}

                    {renderField(t('emr.vitals.heartRate'), 'Heart Rate', 'bpm', ['bpm'])}
                    {renderField(t('emr.vitals.temperature'), 'Temperature', '°F', ['°C', '°F'])}
                    {renderField(t('emr.vitals.respiratoryRate'), 'Respiratory Rate', 'bpm', ['bpm'])}
                    {renderField(t('emr.vitals.spo2'), 'SpO2', '%', ['%'])}
                    {renderField(t('emr.vitals.height'), 'Height', 'cm', ['cm', 'ft'])}
                    {renderField(t('emr.vitals.weight'), 'Weight', 'kg', ['kg', 'lbs'])}

                    {/* Automatically Calculated BMI */}
                    {isEditing ? (
                        <div className="space-y-1">
                            <label className="text-xs text-muted-foreground">{t('emr.vitals.bmiAuto')}</label>
                            <div className={`flex items-center h-8 px-3 rounded border bg-muted/50 text-sm font-semibold ${bmiColor}`}>
                                {bmi || '-'}
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col p-2 bg-muted/30 rounded border min-h-[60px]">
                            <span className="text-xs text-muted-foreground mb-1">{t('emr.vitals.bmi')}</span>
                            <span className={`font-semibold text-sm ${bmiColor}`}>
                                {bmi || '-'}
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
