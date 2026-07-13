import React, { useState } from 'react';
import { ShieldAlert, ArrowRight } from 'lucide-react';

interface ModuleItem {
  id: string;
  name: string;
  code: string;
}

interface DebtBlockedData {
  isBlocked: boolean;
  daysBehind: number;
  requiredModules: ModuleItem[];
}

export default function DeptDaysOverlay() {
  // Local state with mock payload matching your dashboard context
  const [lockoutState, setLockoutState] = useState<DebtBlockedData>({
    isBlocked: true,
    daysBehind: 12,
    requiredModules: [
      { id: '1', code: 'EMT 311', name: 'Electromagnetic Field Theory' },
      { id: '2', code: 'ICS 312', name: 'Signals and Systems' },
      { id: '3', code: 'ECE 313', name: 'Instrumentation Electronics' },
    ],
  });

  if (!lockoutState.isBlocked) return null;

  return (
    <div className="fixed top-0 bottom-0 inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-lg p-8 bg-white border border-gray-200 rounded-2xl shadow-xl m-4 text-center">

        {/* Sync Indicator - Matching the project layout patterns */}
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-500 mb-5">
          <ShieldAlert className="w-7 h-7" />
        </div>

        {/* Header styling derived from your dashboard header */}
        <h2 className="text-2xl font-bold text-gray-800 tracking-tight">
          Account Temporarily Suspended
        </h2>

        <p className="mt-3 text-gray-500 text-sm leading-relaxed">
          Your dashboard access has been restricted because your student account is running{' '}
          <span className="font-semibold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-100">
            {lockoutState.daysBehind} debt days
          </span>{' '}
          behind schedule.
        </p>

        <div className="my-6 border-t border-gray-100" />

        {/* Clean, high-contrast module list matching your structural layout */}
        <div className="text-left">
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <span className="w-1.5 h-3 bg-orange-500 rounded-full"></span>
            Prerequisite Modules To Complete:
          </h4>

          <ul className="space-y-3">
            {lockoutState.requiredModules.map((module) => (
              <li
                key={module.id}
                className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-100 rounded-xl hover:border-gray-200 transition-colors"
              >
                <span className="text-xs font-mono font-semibold text-gray-600 bg-white border border-gray-200 px-2 py-1 rounded">
                  {module.code}
                </span>
                <span className="text-sm font-medium text-gray-700 truncate">
                  {module.name}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Button using your main brand variant (bg-orange-500) */}
        <div className="mt-8 flex flex-col gap-3">
          <button
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-orange-500 text-white rounded-xl text-sm font-medium cursor-pointer hover:bg-orange-600 transition"
          >
            Resolve Outstanding Billing
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Subtle Dev Toggle so you can hide it while building without code removal */}
          <button
            onClick={() => setLockoutState(prev => ({ ...prev, isBlocked: false }))}
            className="text-xs text-gray-400 hover:text-gray-500 underline transition cursor-pointer"
          >
            Bypass Lockout (Dev Debug)
          </button>
        </div>

      </div>
    </div>
  );
}
