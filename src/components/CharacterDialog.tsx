import { useState } from 'react';
import { motion } from 'motion/react';
import { OFFICE_ASSETS } from '../data/accountingData';
import { CharacterId } from '../types/game';
import { CheckCircle2, AlertTriangle, HelpCircle, MessageSquare } from 'lucide-react';

interface CharacterDialogProps {
  character: CharacterId;
  mood?: 'neutral' | 'happy' | 'alert' | 'thinking';
  message: string;
  sublabel?: string;
  companyName?: string;
}

export function CharacterDialog({
  character,
  mood = 'neutral',
  message,
  sublabel,
  companyName,
}: CharacterDialogProps) {
  const [imgError, setImgError] = useState(false);
  const info = OFFICE_ASSETS.characters[character];

  const moodConfig = {
    neutral: {
      icon: MessageSquare,
      label: 'Hướng dẫn nghiệp vụ',
      tone: 'text-[#1D63B8]',
    },
    happy: {
      icon: CheckCircle2,
      label: 'Đánh giá tích cực',
      tone: 'text-emerald-700',
    },
    alert: {
      icon: AlertTriangle,
      label: 'Lưu ý kiểm tra lại',
      tone: 'text-amber-700',
    },
    thinking: {
      icon: HelpCircle,
      label: 'Gợi ý chuyên môn',
      tone: 'text-[#A87A0E]',
    },
  }[mood];

  const MoodIcon = moodConfig.icon;

  return (
    <motion.div
      key={`${character}-${mood}-${message.slice(0, 24)}`}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white border border-slate-200 rounded-xl p-4 soft-3d-surface"
    >
      <motion.div
        animate={
          mood === 'happy'
            ? { scale: [1, 1.05, 1] }
            : mood === 'alert'
              ? { x: [0, -3, 3, 0] }
              : { y: [0, -2, 0] }
        }
        transition={{ duration: 0.45 }}
        className="w-16 h-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0"
      >
        {!imgError ? (
          <img
            src={info.avatar}
            alt={`${info.name} – ${info.role}`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#0F2544] text-white font-semibold text-lg">
            {info.name.slice(0, 2)}
          </div>
        )}
      </motion.div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
          <span className="font-semibold text-[#0F2544] text-sm">{info.name}</span>
          <span aria-hidden="true">·</span>
          <span>{info.role}</span>
          {companyName && (
            <>
              <span aria-hidden="true">·</span>
              <span>{companyName}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className={`inline-flex items-center gap-1 font-medium ${moodConfig.tone}`}>
            <MoodIcon className="w-3.5 h-3.5" />
            {sublabel || moodConfig.label}
          </span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">{message}</p>
      </div>
    </motion.div>
  );
}
