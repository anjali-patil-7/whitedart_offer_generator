import { useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { TEMPLATE_VARIABLES } from '@/src/services/template.service';
import { TemplateVariableItem } from '@/src/types';
import { Input } from '@/src/components/ui/FormControls';

const CATEGORIES: Array<TemplateVariableItem['category']> = [
  'Company',
  'Candidate',
  'Employment',
  'Compensation',
  'Policies',
  'Document',
  'Signatory',
  'Acceptance',
];

interface VariableSidebarProps {
  onInsertVariable: (token: string) => void;
  title?: string;
  subtitle?: string;
}

export function VariableSidebar({
  onInsertVariable,
  title = 'Dynamic Variables',
  subtitle = 'Click any variable to insert at cursor position',
}: VariableSidebarProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATE_VARIABLES.filter((v) => {
      const catMatch = activeCategory === 'All' || v.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        v.label.toLowerCase().includes(q) ||
        v.key.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  const grouped = useMemo(() => {
    const map = new Map<string, TemplateVariableItem[]>();
    for (const item of filtered) {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    }
    return map;
  }, [filtered]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-slate-200">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        <div className="relative mt-3">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search variables..."
            className="pl-8 h-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1 mt-2.5">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                activeCategory === cat
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4 max-h-[540px]">
        {filtered.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No matching variables found.
          </div>
        ) : (
          Array.from(grouped.entries()).map(([category, items]) => (
            <div key={category}>
              <div className="px-1.5 mb-1.5 text-[11px] font-semibold text-slate-500">
                {category}
              </div>
              <div className="space-y-1">
                {items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onMouseDown={(e) => {
                      // Prevent editor blur so cursor position stays preserved
                      e.preventDefault();
                    }}
                    onClick={() => onInsertVariable(item.token)}
                    className="w-full text-left rounded-lg border border-slate-200/80 bg-slate-50/50 hover:bg-indigo-50/70 hover:border-indigo-200 px-2.5 py-2 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-800 group-hover:text-indigo-900 truncate">
                        {item.label}
                      </span>
                      <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 shrink-0" />
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-[11px] text-indigo-700 truncate">
                      {item.token}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
