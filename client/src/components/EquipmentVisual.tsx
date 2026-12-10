import { Camera, Lightbulb, Mic, Package, Radio } from 'lucide-react';

interface EquipmentVisualProps {
  assetCode: string;
  categoryName: string;
}

export function EquipmentVisual({ assetCode, categoryName }: EquipmentVisualProps) {
  const upperCode = assetCode.toUpperCase();

  let bgClass = 'from-slate-700 to-slate-900';
  let Icon = Package;

  if (upperCode.startsWith('CAM') || categoryName.toLowerCase().includes('ảnh')) {
    bgClass = 'from-blue-600 to-indigo-800';
    Icon = Camera;
  } else if (upperCode.startsWith('AUD') || categoryName.toLowerCase().includes('âm thanh')) {
    bgClass = 'from-emerald-600 to-teal-800';
    Icon = Mic;
  } else if (upperCode.startsWith('LGT') || categoryName.toLowerCase().includes('ánh sáng')) {
    bgClass = 'from-amber-500 to-orange-700';
    Icon = Lightbulb;
  } else if (upperCode.startsWith('EVT') || categoryName.toLowerCase().includes('sự kiện')) {
    bgClass = 'from-violet-600 to-purple-800';
    Icon = Radio;
  }

  return (
    <div
      className={`relative h-32 w-full rounded-t-xl bg-gradient-to-br ${bgClass} flex items-center justify-center overflow-hidden`}
    >
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10" />
      <div className="absolute -left-4 -bottom-8 h-24 w-24 rounded-full bg-white/10" />
      <Icon className="h-12 w-12 text-white/90 drop-shadow" />
      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-black/35 backdrop-blur-sm text-white font-mono text-xs font-semibold tracking-wide">
        {assetCode}
      </span>
    </div>
  );
}
