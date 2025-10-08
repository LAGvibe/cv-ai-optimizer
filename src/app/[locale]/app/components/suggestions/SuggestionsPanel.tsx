import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { CVAnalysis, CVSuggestion } from "@/types/cv-analysis";

import { MODIFICATION_TAB_CONFIG, ModificationTab } from "../../models/suggestions";

import { SuggestionList } from "./SuggestionList";

interface SuggestionsPanelProps {
    analysis: CVAnalysis;
    suggestions: CVSuggestion[];
    onCopySuggestion: (suggestion: CVSuggestion) => void;
}

const TAB_ORDER: ModificationTab[] = ["overview", "add", "improve", "rewrite", "correct", "remove"];

export function SuggestionsPanel({
    analysis,
    suggestions,
    onCopySuggestion,
}: SuggestionsPanelProps): React.JSX.Element {
    const [activeTab, setActiveTab] = useState<ModificationTab>("overview");

    const groupedSuggestions = useMemo(() => {
        return suggestions.reduce(
            (acc, suggestion) => {
                acc[suggestion.type].push(suggestion);
                return acc;
            },
            {
                add: [] as CVSuggestion[],
                remove: [] as CVSuggestion[],
                improve: [] as CVSuggestion[],
                rewrite: [] as CVSuggestion[],
                correct: [] as CVSuggestion[],
            },
        );
    }, [suggestions]);

    const jobMatchEntries = analysis.jobMatch
        ? Object.entries(analysis.jobMatch).map(([key, value]) => ({
              label: key === "technicalMatch" ? "Adéquation technique" : key === "experienceMatch" ? "Expérience" : "Soft skills",
              value,
          }))
        : [];

    const renderOverview = () => (
        <div className="space-y-6">
            <div className="card-modern p-8">
                <h3 className="text-2xl font-bold mb-4" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                    Résumé de l'analyse
                </h3>
                <p className="text-lg leading-relaxed" style={{ color: "var(--earth-text)" }}>
                    {analysis.summary}
                </p>
            </div>

            {(analysis.detailedMetrics || jobMatchEntries.length > 0) && (
                <div className="card-modern p-8 space-y-6">
                    {!!jobMatchEntries.length && (
                        <div>
                            <h4 className="text-xl font-bold mb-4" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                                Correspondance avec l'offre
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {jobMatchEntries.map(({ label, value }) => (
                                    <div key={label} className="p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface)", border: "1px solid var(--earth-border)" }}>
                                        <p className="text-xs uppercase tracking-[0.16em] mb-2" style={{ color: "var(--earth-text-muted)" }}>
                                            {label}
                                        </p>
                                        <p className="text-2xl font-bold" style={{ color: "var(--earth-primary)" }}>
                                            {value}%
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {analysis.detailedMetrics && (
                        <div>
                            <h4 className="text-xl font-bold mb-6" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                                Évaluation détaillée
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {Object.entries(analysis.detailedMetrics).map(([key, metric]) => (
                                    <div key={key} className="p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px solid var(--earth-border)" }}>
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-semibold capitalize" style={{ color: "var(--earth-text-secondary)" }}>
                                                {key === "experience"
                                                    ? "Expérience"
                                                    : key === "education"
                                                    ? "Formation"
                                                    : key === "softSkills"
                                                    ? "Soft Skills"
                                                    : "Compétences Tech"}
                                            </span>
                                            <span className="text-lg font-bold" style={{ color: "var(--earth-primary)" }}>
                                                {metric.score}/{metric.maxScore}
                                            </span>
                                        </div>
                                        <div className="w-full h-2 rounded-full mb-3" style={{ backgroundColor: "var(--earth-border)" }}>
                                            <div
                                                className="h-2 rounded-full transition-all duration-500"
                                                style={{
                                                    backgroundColor:
                                                        metric.score >= 8
                                                            ? "var(--earth-gold)"
                                                            : metric.score >= 6
                                                            ? "var(--earth-accent)"
                                                            : "#dc2626",
                                                    width: `${(metric.score / metric.maxScore) * 100}%`,
                                                }}
                                            ></div>
                                        </div>
                                        <p className="text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                            {metric.comment}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="card-modern p-6">
                    <h4 className="text-xl font-bold mb-4" style={{ color: "var(--earth-secondary)", fontFamily: "var(--font-heading)" }}>
                        Points forts
                    </h4>
                    <ul className="space-y-2">
                        {analysis.strengths.map((strength, index) => (
                            <li key={index} className="flex items-start gap-2">
                                <div className="w-2 h-2 rounded-full mt-2" style={{ backgroundColor: "var(--earth-secondary)" }}></div>
                                <span style={{ color: "var(--earth-text)" }}>{strength}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="card-modern p-6">
                    <h4 className="text-xl font-bold mb-4" style={{ color: "var(--earth-accent)", fontFamily: "var(--font-heading)" }}>
                        Points à améliorer
                    </h4>
                    <ul className="space-y-2">
                        {analysis.weaknesses.map((weakness, index) => (
                            <li key={index} className="flex items-start gap-2">
                                <div className="w-2 h-2 rounded-full mt-2" style={{ backgroundColor: "var(--earth-accent)" }}></div>
                                <span style={{ color: "var(--earth-text)" }}>{weakness}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {analysis.missingSkills.length > 0 && (
                <div className="card-modern p-6">
                    <h4 className="text-xl font-bold mb-4" style={{ color: "var(--earth-text)", fontFamily: "var(--font-heading)" }}>
                        Compétences manquantes
                    </h4>
                    <div className="flex flex-wrap gap-2">
                        {analysis.missingSkills.map((skill, index) => (
                            <span
                                key={index}
                                className="px-3 py-1 rounded-full text-sm"
                                style={{
                                    backgroundColor: "var(--earth-light)",
                                    color: "var(--earth-accent)",
                                    border: "1px solid var(--earth-accent)",
                                }}
                            >
                                {skill}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );

    const counts = {
        add: groupedSuggestions.add.length,
        improve: groupedSuggestions.improve.length,
        rewrite: groupedSuggestions.rewrite.length,
        correct: groupedSuggestions.correct.length,
        remove: groupedSuggestions.remove.length,
    };

    return (
        <div className="card-modern p-10">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-3xl font-bold heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                        Feuille de route des modifications
                    </h2>
                    <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                        Passez en revue les recommandations par type d'intervention.
                    </p>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ModificationTab)} className="space-y-8">
                <TabsList className="flex flex-wrap gap-2 justify-start">
                    {TAB_ORDER.map((tab) => {
                        const config = MODIFICATION_TAB_CONFIG[tab];
                        const countBadge = tab === "overview" ? undefined : counts[tab as keyof typeof counts];
                        const isActive = activeTab === tab;

                        return (
                            <TabsTrigger
                                key={tab}
                                value={tab}
                                className={`rounded-full px-4 py-2 text-sm transition-all duration-300 ${
                                    isActive ? "bg-[var(--earth-gold-light)] text-gradient" : "bg-[var(--earth-surface)]"
                                }`}
                                style={{ border: "1px solid var(--earth-border)" }}
                            >
                                <span>{config.label}</span>
                                {typeof countBadge === "number" && (
                                    <span
                                        className="ml-2 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold"
                                        style={{ backgroundColor: "var(--earth-gold-light)", color: "var(--earth-secondary)" }}
                                    >
                                        {countBadge}
                                    </span>
                                )}
                            </TabsTrigger>
                        );
                    })}
                </TabsList>

                <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                    {MODIFICATION_TAB_CONFIG[activeTab].description}
                </p>

                <TabsContent value="overview" className="mt-2">
                    {renderOverview()}
                </TabsContent>

                <TabsContent value="add" className="mt-2">
                    <SuggestionList
                        suggestions={groupedSuggestions.add}
                        emptyMessage="Aucun ajout recommandé pour cette analyse."
                        onCopy={onCopySuggestion}
                    />
                </TabsContent>

                <TabsContent value="improve" className="mt-2">
                    <SuggestionList
                        suggestions={groupedSuggestions.improve}
                        emptyMessage="Aucune optimisation n'est nécessaire."
                        onCopy={onCopySuggestion}
                    />
                </TabsContent>

                <TabsContent value="rewrite" className="mt-2">
                    <SuggestionList
                        suggestions={groupedSuggestions.rewrite}
                        emptyMessage="Pas de réécriture spécifique proposée."
                        onCopy={onCopySuggestion}
                    />
                </TabsContent>

                <TabsContent value="correct" className="mt-2">
                    <SuggestionList
                        suggestions={groupedSuggestions.correct}
                        emptyMessage="Aucune correction détectée."
                        onCopy={onCopySuggestion}
                    />
                </TabsContent>

                <TabsContent value="remove" className="mt-2">
                    <SuggestionList
                        suggestions={groupedSuggestions.remove}
                        emptyMessage="Rien à retirer de votre CV pour cette analyse."
                        onCopy={onCopySuggestion}
                    />
                </TabsContent>
            </Tabs>
        </div>
    );
}
