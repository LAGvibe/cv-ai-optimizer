import { sanitizeInputText, hasFilteredContent } from '../sanitize';

describe('sanitizeInputText', () => {
    it('returns empty string for non-string input', () => {
        expect(sanitizeInputText(undefined)).toBe('');
        expect(sanitizeInputText(null)).toBe('');
        expect(sanitizeInputText(42)).toBe('');
    });

    it('removes control characters and zero width chars', () => {
        const input = `Hello\u0000World\u200B!`;
        expect(sanitizeInputText(input)).toBe('HelloWorld!');
    });

    it('strips dangerous tags and comments', () => {
        const input = "Before<script>alert('x')</script><!-- comment -->After";
        expect(sanitizeInputText(input)).toBe('Before After');
    });

    it('normalises line endings and collapses when requested', () => {
        const input = 'Line1\r\n\r\nLine2\n\n\nLine3  \t  end';
        expect(sanitizeInputText(input)).toBe('Line1\n\nLine2\n\nLine3  \t  end');
        expect(sanitizeInputText(input, { collapseWhitespace: true })).toBe('Line1\n\nLine2\n\nLine3 end');
    });

    it('respects maxLength option', () => {
        const input = 'This is a fairly long string that should be truncated.';
        const result = sanitizeInputText(input, { maxLength: 20 });
        expect(result.length).toBeLessThanOrEqual(20);
        expect(result).toBe('This is a fairly');
    });

    it('honours trim option when disabled', () => {
        const input = '   padded value   ';
        expect(sanitizeInputText(input, { trim: false })).toBe('   padded value   ');
    });
});

describe('hasFilteredContent', () => {
    it('detects when sanitization changed the text', () => {
        const original = "<SCRIPT>alert('x')</SCRIPT>content";
        const sanitized = sanitizeInputText(original);
        expect(hasFilteredContent(original, sanitized)).toBe(true);
    });

    it('returns false when nothing changed', () => {
        const original = 'Safe content';
        const sanitized = sanitizeInputText(original);
        expect(hasFilteredContent(original, sanitized)).toBe(false);
    });
});
