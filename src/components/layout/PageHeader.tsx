import { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: ReactNode | string;
  description?: string;
  actions?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  titleIcon?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  description,
  actions,
  onBack,
  backLabel,
  titleIcon,
  className,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const label = backLabel || t('common.back');

  return (
    <div className={cn("space-y-3", className)}>
      {onBack && (
        <Button
          variant="ghost"
          size="sm"
          className="group w-fit gap-1.5 px-2 -ml-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50"
          onClick={onBack}
        >
          <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          <span>{label}</span>
        </Button>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {titleIcon}
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          </div>
          {description && (
            <p className="text-sm text-muted-foreground md:text-base">{description}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:justify-end">{actions}</div>}
      </div>
    </div>
  );
}
