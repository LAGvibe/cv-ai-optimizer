import { CVSuggestion } from "@/types/cv-analysis";

import { getSuggestionKey } from "../../models/suggestions";

import { SuggestionCard } from "./SuggestionCard";

interface SuggestionListProps {
    suggestions: CVSuggestion[];
    emptyMessage: string;
    onCopy: (suggestion: CVSuggestion) => void;
}

export function SuggestionList({ suggestions, emptyMessage, onCopy }: SuggestionListProps): React.JSX.Element {
    if (suggestions.length === 0) {
        return (
            <div className="card-modern p-8 text-center" style={{ backgroundColor: "var(--earth-surface)", border: "1px dashed var(--earth-border)" }}>
                <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                    {emptyMessage}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {suggestions.map((suggestion, index) => {
                const key = getSuggestionKey(suggestion);

                return (
                    <SuggestionCard
                        key={key}
                        suggestion={suggestion}
                        index={index}
                        onCopy={() => onCopy(suggestion)}
                    />
                );
            })}
        </div>
    );
}
