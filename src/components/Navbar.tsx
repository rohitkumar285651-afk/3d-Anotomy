import { BookOpen, GitCompare, GraduationCap, Info, Menu, Orbit, Sparkles } from 'lucide-react';
import { useAnatomyStore } from '../store/anatomyStore';
import type { AppMode, SexModel } from '../types/anatomy';

export function Navbar() {
  const activeMode = useAnatomyStore((s) => s.activeMode);
  const sex = useAnatomyStore((s) => s.sex);
  const isMobileSidebarOpen = useAnatomyStore((s) => s.isMobileSidebarOpen);
  const setActiveMode = useAnatomyStore((s) => s.setActiveMode);
  const setSex = useAnatomyStore((s) => s.setSex);
  const setCompareOpen = useAnatomyStore((s) => s.setCompareOpen);
  const setAttributionOpen = useAnatomyStore((s) => s.setAttributionOpen);
  const setMobileSidebarOpen = useAnatomyStore((s) => s.setMobileSidebarOpen);

  const modes: Array<{ id: AppMode; label: string; icon: typeof Orbit }> = [
    { id: 'explorer', label: '3D Explorer', icon: Orbit },
    { id: 'learning', label: 'Learning Mode', icon: BookOpen },
    { id: 'quiz', label: 'Quiz Challenge', icon: GraduationCap },
  ];

  const handleSexSwitch = (nextSex: SexModel) => {
    if (nextSex === sex) return;
    setSex(nextSex);
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-1.5 border-b border-slate-800/80 bg-slate-950/90 px-2.5 backdrop-blur-xl sm:gap-2 sm:px-4">
      {/* Brand + Mobile drawer toggle */}
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(!isMobileSidebarOpen)}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-300 md:hidden sm:h-9 sm:w-9"
          aria-label="Toggle anatomy sidebar"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/20 to-sky-600/20 ring-1 ring-cyan-400/35 sm:h-8 sm:w-8">
            <svg viewBox="0 0 32 32" className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true">
              <circle cx="16" cy="16" r="11" fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="4 2" />
              <ellipse cx="16" cy="16" rx="5.5" ry="11" fill="none" stroke="#22d3ee" strokeWidth="1.4" />
              <circle cx="16" cy="16" r="3" fill="#06b6d4" />
            </svg>
          </div>
          <div className="hidden leading-tight sm:block">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold tracking-tight text-slate-100 md:text-base">
                AnatoSphere 3D
              </span>
              <span className="hidden rounded-full border border-cyan-500/30 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300 lg:inline-flex items-center gap-0.5">
                <Sparkles className="h-2.5 w-2.5" /> Medical Atlas
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 md:block">
              Explore the Human Body in True 3D
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <nav
        aria-label="Application Modes"
        className="flex shrink-0 items-center rounded-xl border border-slate-800 bg-slate-900/85 p-0.5 sm:p-1"
      >
        {modes.map((m) => {
          const Icon = m.icon;
          const active = activeMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveMode(m.id)}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs ${
                active
                  ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden md:inline">{m.label}</span>
              <span className="md:hidden">{m.id === 'explorer' ? '3D' : m.id === 'learning' ? 'Learn' : 'Quiz'}</span>
            </button>
          );
        })}
      </nav>

      {/* Right utilities: Male/Female switcher + Compare + Credits */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div
          role="group"
          aria-label="Anatomical Model Sex"
          className="flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-0.5"
        >
          <button
            type="button"
            onClick={() => handleSexSwitch('male')}
            className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition sm:px-2 sm:text-xs ${
              sex === 'male'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Complete Adult Male 3D Atlas (3,898 segmented structures)"
          >
            <span className="sm:hidden">M</span>
            <span className="hidden sm:inline">Male</span>
          </button>
          <button
            type="button"
            onClick={() => handleSexSwitch('female')}
            className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition sm:px-2 sm:text-xs ${
              sex === 'female'
                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Adult Female Reference Atlas (pelvis, internal & female reproductive organs)"
          >
            <span className="sm:hidden">F</span>
            <span className="hidden sm:inline">Female</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCompareOpen(true)}
          className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2 text-xs font-medium text-slate-300 transition hover:border-cyan-500/40 hover:bg-slate-800 hover:text-cyan-300 sm:h-8 sm:px-2.5"
          title="Compare two anatomical structures side by side"
          aria-label="Compare anatomical structures"
        >
          <GitCompare className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Compare</span>
        </button>

        <button
          type="button"
          onClick={() => setAttributionOpen(true)}
          className="hidden h-8 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white sm:inline-flex"
          title="Dataset Scope, Licenses & Medical Attribution"
          aria-label="Dataset Credits and Scope"
        >
          <Info className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Credits</span>
        </button>
      </div>
    </header>
  );
}
