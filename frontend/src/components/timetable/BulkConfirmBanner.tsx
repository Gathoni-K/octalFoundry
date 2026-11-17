import React, { useState } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import type { Module } from "../../store/StoreGlobleState";
import { useModuleStore } from "../../store/StoreGlobleState";
import { confirmSession } from "../../api/timetable";

interface Props {
    modules: Module[];
}

export const BulkConfirmBanner: React.FC<Props> = ({ modules }) => {
    const updateModule = useModuleStore((state) => state.updateModule);

    const [isPrompting, setIsPrompting] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    const highConfidenceUnconfirmed = modules.filter(
        (m) => !m.confirmed && m.certainty === "high"
    );

    if (highConfidenceUnconfirmed.length === 0 && !statusMessage) {
        return null;
    }

    const count = highConfidenceUnconfirmed.length;

    const handleConfirmAll = async () => {
        setIsProcessing(true);
        setStatusMessage(null);

        let successCount = 0;
        let failureCount = 0;

        // Execute sequentially to respect rate limits and order
        for (const item of highConfidenceUnconfirmed) {
            try {
                await confirmSession(item.id, {});
                updateModule(item.id, { confirmed: true, reviewStatus: "confirmed" });
                successCount++;
            } catch (err) {
                console.error(`Failed to bulk-confirm session ${item.id}:`, err);
                failureCount++;
            }
        }

        setIsProcessing(false);
        setIsPrompting(false);

        if (failureCount === 0) {
            setStatusMessage(`Successfully confirmed all ${successCount} high-confidence classes.`);
        } else {
            setStatusMessage(
                `Confirmed ${successCount} classes. ${failureCount} failed to confirm; please review them individually.`
            );
        }
    };

    if (count === 0 && statusMessage) {
        return (
            <div
                role="status"
                className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center justify-between"
            >
                <span>{statusMessage}</span>
                <button
                    type="button"
                    onClick={() => setStatusMessage(null)}
                    className="text-xs underline hover:opacity-80 min-h-[44px] px-2 cursor-pointer"
                >
                    Dismiss
                </button>
            </div>
        );
    }

    return (
        <div
            role="region"
            aria-label="Bulk confirmation"
            className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in duration-200"
        >
            <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <CheckCheck size={18} className="text-primary" aria-hidden="true" />
                </div>
                <div>
                    <p className="text-xs font-bold text-[var(--text-app)]">
                        {count} high-confidence {count === 1 ? "class" : "classes"} ready
                    </p>
                    <p className="text-[11px] text-[var(--text-app)]/60">
                        These classes were extracted with high certainty.
                    </p>
                </div>
            </div>

            {!isPrompting ? (
                <button
                    type="button"
                    onClick={() => setIsPrompting(true)}
                    disabled={isProcessing}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-bold text-white bg-primary hover:brightness-110 active:scale-95 rounded-lg transition-all shadow-sm shadow-primary/20 min-h-[44px] cursor-pointer"
                >
                    Confirm all high-confidence ({count})
                </button>
            ) : (
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end animate-in fade-in duration-150">
                    <span className="text-xs font-medium text-[var(--text-app)]/80">
                        Confirm {count} {count === 1 ? "unit" : "units"}?
                    </span>
                    <button
                        type="button"
                        onClick={handleConfirmAll}
                        disabled={isProcessing}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-primary hover:brightness-110 active:scale-95 rounded-lg transition-all min-h-[44px] cursor-pointer disabled:opacity-50"
                    >
                        {isProcessing ? (
                            <>
                                <Loader2 size={13} className="animate-spin" />
                                <span>Confirming…</span>
                            </>
                        ) : (
                            <span>Yes, Confirm All</span>
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setIsPrompting(false)}
                        disabled={isProcessing}
                        className="px-3 py-1.5 text-xs text-[var(--text-app)]/60 hover:text-[var(--text-app)] min-h-[44px] cursor-pointer"
                    >
                        Cancel
                    </button>
                </div>
            )}
        </div>
    );
};
