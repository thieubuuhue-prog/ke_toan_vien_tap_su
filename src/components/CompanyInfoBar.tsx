import { useState } from 'react';
import { Building2, ChevronDown, ChevronUp, CalendarDays, FileCheck2 } from 'lucide-react';

interface CompanyInfoBarProps {
  companyName: string;
  companyTaxCode: string;
  companyIndustry: string;
  accountingRegime: string;
  workDayLabel: string;
  workDate: string;
  topic: string;
}

export function CompanyInfoBar({
  companyName,
  companyTaxCode,
  companyIndustry,
  accountingRegime,
  workDayLabel,
  workDate,
  topic,
}: CompanyInfoBarProps) {
  const [expanded, setExpanded] = useState(true);

  return (
    <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Compact Always-Visible Header Row */}
        <div className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0F2544] whitespace-nowrap">
              <Building2 className="w-4 h-4 text-[#1D63B8] shrink-0" />
              Thông tin Doanh nghiệp
            </span>
            <span className="text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#0F2544] truncate">{companyName}</span>
            {!expanded && (
              <>
                <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-600 hidden sm:inline tabular-nums">
                  MST: {companyTaxCode}
                </span>
                <span className="text-slate-300 hidden md:inline" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#1D63B8] whitespace-nowrap">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {workDayLabel} ({workDate})
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0F2544] transition-colors whitespace-nowrap shrink-0"
          >
            {expanded ? (
              <>
                Thu gọn
                <ChevronUp className="w-3.5 h-3.5" />
              </>
            ) : (
              <>
                Mở rộng
                <ChevronDown className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>

        {/* Expanded Structured Details Grid */}
        {expanded && (
          <div className="pb-3 pt-1.5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">Tên công ty</div>
              <div className="font-semibold text-[#0F2544] truncate mt-0.5">{companyName}</div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">Mã số thuế</div>
              <div className="font-mono font-semibold text-[#0F2544] tabular-nums mt-0.5">
                {companyTaxCode}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">Ngành nghề</div>
              <div className="font-medium text-slate-700 truncate mt-0.5" title={companyIndustry}>
                {companyIndustry}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <FileCheck2 className="w-3 h-3 text-[#1D63B8]" />
                Chế độ kế toán & Thuế
              </div>
              <div className="font-medium text-slate-700 truncate mt-0.5" title={accountingRegime}>
                {accountingRegime}
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-[#A87A0E]" />
                Ngày làm việc & Chủ đề
              </div>
              <div className="font-semibold text-[#1D63B8] mt-0.5 truncate" title={`${workDayLabel} (${workDate}) – ${topic}`}>
                <span className="font-mono tabular-nums">{workDate}</span>
                <span className="text-slate-400 mx-1" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#0F2544]">{topic}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
