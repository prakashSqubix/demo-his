/**
 * Card Input Form Component
 * 
 * Dynamic form generator based on card input schema
 */

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { InputSchema, InputSchemaField } from '@/types/dashboard';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useTranslation } from 'react-i18next';

interface CardInputFormProps {
  inputSchema?: InputSchema;
  initialValues: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
  onPreview?: () => void;
}

export const CardInputForm = ({
  inputSchema,
  initialValues,
  onChange,
  onPreview,
}: CardInputFormProps) => {
  const { t } = useTranslation();
  const { register, watch, setValue, formState: { errors } } = useForm({
    defaultValues: initialValues,
  });

  const formValues = watch();

  useEffect(() => {
    onChange(formValues);
  }, [formValues, onChange]);

  if (!inputSchema || !inputSchema.fields || inputSchema.fields.length === 0) {
    // Fallback: simple key-value editor
    return (
      <div className="space-y-4">
        <div className="text-sm text-muted-foreground">
          {t('dashboardConfig.form.fallback')}
        </div>
        <div className="space-y-3">
          <div>
            <Label htmlFor="key">{t('dashboardConfig.form.key')}</Label>
            <Input
              id="key"
              placeholder={t('dashboardConfig.form.enterKey')}
              {...register('key')}
            />
          </div>
          <div>
            <Label htmlFor="value">{t('dashboardConfig.form.value')}</Label>
            <Input
              id="value"
              placeholder={t('dashboardConfig.form.enterValue')}
              {...register('value')}
            />
          </div>
        </div>
        {onPreview && (
          <Button onClick={onPreview} className="w-full">
            {t('dashboardConfig.form.preview')}
          </Button>
        )}
      </div>
    );
  }

  const renderField = (field: InputSchemaField) => {
    const fieldId = `field-${field.name}`;

    switch (field.type) {
      case 'string':
        return (
          <div key={field.name}>
            <Label htmlFor={fieldId}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {field.description && (
              <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
            )}
            <Input
              id={fieldId}
              placeholder={field.placeholder}
              {...register(field.name, { required: field.required })}
              className="mt-1"
            />
            {errors[field.name] && (
              <p className="text-xs text-destructive mt-1">{t('dashboardConfig.form.required')}</p>
            )}
          </div>
        );

      case 'number':
        return (
          <div key={field.name}>
            <Label htmlFor={fieldId}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {field.description && (
              <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
            )}
            <Input
              id={fieldId}
              type="number"
              placeholder={field.placeholder}
              min={field.min}
              max={field.max}
              {...register(field.name, {
                required: field.required,
                valueAsNumber: true,
              })}
              className="mt-1"
            />
            {errors[field.name] && (
              <p className="text-xs text-destructive mt-1">{t('dashboardConfig.form.required')}</p>
            )}
          </div>
        );

      case 'boolean':
        return (
          <div key={field.name} className="flex items-center space-x-2">
            <Checkbox
              id={fieldId}
              checked={formValues[field.name] || false}
              onCheckedChange={(checked) => setValue(field.name, checked)}
            />
            <Label htmlFor={fieldId} className="cursor-pointer">
              {field.label}
            </Label>
          </div>
        );

      case 'date':
        return (
          <div key={field.name}>
            <Label htmlFor={fieldId}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {field.description && (
              <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
            )}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal mt-1',
                    !formValues[field.name] && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formValues[field.name] ? (
                    format(new Date(formValues[field.name]), 'PPP')
                  ) : (
                    <span>{t('dashboardConfig.form.pickDate')}</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={formValues[field.name] ? new Date(formValues[field.name]) : undefined}
                  onSelect={(date) => setValue(field.name, date?.toISOString())}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        );

      case 'select':
        return (
          <div key={field.name}>
            <Label htmlFor={fieldId}>
              {field.label}
              {field.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            {field.description && (
              <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
            )}
            <Select
              value={formValues[field.name]}
              onValueChange={(value) => setValue(field.name, value)}
            >
              <SelectTrigger className="mt-1">
                <SelectValue placeholder={field.placeholder || t('dashboardConfig.form.select')} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {inputSchema.fields.map(renderField)}
      {onPreview && (
        <Button onClick={onPreview} className="w-full" variant="secondary">
          {t('dashboardConfig.form.previewChanges')}
        </Button>
      )}
    </div>
  );
};
