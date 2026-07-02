/**
 * Card Preview Component
 * 
 * Displays preview of card with resolved data
 */

import { PreviewResponse } from '@/types/dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Clock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTranslation } from 'react-i18next';

interface CardPreviewProps {
  cardName: string;
  previewData: PreviewResponse | null;
  isLoading: boolean;
  error: string | null;
}

export const CardPreview = ({ cardName, previewData, isLoading, error }: CardPreviewProps) => {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-32 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (!previewData) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground py-8">
            Configure card inputs to see preview
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t(`dashboard.cardTypes.${cardName}`, {
          defaultValue: cardName.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
        })}</CardTitle>
        <CardDescription>
          <div className="flex items-center gap-2 mt-2">
            {previewData.timezone && (
              <Badge variant="outline" className="text-xs">
                <Clock className="h-3 w-3 mr-1" />
                {previewData.timezone}
              </Badge>
            )}
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Input Used Section */}
          {previewData.inputUsed && Object.keys(previewData.inputUsed).length > 0 && (
            <div>
              <h4 className="text-sm font-medium mb-2">Input Parameters</h4>
              <div className="bg-muted rounded-md p-3 space-y-1">
                {Object.entries(previewData.inputUsed).map(([key, value]) => (
                  <div key={key} className="text-xs">
                    <span className="font-medium">{key}:</span>{' '}
                    <span className="text-muted-foreground">
                      {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data Preview Section */}
          <div>
            <h4 className="text-sm font-medium mb-2">Data Preview</h4>
            <div className="bg-muted rounded-md p-3 max-h-64 overflow-auto">
              <pre className="text-xs whitespace-pre-wrap">
                {JSON.stringify(previewData.data, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
