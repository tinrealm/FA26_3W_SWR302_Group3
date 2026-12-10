import { Construction } from 'lucide-react';

interface ModulePlaceholderProps {
  partLabel: string;
  title: string;
  description: string;
  endpoints: string[];
  features: string[];
}

export function ModulePlaceholder({
  partLabel,
  title,
  description,
  endpoints,
  features,
}: ModulePlaceholderProps) {
  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
          <Construction className="h-6 w-6 text-amber-600" />
        </div>
        <div className="space-y-4 flex-1">
          <div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
              {partLabel}
            </span>
            <h2 className="text-xl font-bold text-slate-900 mt-2">{title}</h2>
            <p className="text-sm text-slate-600 mt-1">{description}</p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Chức năng cần hoàn thiện
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-4">
                {features.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                API Endpoints dự kiến
              </h3>
              <ul className="space-y-1.5 text-xs font-mono text-slate-700">
                {endpoints.map((ep) => (
                  <li key={ep} className="bg-white px-2 py-1 rounded border border-slate-200">
                    {ep}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
