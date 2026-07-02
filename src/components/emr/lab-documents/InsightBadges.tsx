import {
  Activity,
  Brain,
  Droplets,
  Filter,
  HeartPulse,
  Sparkles,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { getBiomarkerIcon } from './insight-icons';

type IconComponent = typeof Activity;

const TARGET_ORGAN_ASSET_MAP: Record<string, string> = {
  brain: '/mock-organs/brain.svg',
  thyroid: '/mock-organs/thyroid.svg',
  heart: '/mock-organs/heart.svg',
  liver: '/mock-organs/liver.svg',
  kidney: '/mock-organs/kidney.svg',
  lung: '/mock-organs/lungs.svg',
  lungs: '/mock-organs/lungs.svg',
  pancreas: '/mock-organs/pancreas.svg',
  gallbladder: '/mock-organs/gallbladder.svg',
  stomach: '/mock-organs/stomach.svg',
  intestine: '/mock-organs/intestine.svg',
  'large intestine': '/mock-organs/large-intestine.svg',
  'small intestine': '/mock-organs/small-intestine.svg',
  trachea: '/mock-organs/trachea.svg',
  bladder: '/mock-organs/urinary-bladder.svg',
  'urinary bladder': '/mock-organs/urinary-bladder.svg',
};

const TARGET_ORGAN_ICON_MAP: Record<string, IconComponent> = {
  thyroid: Sparkles,
  liver: Filter,
  kidney: Droplets,
  heart: HeartPulse,
  brain: Brain,
  lung: Activity,
};

const getTargetOrganIcon = (organ?: string | null) => {
  const normalized = organ?.trim().toLowerCase();
  if (!normalized) return Activity;
  return TARGET_ORGAN_ICON_MAP[normalized] || Activity;
};

const getTargetOrganAsset = (organ?: string | null) => {
  const normalized = organ?.trim().toLowerCase();
  if (!normalized) return null;
  return TARGET_ORGAN_ASSET_MAP[normalized] || null;
};

export const BiomarkerBadge = ({ biomarkerType }: { biomarkerType?: string | null }) => {
  if (!biomarkerType) return <span className="text-sm font-semibold">—</span>;

  const Icon = getBiomarkerIcon(biomarkerType);
  return (
    <Badge variant="secondary" className="gap-1.5 border border-sky-100 bg-sky-50/80 text-sky-700 hover:bg-sky-50">
      <Icon className="h-3.5 w-3.5" />
      <span>{biomarkerType}</span>
    </Badge>
  );
};

export const TargetOrganBadge = ({ organ }: { organ: string }) => {
  const Icon = getTargetOrganIcon(organ);
  const asset = getTargetOrganAsset(organ);

  return (
    <Badge variant="secondary" className="gap-1.5 border border-emerald-100 bg-emerald-50/80 text-emerald-700 hover:bg-emerald-50">
      {asset ? (
        <img src={asset} alt={organ} className="h-4 w-4 object-contain" />
      ) : (
        <Icon className="h-3.5 w-3.5" />
      )}
      <span>{organ}</span>
    </Badge>
  );
};
