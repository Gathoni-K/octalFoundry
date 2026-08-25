import React, { useState } from 'react';
import { Target, CheckCircle2, Send, AlertTriangle } from 'lucide-react';
import { submitProbeResponse } from '../api/probes';
import type { Probe } from '../api/probes';

interface Props {
  probe: Probe;
  onUpdate: (updated: Probe) => void;
}

const getAssessmentColor = (assessment: Probe["assessment"]) => {
  if (assessment === "solid") return "text-green-600 bg-green-50 border-green-200";
  if (assessment === "partial") return "text-yellow-600 bg-yellow-50 border-yellow-200";
  if (assessment === "weak") return "text-orange-600 bg-orange-50 border-orange-200";
  return "text-gray-600 bg-gray-50 border-gray-200";
};

const getAssessmentText = (assessment: Probe["assessment"]) => {
  if (assessment === "solid") return "Solid Understanding";
  if (assessment === "partial") return "Partial Understanding";
  if (assessment === "weak") return "Needs Review";
  return "Assessed";
};

export const DailyProbeWidget: React.FC<Props> = ({ probe, onUpdate }) => {
  const [response, setResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!response.trim()) return;
    setSubmitting(true);
    try {
      const updatedProbe = await submitProbeResponse(probe.id, response);
      onUpdate(updatedProbe);
    } catch (err) {
      console.error(err);
      alert("Failed to submit probe response.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 w-full shadow-[var(--card-shadow)] hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300">
      <div className="flex items-center gap-2 mb-3">
        <div className="p-1.5 bg-orange-100 rounded-lg">
          <Target size={14} className="text-orange-600" />
        </div>
        <h3 className="font-bold text-[var(--text-app)] text-sm">Daily Concept Probe</h3>
      </div>
      
      <p className="text-sm text-[var(--text-app)] font-medium mb-4 leading-relaxed">
        {probe.question}
      </p>

      {probe.response ? (
        <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
          <div className="bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl p-4">
            <p className="text-xs text-[var(--text-app)]/50 font-bold uppercase tracking-wide mb-2">Your Answer</p>
            <p className="text-sm text-[var(--text-app)]">{probe.response}</p>
          </div>

          {probe.assessment && (
            <div className={`rounded-xl p-4 border ${getAssessmentColor(probe.assessment)}`}>
              <div className="flex items-center gap-2 mb-2">
                {probe.assessment === "solid" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                <p className="font-bold text-sm">{getAssessmentText(probe.assessment)}</p>
              </div>
              <p className="text-sm">{probe.remark}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <textarea
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Type your explanation here..."
            className="w-full text-sm bg-[var(--bg-app)] border border-[var(--nav-border)] rounded-xl p-3 resize-none outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400 text-[var(--text-app)] min-h-[100px]"
          />
          <button
            onClick={handleSubmit}
            disabled={!response.trim() || submitting}
            className="flex items-center justify-center w-full gap-2 px-4 py-2 bg-orange-500 text-white rounded-xl text-sm font-bold hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Evaluating..." : (
              <>
                Submit Response <Send size={14} />
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
