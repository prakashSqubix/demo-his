import {
  Activity,
  Bot,
  Dna,
  Droplets,
  Filter,
  FlaskConical,
  Sparkles,
} from 'lucide-react';

type IconComponent = typeof Activity;

const BIOMARKER_ICON_MAP: Record<string, IconComponent> = {
  enzyme: Activity,
  hormone: Sparkles,
  'cell count': Droplets,
  'metabolic marker': FlaskConical,
  'waste product': Filter,
  protein: Dna,
  metal: Bot,
};

export const getBiomarkerIcon = (biomarkerType?: string | null) => {
  const normalized = biomarkerType?.trim().toLowerCase();
  if (!normalized) return FlaskConical;
  return BIOMARKER_ICON_MAP[normalized] || FlaskConical;
};
