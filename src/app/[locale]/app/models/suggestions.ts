import { PlusCircle, MinusCircle, TrendingUp, PenSquare, CheckCheck } from "lucide-react";

import { CVSuggestion } from "@/types/cv-analysis";

export const PRIORITY_ORDER: Record<CVSuggestion["priority"], number> = {
    critique: 0,
    important: 1,
    recommandé: 2,
    optionnel: 3,
};

export const PRIORITY_META = {
    critique: {
        label: "Critique",
        border: "#dc2626",
        background: "linear-gradient(135deg, rgba(220,38,38,0.1), rgba(220,38,38,0.03))",
        shadow: "0 10px 24px rgba(220,38,38,0.12)",
        badgeClass: "priority-critical",
    },
    important: {
        label: "Important",
        border: "#ea580c",
        background: "linear-gradient(135deg, rgba(234,88,12,0.1), rgba(234,88,12,0.03))",
        shadow: "0 10px 24px rgba(234,88,12,0.12)",
        badgeClass: "priority-important",
    },
    recommandé: {
        label: "Recommandé",
        border: "#d97706",
        background: "linear-gradient(135deg, rgba(217,119,6,0.1), rgba(217,119,6,0.03))",
        shadow: "0 10px 24px rgba(217,119,6,0.12)",
        badgeClass: "priority-recommended",
    },
    optionnel: {
        label: "Optionnel",
        border: "#6b7280",
        background: "linear-gradient(135deg, rgba(107,114,128,0.08), rgba(107,114,128,0.02))",
        shadow: "0 8px 18px rgba(107,114,128,0.14)",
        badgeClass: "priority-optional",
    },
} satisfies Record<CVSuggestion["priority"], { label: string; border: string; background: string; shadow: string; badgeClass: string }>;

export const SUGGESTION_TYPE_META = {
    add: {
        label: "Ajout",
        icon: PlusCircle,
        bg: "rgba(34,197,94,0.08)",
        text: "#15803d",
        border: "rgba(34,197,94,0.2)",
    },
    remove: {
        label: "Suppression",
        icon: MinusCircle,
        bg: "rgba(239,68,68,0.08)",
        text: "#b91c1c",
        border: "rgba(239,68,68,0.2)",
    },
    improve: {
        label: "Optimisation",
        icon: TrendingUp,
        bg: "rgba(37,99,235,0.08)",
        text: "#1d4ed8",
        border: "rgba(37,99,235,0.2)",
    },
    rewrite: {
        label: "Réécriture",
        icon: PenSquare,
        bg: "rgba(217,119,6,0.08)",
        text: "#b45309",
        border: "rgba(217,119,6,0.2)",
    },
    correct: {
        label: "Correction",
        icon: CheckCheck,
        bg: "rgba(14,165,233,0.08)",
        text: "#0ea5e9",
        border: "rgba(14,165,233,0.2)",
    },
} satisfies Record<CVSuggestion["type"], { label: string; icon: typeof PlusCircle; bg: string; text: string; border: string }>;

export type ModificationTab = "overview" | CVSuggestion["type"];

export const MODIFICATION_TAB_CONFIG: Record<ModificationTab, { label: string; description: string }> = {
    overview: {
        label: "Résumé",
        description: "Synthèse générale de l'analyse IA",
    },
    add: {
        label: "Ajouts",
        description: "Éléments à ajouter pour aligner votre CV sur l'offre",
    },
    remove: {
        label: "Suppressions",
        description: "Contenus à retirer car jugés superflus ou hors-sujet",
    },
    improve: {
        label: "Optimisations",
        description: "Ajustements pour clarifier ou renforcer vos messages",
    },
    rewrite: {
        label: "Réécritures",
        description: "Formulations alternatives proposées par l'IA",
    },
    correct: {
        label: "Corrections",
        description: "Rectifications d'erreurs et points de vigilance",
    },
};

export const simplifyText = (value: string): string =>
    value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase();

export const getSuggestionKey = (suggestion: CVSuggestion): string =>
    `${simplifyText(suggestion.section)}::${simplifyText(suggestion.suggestion)}`;
