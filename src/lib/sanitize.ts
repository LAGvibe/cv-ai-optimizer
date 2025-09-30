const CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const BLOCK_TAG_PATTERN = /<(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi;
const DANGEROUS_TAG_PATTERN = /<\/?(script|style|iframe|object|embed|link|meta|svg|math)[^>]*>/gi;
const HTML_COMMENT_PATTERN = /<!--[^]*?-->/g;
const ZERO_WIDTH_PATTERN = /[\u200B\u200C\u200D\u2060\uFEFF]/g;
const MULTI_SPACE_PATTERN = /[ \t]{2,}/g;
const MULTI_NEWLINE_PATTERN = /\n{3,}/g;

export interface SanitizeTextOptions {
    collapseWhitespace?: boolean;
    trim?: boolean;
    maxLength?: number;
}

const DEFAULT_OPTIONS: Required<Pick<SanitizeTextOptions, 'collapseWhitespace' | 'trim'>> = {
    collapseWhitespace: false,
    trim: true,
};

/**
 * Utilitaire créé après avoir ingéré des CV Canva/OCR contenant des caractères invisibles
 * et des fragments HTML. L'objectif est d'obtenir un texte stable pour le prompt et la
 * validation Zod.
 * - Strips control characters, zero-width chars, and HTML/script tags
 * - Normalizes line endings to \n
 * - Optionally collapses repeated whitespace
 */
export function sanitizeInputText(value: unknown, options: SanitizeTextOptions = {}): string {
    if (typeof value !== 'string') return '';

    const resolvedOptions = { ...DEFAULT_OPTIONS, ...options };

    let cleaned = value.replace(/\r\n?/g, '\n');
    cleaned = cleaned.replace(CONTROL_CHAR_PATTERN, '');
    cleaned = cleaned.replace(ZERO_WIDTH_PATTERN, '');
    cleaned = cleaned.replace(BLOCK_TAG_PATTERN, ' ');
    cleaned = cleaned.replace(HTML_COMMENT_PATTERN, ' ');
    cleaned = cleaned.replace(DANGEROUS_TAG_PATTERN, ' ');
    cleaned = cleaned.replace(/\u2028|\u2029/g, '\n');
    cleaned = cleaned.replace(MULTI_NEWLINE_PATTERN, '\n\n');

    if (resolvedOptions.collapseWhitespace) {
        cleaned = cleaned.replace(MULTI_SPACE_PATTERN, ' ');
        cleaned = cleaned.replace(/[ \t]+\n/g, '\n');
    }

    if (resolvedOptions.trim) {
        cleaned = cleaned.replace(/(?<!\t) {2,}(?!\t)/g, ' ');
        cleaned = cleaned.trim();
    }

    if (typeof resolvedOptions.maxLength === 'number' && resolvedOptions.maxLength > 0 && cleaned.length > resolvedOptions.maxLength) {
        cleaned = cleaned
            .slice(0, resolvedOptions.maxLength)
            .replace(/\s+\S*$/, '')
            .trim();
    }

    return cleaned;
}

export function hasFilteredContent(original: string, sanitized: string): boolean {
    return original !== sanitized;
}
