import Link from "next/link";
import { FileText, Settings, ChevronRight, Star } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AppHeader(): React.JSX.Element {
    return (
        <header className="relative">
            <div className="absolute inset-0 glass-effect border-b" style={{ borderColor: "var(--earth-border)" }}>
                <div
                    className="absolute inset-0 opacity-5"
                    style={{
                        backgroundImage: `radial-gradient(circle at 20% 50%, var(--earth-gold) 0%, transparent 50%), 
                            radial-gradient(circle at 80% 20%, var(--earth-accent) 0%, transparent 50%),
                            radial-gradient(circle at 40% 80%, var(--earth-gold-light) 0%, transparent 50%)`,
                    }}
                ></div>
            </div>

            <div className="relative container mx-auto px-6 py-6">
                <div className="flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-4 group">
                        <div className="relative">
                            <div
                                className="w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-all duration-300 shadow-lg"
                                style={{ background: "var(--earth-gold-gradient)" }}
                            >
                                <FileText className="w-6 h-6" style={{ color: "var(--earth-primary)" }} />
                            </div>
                            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full animate-pulse" style={{ backgroundColor: "var(--earth-gold)" }}></div>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-xl heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                                CV Assist
                            </span>
                            <span className="text-xs" style={{ color: "var(--earth-text-muted)", fontFamily: "var(--font-body)" }}>
                                Assistant IA pour CV
                            </span>
                        </div>
                    </Link>

                    <div className="flex items-center gap-6">
                        <div className="hidden md:flex items-center gap-2 text-sm" style={{ color: "var(--earth-text-muted)" }}>
                            <span>Accueil</span>
                            <ChevronRight className="w-3 h-3" />
                            <span style={{ color: "var(--earth-text-secondary)" }}>Application</span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 px-4 py-2 rounded-full" style={{ backgroundColor: "var(--earth-surface-elevated)", border: "1px solid var(--earth-gold)" }}>
                                <Star className="w-3 h-3 icon-gold" />
                                <span className="text-xs font-medium text-gradient">MVP</span>
                            </div>
                            <Button asChild variant="outline" className="hover:opacity-80 transition-all duration-300 focus-ring rounded-xl" style={{ borderColor: "var(--earth-gold)", color: "var(--earth-primary)" }}>
                                <Link href="/settings">
                                    <Settings className="w-4 h-4 mr-2" />
                                    Paramètres
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
