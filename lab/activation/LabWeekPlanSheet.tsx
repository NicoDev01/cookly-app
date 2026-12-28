import React, { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import DayGrid from '../../components/weekly/DayGrid';
import { toDateString, type WeekSlot } from '../../utils/weekPlan';

interface LabWeekPlanSheetProps {
  isOpen: boolean;
  recipeTitle: string;
  marked: WeekSlot[];
  onPick: (slot: WeekSlot, label: string) => void;
  onClose: () => void;
}

const LabWeekPlanSheet: React.FC<LabWeekPlanSheetProps> = ({ isOpen, recipeTitle, marked, onPick, onClose }) => {
  const { days, todayStr } = useMemo(() => {
    const today = new Date();
    const day = today.getDay();
    const monday = new Date(today);
    monday.setDate(today.getDate() - day + (day === 0 ? -6 : 1));
    monday.setHours(0, 0, 0, 0);
    const list: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      list.push(d);
    }
    return { days: list, todayStr: toDateString(today) };
  }, []);

  if (!isOpen) return null;

  const handlePick = (slot: WeekSlot) => {
    if (slot.scope === 'week') {
      onPick(slot, 'für diese Woche');
      return;
    }
    const picked = days.find((d) => toDateString(d) === slot.date);
    const label = picked
      ? `für ${picked.toLocaleDateString('de-DE', { weekday: 'long' })}`
      : 'im Wochenplan';
    onPick(slot, label);
  };

  return createPortal(
    <div className="fixed inset-0 z-[95] flex flex-col justify-end font-display">
      <div className="scrim-in fixed inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className="sheet-in relative z-10 w-full rounded-t-3xl bg-white px-5 pt-3 pb-7 shadow-2xl"
        style={{ paddingBottom: 'calc(var(--safe-area-inset-bottom, 0px) + 1.5rem)' }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-gray-200" />
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#2f5d46]">Wochenplan</p>
            <h3 className="text-base font-extrabold text-[#111718] line-clamp-1">{recipeTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 active:scale-90"
          >
            <X size={16} strokeWidth={2.4} />
          </button>
        </div>
        <p className="mb-3 text-xs text-gray-500">Wähle einen Tag oder „Ohne festen Tag“ für diese Woche:</p>
        <DayGrid days={days} marked={marked} todayStr={todayStr} onPick={handlePick} />
      </div>
    </div>,
    document.body,
  );
};

export default LabWeekPlanSheet;
