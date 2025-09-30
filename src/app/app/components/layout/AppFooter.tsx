import Link from "next/link";

export function AppFooter(): React.JSX.Element {
    return (
        <footer className="mt-24" style={{ background: "var(--earth-surface)", borderTop: "1px solid var(--earth-border)" }}>
            <div className="container mx-auto px-6 py-16">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    <div>
                        <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                            CV Assist
                        </h3>
                        <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                            Assistant IA pour optimiser votre CV face à une offre d'emploi.
                        </p>
                    </div>

                    <div>
                        <h4 className="font-semibold mb-4" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                            Navigation
                        </h4>
                        <div className="space-y-2">
                            <Link href="/" className="block text-sm hover:text-gradient transition-colors" style={{ color: "var(--earth-text-muted)" }}>
                                Accueil
                            </Link>
                            <Link href="/app" className="block text-sm hover:text-gradient transition-colors" style={{ color: "var(--earth-text-muted)" }}>
                                Application
                            </Link>
                            <Link href="/settings" className="block text-sm hover:text-gradient transition-colors" style={{ color: "var(--earth-text-muted)" }}>
                                Paramètres
                            </Link>
                        </div>
                    </div>

                    <div className="text-center md:text-right">
                        <h4 className="font-semibold mb-6" style={{ color: "var(--earth-primary)", fontFamily: "var(--font-heading)" }}>
                            Technologies
                        </h4>
                        <div className="space-y-2 text-sm" style={{ color: "var(--earth-text-muted)" }}>
                            <div>Next.js 15 • TypeScript</div>
                            <div>Tailwind CSS • shadcn/ui</div>
                            <div>Inter • Outfit Fonts</div>
                        </div>
                    </div>
                </div>

                <div className="border-t pt-8 mt-12" style={{ borderColor: "var(--earth-border)" }}>
                    <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2 text-sm" style={{ color: "var(--earth-text-muted)" }}>
                            <span>Made with</span>
                            <span className="text-red-500 animate-pulse">❤️</span>
                            <span>• MVP Portfolio Project</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2 text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--earth-gold)" }}></div>
                                <span>Status: Développement</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
