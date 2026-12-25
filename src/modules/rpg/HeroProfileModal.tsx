import { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Check, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import type { HeroGender } from '../../types/rpg';

interface HeroProfileModalProps {
  onClose: () => void;
}

export function HeroProfileModal({ onClose }: HeroProfileModalProps) {
  const { heroGender, heroName, targetBand, examDate, setHeroProfile, setTargetBand, setExamDate } =
    useGameStore();

  const [gender, setGender] = useState<HeroGender>(heroGender);
  const [name, setName] = useState(heroName);

  const handleSave = () => {
    setHeroProfile(gender, name);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg rounded-3xl bg-slate-900 border-2 border-amber-400/40 text-white p-5 sm:p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-black">Offer 猎人角色档案</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Gender / Anime Portrait Picker */}
        <div>
          <label className="text-xs font-bold text-slate-400 block mb-2.5">
            选择二次元少年/少女主角形象：
          </label>
          <div className="grid grid-cols-2 gap-3.5">
            {(
              [
                { id: 'boy' as const, label: '少年猎人（风衣怀表）', img: './art/hero_boy.jpg' },
                { id: 'girl' as const, label: '少女猎人（贝雷魔导书）', img: './art/hero_girl.jpg' },
              ] as const
            ).map((opt) => {
              const active = gender === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGender(opt.id)}
                  className={`rounded-2xl overflow-hidden border-2 transition-all text-left ${
                    active
                      ? 'border-amber-400 ring-2 ring-amber-400/35 bg-amber-400/10'
                      : 'border-slate-700 bg-slate-950/60 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-slate-950">
                    <img
                      src={opt.img}
                      alt={opt.label}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="p-2.5 flex items-center justify-between text-xs font-bold">
                    <span>{opt.label}</span>
                    {active && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name + Target Band + Exam Date */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-bold text-slate-400 block mb-1">猎人代号 / 昵称</label>
            <input
              type="text"
              maxLength={14}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-sm font-bold text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-bold">目标 Band：</span>
              {[6.5, 7.0, 7.5, 8.0].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setTargetBand(b)}
                  className={`px-2.5 py-1 rounded-lg font-black ${
                    targetBand === b ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {b.toFixed(1)}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-bold">考试日期：</span>
              <input
                type="date"
                value={examDate}
                onChange={(e) => e.target.value && setExamDate(e.target.value)}
                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white"
              />
            </label>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-sm"
        >
          保存主角形象并返回伦敦
        </button>
      </motion.div>
    </div>
  );
}
