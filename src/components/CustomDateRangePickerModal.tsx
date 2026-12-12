import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import {
  DatePresetKey,
  DATE_PRESETS,
  MONTH_NAMES,
  formatShortDate,
  computePresetDates,
  getCalendarDays,
  isSameCalendarDay,
  isDateWithinRange,
} from '../utils/dateRangeFilter';

export type { DatePresetKey };
export { DATE_PRESETS };

interface CustomDateRangePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPreset: DatePresetKey | string;
  fromDate: Date;
  toDate: Date;
  startTime?: string;
  endTime?: string;
  onApplyRange: (
    preset: string,
    fromDate: Date,
    toDate: Date,
    startTime: string,
    endTime: string
  ) => void;
}

export const CustomDateRangePickerModal: React.FC<CustomDateRangePickerModalProps> = ({
  isOpen,
  selectedPreset: initialPreset,
  fromDate: initialFromDate,
  toDate: initialToDate,
  startTime: initialStartTime = '00:00',
  endTime: initialEndTime = '23:59',
  onApplyRange,
}) => {
  const [activePreset, setActivePreset] = useState<string>(initialPreset || 'Last 30 Days');
  const [fromDate, setFromDate] = useState<Date>(initialFromDate || new Date());
  const [toDate, setToDate] = useState<Date>(initialToDate || new Date());
  const [startTime, setStartTime] = useState<string>(initialStartTime || '00:00');
  const [endTime, setEndTime] = useState<string>(initialEndTime || '23:59');

  // Calendar month/year navigation state
  const [fromMonth, setFromMonth] = useState<number>((initialFromDate || new Date()).getMonth());
  const [fromYear, setFromYear] = useState<number>((initialFromDate || new Date()).getFullYear());

  const [toMonth, setToMonth] = useState<number>((initialToDate || new Date()).getMonth());
  const [toYear, setToYear] = useState<number>((initialToDate || new Date()).getFullYear());

  useEffect(() => {
    if (initialPreset) setActivePreset(initialPreset);
    if (initialFromDate) {
      setFromDate(initialFromDate);
      setFromMonth(initialFromDate.getMonth());
      setFromYear(initialFromDate.getFullYear());
    }
    if (initialToDate) {
      setToDate(initialToDate);
      setToMonth(initialToDate.getMonth());
      setToYear(initialToDate.getFullYear());
    }
    if (initialStartTime) setStartTime(initialStartTime);
    if (initialEndTime) setEndTime(initialEndTime);
  }, [initialPreset, initialFromDate, initialToDate, initialStartTime, initialEndTime, isOpen]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: DatePresetKey) => {
    setActivePreset(preset);
    const computed = computePresetDates(preset, new Date());
    setFromDate(computed.from);
    setToDate(computed.to);
    setStartTime(computed.startTime);
    setEndTime(computed.endTime);
    setFromMonth(computed.from.getMonth());
    setFromYear(computed.from.getFullYear());
    setToMonth(computed.to.getMonth());
    setToYear(computed.to.getFullYear());

    onApplyRange(preset, computed.from, computed.to, computed.startTime, computed.endTime);
  };

  const handleSelectFromDay = (d: Date) => {
    const nextFrom = d;
    const nextTo = d.getTime() > toDate.getTime() ? d : toDate;
    const todayNow = new Date();
    const nextPreset =
      isSameCalendarDay(nextFrom, todayNow) &&
      isSameCalendarDay(nextTo, todayNow)
        ? 'Today'
        : `${formatShortDate(nextFrom)} - ${formatShortDate(nextTo)}`;
    setActivePreset(nextPreset);
    setFromDate(nextFrom);
    setToDate(nextTo);
    if (d.getTime() > toDate.getTime()) {
      setToMonth(d.getMonth());
      setToYear(d.getFullYear());
    }
    onApplyRange(nextPreset, nextFrom, nextTo, startTime, endTime);
  };

  const handleSelectToDay = (d: Date) => {
    const nextTo = d;
    const nextFrom = d.getTime() < fromDate.getTime() ? d : fromDate;
    const todayNow = new Date();
    const nextPreset =
      isSameCalendarDay(nextFrom, todayNow) &&
      isSameCalendarDay(nextTo, todayNow)
        ? 'Today'
        : `${formatShortDate(nextFrom)} - ${formatShortDate(nextTo)}`;
    setActivePreset(nextPreset);
    setFromDate(nextFrom);
    setToDate(nextTo);
    if (d.getTime() < fromDate.getTime()) {
      setFromMonth(d.getMonth());
      setFromYear(d.getFullYear());
    }
    onApplyRange(nextPreset, nextFrom, nextTo, startTime, endTime);
  };

  const fromDaysSlots = getCalendarDays(fromYear, fromMonth);
  const toDaysSlots = getCalendarDays(toYear, toMonth);

  return (
    <div
      data-testid="custom-date-range-popover"
      className="absolute left-0 top-full mt-2 z-50 bg-white border border-slate-200/90 rounded-2xl shadow-xl flex flex-col md:flex-row w-[calc(100vw-2rem)] md:w-[740px] lg:w-[760px] max-h-[80vh] overflow-y-auto md:max-h-none md:overflow-visible select-none"
    >
      {/* ====================================================================
          LEFT SIDEBAR: PRESET RANGES LIST (EXACT SCREENSHOT 56 LAYOUT)
      ==================================================================== */}
      <div
        data-testid="date-picker-presets-list"
        className="w-full md:w-44 bg-white border-b md:border-b-0 md:border-r border-slate-200/80 p-3 space-y-1 shrink-0"
      >
        {DATE_PRESETS.map((preset) => {
          const isSelected = activePreset === preset;
          return (
            <button
              key={preset}
              type="button"
              data-testid={`date-preset-${preset.toLowerCase().replace(/\s+/g, '-')}`}
              onClick={() => handleSelectPreset(preset)}
              className={`w-full text-left px-3.5 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-[#990000] text-white font-semibold shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>{preset}</span>
              {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0 ml-1 stroke-[2.5]" />}
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          RIGHT SIDE: CLEAN DUAL CALENDARS (FROM & TO) MATCHING SCREENSHOT 56
      ==================================================================== */}
      <div className="flex-1 p-4 sm:p-5 bg-white">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* 1. FROM CALENDAR CARD */}
          <div
            data-testid="calendar-card-from"
            className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col space-y-3"
          >
            {/* Top Row: FROM + Selected Date on Left, < > Navigation Arrows on Right */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  FROM
                </div>
                <div
                  data-testid="from-selected-date-label"
                  className="text-sm font-bold text-slate-900 mt-0.5"
                >
                  {formatShortDate(fromDate)}
                </div>
              </div>

              <div className="flex items-center gap-1 pt-1">
                <button
                  type="button"
                  aria-label="Previous From Month"
                  data-testid="from-prev-month-btn"
                  onClick={() => {
                    if (fromMonth === 0) {
                      setFromMonth(11);
                      setFromYear(fromYear - 1);
                    } else {
                      setFromMonth(fromMonth - 1);
                    }
                  }}
                  className="w-6 h-6 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 inline-flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next From Month"
                  data-testid="from-next-month-btn"
                  onClick={() => {
                    if (fromMonth === 11) {
                      setFromMonth(0);
                      setFromYear(fromYear + 1);
                    } else {
                      setFromMonth(fromMonth + 1);
                    }
                  }}
                  className="w-6 h-6 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 inline-flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Centered Month + Year Title */}
            <div
              data-testid="from-calendar-month-heading"
              className="text-center text-xs font-bold text-slate-800 py-0.5"
            >
              {MONTH_NAMES[fromMonth]} {fromYear}
            </div>

            {/* Day of Week Header */}
            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-400 pb-1">
              <span>Su</span>
              <span>Mo</span>
              <span>Tu</span>
              <span>We</span>
              <span>Th</span>
              <span>Fr</span>
              <span>Sa</span>
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 text-center gap-y-1 text-xs">
              {fromDaysSlots.map((d, idx) => {
                if (!d) {
                  return <div key={`empty_f_${idx}`} className="h-8" />;
                }
                const isFrom = isSameCalendarDay(d, fromDate);
                const isTo = isSameCalendarDay(d, toDate);
                const inRange = isDateWithinRange(d, fromDate, toDate);

                return (
                  <button
                    key={`from_day_${d.getFullYear()}_${d.getMonth()}_${d.getDate()}`}
                    type="button"
                    data-testid={`from-day-${d.getDate()}`}
                    onClick={() => handleSelectFromDay(d)}
                    className={`h-8 w-8 rounded-full flex items-center justify-center mx-auto text-xs transition cursor-pointer ${
                      isFrom
                        ? 'bg-[#990000] text-white font-bold shadow-2xs'
                        : isTo
                        ? 'bg-[#990000]/85 text-white font-bold'
                        : inRange
                        ? 'bg-red-50 text-[#990000] font-semibold'
                        : 'text-slate-700 hover:bg-slate-100 font-normal'
                    }`}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. TO CALENDAR CARD */}
          <div
            data-testid="calendar-card-to"
            className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col space-y-3"
          >
            {/* Top Row: TO + Selected Date on Left, < > Navigation Arrows on Right */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  TO
                </div>
                <div
                  data-testid="to-selected-date-label"
                  className="text-sm font-bold text-slate-900 mt-0.5"
                >
                  {formatShortDate(toDate)}
                </div>
              </div>

              <div className="flex items-center gap-1 pt-1">
                <button
                  type="button"
                  aria-label="Previous To Month"
                  data-testid="to-prev-month-btn"
                  onClick={() => {
                    if (toMonth === 0) {
                      setToMonth(11);
                      setToYear(toYear - 1);
                    } else {
                      setToMonth(toMonth - 1);
                    }
                  }}
                  className="w-6 h-6 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 inline-flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next To Month"
                  data-testid="to-next-month-btn"
                  onClick={() => {
                    if (toMonth === 11) {
                      setToMonth(0);
                      setToYear(toYear + 1);
                    } else {
                      setToMonth(toMonth + 1);
                    }
                  }}
                  className="w-6 h-6 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 inline-flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Centered Month + Year Title */}
            <div
              data-testid="to-calendar-month-heading"
              className="text-center text-xs font-bold text-slate-800 py-0.5"
            >
              {MONTH_NAMES[toMonth]} {toYear}
            </div>

            {/* Day of Week Header */}
            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-slate-400 pb-1">
              <span>Su</span>
              <span>Mo</span>
              <span>Tu</span>
              <span>We</span>
              <span>Th</span>
              <span>Fr</span>
              <span>Sa</span>
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 text-center gap-y-1 text-xs">
              {toDaysSlots.map((d, idx) => {
                if (!d) {
                  return <div key={`empty_t_${idx}`} className="h-8" />;
                }
                const isTo = isSameCalendarDay(d, toDate);
                const isFrom = isSameCalendarDay(d, fromDate);
                const inRange = isDateWithinRange(d, fromDate, toDate);

                return (
                  <button
                    key={`to_day_${d.getFullYear()}_${d.getMonth()}_${d.getDate()}`}
                    type="button"
                    data-testid={`to-day-${d.getDate()}`}
                    onClick={() => handleSelectToDay(d)}
                    className={`h-8 w-8 rounded-full flex items-center justify-center mx-auto text-xs transition cursor-pointer ${
                      isTo
                        ? 'bg-[#990000] text-white font-bold shadow-2xs'
                        : isFrom
                        ? 'bg-[#990000]/85 text-white font-bold'
                        : inRange
                        ? 'bg-red-50 text-[#990000] font-semibold'
                        : 'text-slate-700 hover:bg-slate-100 font-normal'
                    }`}
                  >
                    {d.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
