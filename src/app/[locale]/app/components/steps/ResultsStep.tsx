import { ReactNode } from "react";
import { Eye } from "lucide-react";

import { CVAnalysis, CVSuggestion } from "@/types/cv-analysis";

import { SuggestionsPanel } from "../suggestions/SuggestionsPanel";

interface ResultsStepProps {
    analysis: CVAnalysis;
    suggestions: CVSuggestion[];
    onCopySuggestion: (suggestion: CVSuggestion) => void;
    additionalContent?: ReactNode;
}

export function ResultsStep({
    analysis,
    suggestions,
    onCopySuggestion,
    additionalContent,
}: ResultsStepProps): React.JSX.Element {
    const criticalCount = suggestions.filter((suggestion) => suggestion.priority === "critique").length;

    return (
        <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 animate-fade-in-up">
                <div className="flex items-center justify-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--earth-gold-gradient)" }}>
                        <Eye className="w-6 h-6" style={{ color: "var(--earth-primary)" }} />
                    </div>
                    <h1 className="text-4xl font-bold heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                        Analyse terminée
                    </h1>
                </div>
                <p className="text-xl mb-4" style={{ color: "var(--earth-text-secondary)" }}>
                    Voici les suggestions pour optimiser votre CV
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-8" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px solid var(--earth-gold)" }}>
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--earth-gold)" }}></div>
                    <span className="text-sm font-medium text-gradient">Analyse terminée</span>
                </div>

                <div className="max-w-md mx-auto p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)" }}>
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span style={{ color: "var(--earth-text-secondary)" }}>Progression</span>
                        <span style={{ color: "var(--earth-text-muted)" }}>Étape 3/3</span>
                    </div>
                    <div className="w-full h-2 rounded-full" style={{ backgroundColor: "var(--earth-border)" }}>
                        <div className="h-2 rounded-full transition-all duration-500" style={{ backgroundColor: "var(--earth-gold)", width: "100%" }}></div>
                    </div>
                </div>
            </div>

            <div className="mt-12 space-y-12">
                <SuggestionsPanel
                    analysis={analysis}
                    suggestions={suggestions}
                    onCopySuggestion={onCopySuggestion}
                />

                {additionalContent}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="card-modern p-6 text-center">
                        <div className="text-2xl font-bold text-gradient mb-2">{analysis.score}%</div>
                        <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>Score de correspondance</p>
                    </div>
                    <div className="card-modern p-6 text-center">
                        <div className="text-2xl font-bold text-gradient mb-2">{suggestions.length}</div>
                        <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>Suggestions trouvées</p>
                    </div>
                    <div className="card-modern p-6 text-center">
                        <div className="text-2xl font-bold text-gradient mb-2">{criticalCount}</div>
                        <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>Améliorations critiques</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
