import { ChangeEvent } from "react";
import { AlertCircle, ChevronRight, FileText, FileUp, Loader2, Target, Upload, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TextExtractionResponse } from "@/types/cv-analysis";

interface AnalyzeStepProps {
    jobDescription: string;
    onJobDescriptionChange: (event: ChangeEvent<HTMLTextAreaElement>) => void;
    extractionResult: TextExtractionResponse | null;
    isAnalyzing: boolean;
    onAnalyze: () => Promise<void> | void;
    onReset: () => void;
}

export function AnalyzeStep({
    jobDescription,
    onJobDescriptionChange,
    extractionResult,
    isAnalyzing,
    onAnalyze,
    onReset,
}: AnalyzeStepProps): React.JSX.Element {
    const hasExtraction = Boolean(extractionResult);

    return (
        <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12 animate-fade-in-up">
                <h1 className="text-4xl font-bold mb-6 heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                    Configuration
                </h1>
                <p className="text-xl mb-8" style={{ color: "var(--earth-text-secondary)" }}>
                    Ajoutez l'offre d'emploi pour l'analyse
                </p>

                <div className="max-w-md mx-auto p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)" }}>
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span style={{ color: "var(--earth-text-secondary)" }}>Progression</span>
                        <span style={{ color: "var(--earth-text-muted)" }}>Étape 2/3</span>
                    </div>
                    <div className="w-full h-2 rounded-full" style={{ backgroundColor: "var(--earth-border)" }}>
                        <div className="h-2 rounded-full transition-all duration-500" style={{ backgroundColor: "var(--earth-gold)", width: "66%" }}></div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="card-modern p-8">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--earth-gold-gradient)" }}>
                            <Target className="w-6 h-6" style={{ color: "var(--earth-primary)" }} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                                Offre d'emploi
                            </h2>
                            <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                Description du poste
                            </p>
                        </div>
                    </div>
                    <Textarea
                        placeholder={`Collez ici la description complète du poste...

Exemple :
• Intitulé du poste
• Missions principales
• Compétences requises
• Expérience demandée
• Technologies utilisées`}
                        value={jobDescription}
                        onChange={onJobDescriptionChange}
                        className="min-h-[400px] resize-none focus-ring rounded-xl"
                        style={{ backgroundColor: "var(--earth-surface-elevated)", borderColor: "var(--earth-border)", color: "var(--earth-text)", fontFamily: "var(--font-body)" }}
                    />
                    <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px solid var(--earth-border)" }}>
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 mt-0.5 icon-gold" />
                            <div>
                                <p className="text-sm font-medium mb-1" style={{ color: "var(--earth-text-secondary)" }}>
                                    Information
                                </p>
                                <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                    Plus la description est détaillée, plus l'analyse sera précise.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-modern p-8">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: "var(--earth-gold-gradient)" }}>
                            <FileText className="w-6 h-6" style={{ color: "var(--earth-primary)" }} />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                                Votre CV
                            </h2>
                            <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                Document à analyser
                            </p>
                        </div>
                    </div>

                    {hasExtraction && extractionResult && (
                        <div className="mb-8 p-6 rounded-2xl card-elevated">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: "var(--earth-surface)", border: "2px solid var(--earth-gold)" }}>
                                    <FileUp className="w-6 h-6 icon-gold" />
                                </div>
                                <div className="flex-1">
                                    <p className="font-semibold text-lg" style={{ color: "var(--earth-text)", fontFamily: "var(--font-heading)" }}>
                                        {extractionResult.fileName}
                                    </p>
                                    <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                        {(extractionResult.fileSize / 1024).toFixed(1)} KB • {extractionResult.textLength} caractères • Prêt pour l'analyse
                                    </p>
                                </div>
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: "var(--earth-gold)" }}></div>
                            </div>

                            <div className="mt-4 p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px solid var(--earth-border)" }}>
                                <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                                    Texte extrait du PDF :
                                </h4>
                                <div className="max-h-48 overflow-y-auto text-sm leading-relaxed" style={{ color: "var(--earth-text)" }}>
                                    {extractionResult.text}
                                </div>
                            </div>
                        </div>
                    )}

                    {hasExtraction && (
                        <div className="space-y-4 mb-8">
                            <Button
                                onClick={() => void onAnalyze()}
                                disabled={!jobDescription.trim() || isAnalyzing}
                                size="lg"
                                className="btn-primary w-full text-lg py-4 focus-ring"
                            >
                                {isAnalyzing ? (
                                    <>
                                        <Loader2 className="w-6 h-6 mr-3 animate-spin" />
                                        Analyse en cours...
                                    </>
                                ) : (
                                    <>
                                        <Zap className="w-6 h-6 mr-3" />
                                        Lancer l'analyse
                                        <ChevronRight className="w-5 h-5 ml-2" />
                                    </>
                                )}
                            </Button>

                            <Button
                                onClick={onReset}
                                variant="outline"
                                className="w-full py-3 focus-ring rounded-xl transition-all duration-300"
                                style={{ borderColor: "var(--earth-border-strong)", color: "var(--earth-text-secondary)" }}
                            >
                                <Upload className="w-4 h-4 mr-2" />
                                Changer de CV
                            </Button>
                        </div>
                    )}

                    {!hasExtraction && (
                        <div className="p-6 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px dashed var(--earth-border)" }}>
                            <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                Uploadez un CV pour commencer l'analyse.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
