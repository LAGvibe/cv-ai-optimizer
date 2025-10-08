import { Button } from "@/components/ui/button";
import { CVSuggestion } from "@/types/cv-analysis";

import { PRIORITY_META, SUGGESTION_TYPE_META } from "../../models/suggestions";
import { Copy } from "lucide-react";

interface SuggestionCardProps {
    suggestion: CVSuggestion;
    index: number;
    onCopy: () => void;
}

export function SuggestionCard({ suggestion, index, onCopy }: SuggestionCardProps): React.JSX.Element {
    const typeMeta = SUGGESTION_TYPE_META[suggestion.type];
    const priorityMeta = PRIORITY_META[suggestion.priority];
    const TypeIcon = typeMeta.icon;
    const anchorLocation: string[] = [];

    if (typeof suggestion.anchor?.pageHint === "number" && !Number.isNaN(suggestion.anchor.pageHint)) {
        anchorLocation.push(`Page ${suggestion.anchor.pageHint}`);
    }

    if (suggestion.anchor?.sectionHint) {
        anchorLocation.push(suggestion.anchor.sectionHint);
    }

    return (
        <div
            className="p-5 rounded-xl border-l-4 transition-transform duration-200 hover:-translate-y-1"
            style={{
                background: priorityMeta.background,
                borderLeftColor: priorityMeta.border,
                boxShadow: priorityMeta.shadow,
                opacity: 1,
            }}
        >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                    <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold"
                        style={{
                            backgroundColor: "var(--earth-surface)",
                            color: priorityMeta.border,
                            border: `1px solid ${priorityMeta.border}`,
                        }}
                    >
                        {(index + 1).toString().padStart(2, "0")}
                    </span>
                    <span
                        className="flex items-center gap-2 text-xs font-semibold px-3 py-1 rounded-full border"
                        style={{
                            backgroundColor: typeMeta.bg,
                            color: typeMeta.text,
                            borderColor: typeMeta.border,
                        }}
                    >
                        <TypeIcon className="w-4 h-4" />
                        {typeMeta.label}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${priorityMeta.badgeClass}`}>
                        {priorityMeta.label}
                    </span>
                </div>
            </div>
            <h4 className="text-lg font-semibold mb-2" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                {suggestion.suggestion}
            </h4>
            <p className="text-xs uppercase tracking-[0.16em] mb-3" style={{ color: "var(--earth-text-muted)" }}>
                Zone ciblée&nbsp;: {suggestion.section}
            </p>
            {anchorLocation.length > 0 && (
                <p className="text-xs mb-3" style={{ color: "var(--earth-text-muted)" }}>
                    Repère PDF&nbsp;: {anchorLocation.join(" • ")}
                </p>
            )}
            {suggestion.text && (
                <div className="p-3 rounded-lg mb-3" style={{ backgroundColor: "var(--earth-surface)", border: "1px dashed var(--earth-border)" }}>
                    <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: "var(--earth-text-muted)" }}>
                        Constat actuel
                    </p>
                    <p className="text-sm" style={{ color: "var(--earth-text)" }}>
                        {suggestion.text}
                    </p>
                </div>
            )}
            {suggestion.rationale && (
                <p className="text-sm mb-2" style={{ color: "var(--earth-text-muted)" }}>
                    <strong>Pourquoi :</strong> {suggestion.rationale}
                </p>
            )}
            {suggestion.impact && (
                <p className="text-sm mb-2" style={{ color: "var(--earth-text-muted)" }}>
                    <strong>Impact :</strong> {suggestion.impact}
                </p>
            )}
            {suggestion.exactReplacement && (
                <div className="mt-3 p-3 rounded-lg" style={{ backgroundColor: "var(--earth-surface)", border: "1px solid var(--earth-gold)" }}>
                    <p className="text-xs font-semibold mb-1" style={{ color: "var(--earth-primary)" }}>
                        Formulation exacte à copier
                    </p>
                    <p className="text-sm font-mono" style={{ color: "var(--earth-text)" }}>
                        "{suggestion.exactReplacement}"
                    </p>
                </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
                <Button
                    onClick={onCopy}
                    variant="outline"
                    className="rounded-xl focus-ring"
                    style={{
                        borderColor: "var(--earth-border-strong)",
                        color: "var(--earth-primary)",
                        backgroundColor: "var(--earth-surface)",
                    }}
                >
                    <Copy className="w-4 h-4 mr-2" />
                    Copier
                </Button>
            </div>
        </div>
    );
}
