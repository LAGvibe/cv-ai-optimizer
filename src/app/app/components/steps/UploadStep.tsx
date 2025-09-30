import { ChangeEvent, DragEvent, MutableRefObject } from "react";
import { Loader2, Sparkles, Upload } from "lucide-react";

interface UploadStepProps {
    isExtracting: boolean;
    isDragOver: boolean;
    onDrop: (event: DragEvent<HTMLDivElement>) => Promise<void> | void;
    onDragOver: (event: DragEvent<HTMLDivElement>) => void;
    onDragLeave: (event: DragEvent<HTMLDivElement>) => void;
    onFileInputChange: (event: ChangeEvent<HTMLInputElement>) => Promise<void> | void;
    fileInputRef: MutableRefObject<HTMLInputElement | null>;
}

export function UploadStep({
    isExtracting,
    isDragOver,
    onDrop,
    onDragOver,
    onDragLeave,
    onFileInputChange,
    fileInputRef,
}: UploadStepProps): React.JSX.Element {
    return (
        <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12 animate-fade-in-up">
                <div className="flex items-center justify-center gap-3 mb-6">
                    <Sparkles className="w-8 h-8 icon-gold animate-bounce-gentle" />
                    <h1 className="text-5xl font-bold heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                        CV Assistant
                    </h1>
                    <Sparkles className="w-8 h-8 icon-gold animate-bounce-gentle" style={{ animationDelay: "1s" }} />
                </div>
                <p className="text-xl mb-4" style={{ color: "var(--earth-text-secondary)", fontFamily: "var(--font-body)" }}>
                    Interface moderne pour l'analyse de CV
                </p>
                <p className="text-base mb-8" style={{ color: "var(--earth-text-muted)" }}>
                    Uploadez votre CV et commencez l'analyse
                </p>

                <div className="max-w-md mx-auto p-4 rounded-xl" style={{ backgroundColor: "var(--earth-surface-elevated)" }}>
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span style={{ color: "var(--earth-text-secondary)" }}>Progression</span>
                        <span style={{ color: "var(--earth-text-muted)" }}>Étape 1/3</span>
                    </div>
                    <div className="w-full h-2 rounded-full" style={{ backgroundColor: "var(--earth-border)" }}>
                        <div className="h-2 rounded-full transition-all duration-500" style={{ backgroundColor: "var(--earth-gold)", width: "33%" }}></div>
                    </div>
                </div>
            </div>

            <div className="card-elevated p-12">
                <div
                    className={`upload-zone p-16 text-center cursor-pointer relative z-10 transition-all duration-300 ${
                        isDragOver ? "border-gold bg-gold-light scale-105" : ""
                    }`}
                    onClick={() => !isExtracting && fileInputRef.current?.click()}
                    onDragOver={(event) => {
                        event.preventDefault();
                        void onDragOver(event);
                    }}
                    onDragLeave={(event) => {
                        event.preventDefault();
                        void onDragLeave(event);
                    }}
                    onDrop={(event) => {
                        event.preventDefault();
                        void onDrop(event);
                    }}
                >
                    {isExtracting ? (
                        <div className="animate-bounce-gentle">
                            <Loader2 className="w-20 h-20 mx-auto mb-8 icon-gold animate-spin" />
                        </div>
                    ) : (
                        <div className="animate-bounce-gentle">
                            <Upload className="w-20 h-20 mx-auto mb-8 icon-gold" />
                        </div>
                    )}
                    <h3 className="text-3xl font-bold mb-6 heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                        {isExtracting ? "Extraction en cours..." : "Glissez votre CV ici"}
                    </h3>
                    <p className="text-lg mb-8" style={{ color: "var(--earth-text-secondary)" }}>
                        {isExtracting ? "Analyse du fichier..." : "ou cliquez pour sélectionner un fichier"}
                    </p>
                    <div className="flex items-center justify-center gap-6 text-sm" style={{ color: "var(--earth-text-muted)" }}>
                        <span className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--earth-gold)" }}></div>
                            PDF uniquement
                        </span>
                    </div>
                </div>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf"
                    onChange={(event) => {
                        event.preventDefault();
                        void onFileInputChange(event);
                    }}
                    disabled={isExtracting}
                    className="hidden"
                />
            </div>
        </div>
    );
}
