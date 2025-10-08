"use client";

import { ChangeEvent, DragEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { extractTextFromFile, analyzeCV } from "@/lib/cv-api";
import { CVAnalysis, CVSuggestion, TextExtractionResponse } from "@/types/cv-analysis";

import { AppFooter } from "./components/layout/AppFooter";
import { AppHeader } from "./components/layout/AppHeader";
import { AnalyzeStep } from "./components/steps/AnalyzeStep";
import { ResultsStep } from "./components/steps/ResultsStep";
import { UploadStep } from "./components/steps/UploadStep";
import { PdfPreview } from "./components/pdf/PdfPreview";
import { AppState } from "./models/app";
import { PRIORITY_ORDER, getSuggestionKey } from "./models/suggestions";
import { copyToClipboard } from "./utils/clipboard";
import { sanitizeInputText } from "@/lib/sanitize";

export default function AppPage(): React.JSX.Element {
    const [appState, setAppState] = useState<AppState>("upload");
    const [pdfUrl, setPdfUrl] = useState<string | null>(null);
    const [cvText, setCvText] = useState<string>("");
    const [jobDescription, setJobDescription] = useState<string>("");
    const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
    const [isExtracting, setIsExtracting] = useState<boolean>(false);
    const [analysisResult, setAnalysisResult] = useState<CVAnalysis | null>(null);
    const [extractionResult, setExtractionResult] = useState<TextExtractionResponse | null>(null);
    const [isDragOver, setIsDragOver] = useState<boolean>(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        return () => {
            if (pdfUrl) {
                URL.revokeObjectURL(pdfUrl);
            }
        };
    }, [pdfUrl]);

    const sortedSuggestions = useMemo(() => {
        if (!analysisResult) {
            return [] as CVSuggestion[];
        }

        return [...analysisResult.suggestions].sort(
            (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
        );
    }, [analysisResult]);

    const resetApp = useCallback((): void => {
        setAppState("upload");
        setPdfUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
        });
        setCvText("");
        setJobDescription("");
        setIsAnalyzing(false);
        setIsExtracting(false);
        setAnalysisResult(null);
        setExtractionResult(null);
    }, []);

    const processFile = useCallback(async (file: File): Promise<void> => {
        setPdfUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(file);
        });
        setIsExtracting(true);

        try {
            toast.loading("Extraction du texte en cours...", { id: "extract" });

            const result = await extractTextFromFile(file);
            setCvText(result.text);
            setExtractionResult(result);

            toast.success("CV importé avec succès !", { id: "extract" });
            setAppState("analyze");
        } catch (error) {
            console.error("Erreur extraction:", error);
            toast.error(error instanceof Error ? error.message : "Erreur lors de l'extraction", { id: "extract" });
            setPdfUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
            });
        } finally {
            setIsExtracting(false);
        }
    }, []);

    const handleFileUpload = useCallback(
        async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
            const file = event.target.files?.[0];
            if (!file) return;
            await processFile(file);
        },
        [processFile],
    );

    const handleDragOver = useCallback((event: DragEvent<HTMLDivElement>): void => {
        event.preventDefault();
        if (!isExtracting) {
            setIsDragOver(true);
        }
    }, [isExtracting]);

    const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>): void => {
        event.preventDefault();
        setIsDragOver(false);
    }, []);

    const handleDrop = useCallback(
        async (event: DragEvent<HTMLDivElement>): Promise<void> => {
            if (isExtracting) return;

            const files = event.dataTransfer.files;
            setIsDragOver(false);

            if (files.length > 0) {
                await processFile(files[0]);
            }
        },
        [isExtracting, processFile],
    );

    const handleJobDescriptionChange = useCallback((event: ChangeEvent<HTMLTextAreaElement>): void => {
        const sanitizedValue = sanitizeInputText(event.target.value, { collapseWhitespace: false });
        setJobDescription(sanitizedValue);
    }, []);

    const handleAnalyze = useCallback(async (): Promise<void> => {
        if (!cvText || !jobDescription.trim()) {
            toast.error("Veuillez uploader un CV et saisir une offre d'emploi");
            return;
        }

        setIsAnalyzing(true);

        try {
            toast.loading("Analyse en cours...", {
                id: "analyze",
                description: "Cela peut prendre jusqu'à une minute selon la longueur du CV.",
            });

            const result = await analyzeCV(cvText, jobDescription);
            setAnalysisResult(result.analysis);

            if (process.env.NODE_ENV === "development") {
                toast.success("Analyse terminée ! (Mode dev - Rate limiting désactivé)", {
                    id: "analyze",
                    duration: 3000,
                });
            } else {
                toast.success("Analyse terminée !", { id: "analyze" });
            }

            setAppState("results");
        } catch (error) {
            console.error("Erreur analyse:", error);

            if (error instanceof Error && error.message.includes("Quota dépassé")) {
                toast.error(error.message, {
                    id: "analyze",
                    duration: 8000,
                    description: "Limite de 5 analyses par semaine atteinte",
                });
            } else {
                toast.error(error instanceof Error ? error.message : "Erreur lors de l'analyse", { id: "analyze" });
            }
        } finally {
            setIsAnalyzing(false);
        }
    }, [cvText, jobDescription]);

    const copySuggestionToClipboard = useCallback(async (suggestion: CVSuggestion): Promise<void> => {
        const textToCopy = suggestion.exactReplacement ?? suggestion.suggestion;
        const key = getSuggestionKey(suggestion);

        try {
            await copyToClipboard(textToCopy);
            toast.success("Suggestion copiée dans le presse-papiers", {
                id: `copy-${key}`,
                description: suggestion.exactReplacement ? "Formulation recommandée" : "Suggestion générique copiée",
            });
        } catch (error) {
            console.error("Clipboard copy failed", error);
            toast.error("Impossible de copier la suggestion", {
                id: `copy-error-${key}`,
                description: "Copiez-la manuellement depuis la carte.",
            });
        }
    }, []);

    const showUpload = appState === "upload";
    const showAnalyze = appState === "analyze";
    const showResults = appState === "results" && analysisResult;

    return (
        <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #fafafa 0%, #ddca7d 100%)", color: "var(--earth-text)" }}>
            <AppHeader />

            <main className="container mx-auto px-6 py-12">
                {showUpload && (
                    <UploadStep
                        isExtracting={isExtracting}
                        isDragOver={isDragOver}
                        onDrop={handleDrop}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onFileInputChange={handleFileUpload}
                        fileInputRef={fileInputRef}
                    />
                )}

                {showAnalyze && (
                    <AnalyzeStep
                        jobDescription={jobDescription}
                        onJobDescriptionChange={handleJobDescriptionChange}
                        extractionResult={extractionResult}
                        isAnalyzing={isAnalyzing}
                        onAnalyze={handleAnalyze}
                        onReset={resetApp}
                    />
                )}

                {showResults && analysisResult && (
                    <ResultsStep
                        analysis={analysisResult}
                        suggestions={sortedSuggestions}
                        onCopySuggestion={copySuggestionToClipboard}
                        additionalContent={
                            pdfUrl ? (
                                <PdfPreview
                                    pdfUrl={pdfUrl}
                                    suggestions={sortedSuggestions}
                                    documentText={extractionResult?.text ?? null}
                                />
                            ) : undefined
                        }
                    />
                )}

                {!showUpload && (
                    <div className="mt-12 text-center">
                        <Button variant="ghost" onClick={resetApp} className="text-sm focus-ring">
                            Recommencer une analyse
                        </Button>
                    </div>
                )}
            </main>

            <AppFooter />
        </div>
    );
}
