"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Eye, EyeOff, MapPin, Sparkles, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CVSuggestion } from "@/types/cv-analysis";
import { getSuggestionKey, SUGGESTION_TYPE_META } from "../../models/suggestions";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, TextItem } from "pdfjs-dist/types/src/display/api";

const pdfWorkerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
if (typeof window !== "undefined" && GlobalWorkerOptions.workerSrc !== pdfWorkerSrc) {
    GlobalWorkerOptions.workerSrc = pdfWorkerSrc;
}

type SuggestionFilter = CVSuggestion["type"] | "all";

type MatchContext = {
    before: string;
    match: string;
    after: string;
};

type HighlightConfidence = "exact" | "partial" | "fallback";

interface HighlightRect {
    top: number;
    left: number;
    width: number;
    height: number;
}

interface HighlightBox {
    key: string;
    suggestion: CVSuggestion;
    pageNumber: number;
    rect: HighlightRect;
    confidence: HighlightConfidence;
    context: MatchContext;
    order: number;
}

type PageViewportInfo = {
    width: number;
    height: number;
};

interface PageTextData {
    pageNumber: number;
    viewport: PageViewportInfo;
    items: Array<{ item: TextItem; normalized: string }>;
}

interface PdfPreviewProps {
    pdfUrl: string;
    suggestions: CVSuggestion[];
    documentText?: string | null;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const condenseWhitespace = (value: string): string => value.replace(/\s+/g, " ").trim();

const sliceEnd = (value: string, maxLength: number): string => {
    if (value.length <= maxLength) return value;
    return `…${value.slice(value.length - maxLength)}`;
};

const sliceStart = (value: string, maxLength: number): string => {
    if (value.length <= maxLength) return value;
    return `${value.slice(0, maxLength)}…`;
};

const normalizeSnippet = (snippet: string | null | undefined): string =>
    (snippet ?? "")
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

const trimValue = (value: string | null | undefined): string => (value ?? "").trim();

const getPreferredMatchText = (suggestion: CVSuggestion): string => {
    const anchorQuote = trimValue(suggestion.anchor?.quote);
    if (anchorQuote) return anchorQuote;

    const textExcerpt = trimValue(suggestion.text);
    if (textExcerpt) return textExcerpt;

    const exactReplacement = trimValue(suggestion.exactReplacement);
    if (exactReplacement) return exactReplacement;

    return trimValue(suggestion.suggestion);
};

const getContextFallbackText = (suggestion: CVSuggestion): string => {
    const anchorQuote = trimValue(suggestion.anchor?.quote);
    if (anchorQuote) return anchorQuote;

    const exactReplacement = trimValue(suggestion.exactReplacement);
    if (exactReplacement) return exactReplacement;

    const textExcerpt = trimValue(suggestion.text);
    if (textExcerpt) return textExcerpt;

    return trimValue(suggestion.suggestion);
};

const resolvePageHintIndex = (suggestion: CVSuggestion, totalPages: number): number | null => {
    const hint = suggestion.anchor?.pageHint;
    if (typeof hint !== "number" || Number.isNaN(hint)) return null;
    const index = Math.round(hint) - 1;
    if (index < 0 || index >= totalPages) return null;
    return index;
};

const makeNormalizedDocument = (source: string): {
    original: string;
    normalized: string;
    positions: number[];
    length: number;
} => {
    const chars: string[] = [];
    const positions: number[] = [];
    let previousWasSpace = true;

    for (let index = 0; index < source.length; index++) {
        const rawChar = source[index];
        if (/\s/u.test(rawChar)) {
            if (!previousWasSpace && chars.length > 0) {
                chars.push(" ");
                positions.push(index);
                previousWasSpace = true;
            }
            continue;
        }

        const simplified = rawChar
            .normalize("NFD")
            .replace(/\p{Diacritic}/gu, "")
            .toLowerCase();

        for (let offset = 0; offset < simplified.length; offset++) {
            chars.push(simplified[offset]);
            positions.push(index);
        }

        previousWasSpace = false;
    }

    if (chars[chars.length - 1] === " ") {
        chars.pop();
        positions.pop();
    }

    return {
        original: source,
        normalized: chars.join(""),
        positions,
        length: source.length,
    };
};

const findMatchInDocument = (
    documentIndex: ReturnType<typeof makeNormalizedDocument>,
    searchValue: string | null | undefined,
): { start: number; end: number; ratio: number } | null => {
    if (!searchValue) return null;
    const normalizedSnippet = normalizeSnippet(searchValue);
    if (!normalizedSnippet) return null;

    const matchIndex = documentIndex.normalized.indexOf(normalizedSnippet);
    if (matchIndex === -1) return null;

    const endIndex = matchIndex + normalizedSnippet.length - 1;
    const start = documentIndex.positions[matchIndex] ?? 0;
    const lastCharIndex = documentIndex.positions[endIndex] ?? documentIndex.length - 1;
    const ratio = documentIndex.normalized.length > 0 ? matchIndex / documentIndex.normalized.length : 0;

    return {
        start,
        end: lastCharIndex + 1,
        ratio,
    };
};

const deriveContext = (
    documentIndex: ReturnType<typeof makeNormalizedDocument> | null,
    match: { start: number; end: number } | null,
    fallback: string,
): MatchContext => {
    if (!documentIndex || !match) {
        const condensed = condenseWhitespace(fallback);
        return {
            before: "",
            match: condensed.slice(0, 200),
            after: "",
        };
    }

    const beforeStart = Math.max(0, match.start - 120);
    const afterEnd = Math.min(documentIndex.length, match.end + 120);

    const beforeRaw = documentIndex.original.slice(beforeStart, match.start);
    const matchRaw = documentIndex.original.slice(match.start, match.end);
    const afterRaw = documentIndex.original.slice(match.end, afterEnd);

    const before = sliceEnd(condenseWhitespace(beforeRaw), 90);
    const matchSegment = condenseWhitespace(matchRaw);
    const after = sliceStart(condenseWhitespace(afterRaw), 90);

    return {
        before,
        match: matchSegment,
        after,
    };
};

interface PageMatch {
    item: TextItem;
    matchIndex: number;
    matchLength: number;
    itemNormalizedLength: number;
    confidence: "exact" | "partial";
}

const findMatchInPage = (pageData: PageTextData, targetNormalized: string): PageMatch | null => {
    if (!targetNormalized) return null;

    for (const data of pageData.items) {
        if (!data.normalized) continue;
        const index = data.normalized.indexOf(targetNormalized);
        if (index !== -1) {
            return {
                item: data.item,
                matchIndex: index,
                matchLength: targetNormalized.length,
                itemNormalizedLength: data.normalized.length,
                confidence: "exact",
            };
        }
    }

    const firstWord = targetNormalized.split(" ").find(Boolean);
    if (!firstWord) return null;

    for (const data of pageData.items) {
        if (!data.normalized) continue;
        const index = data.normalized.indexOf(firstWord);
        if (index !== -1) {
            return {
                item: data.item,
                matchIndex: index,
                matchLength: firstWord.length,
                itemNormalizedLength: data.normalized.length,
                confidence: "partial",
            };
        }
    }

    return null;
};

const computeRectFromMatch = (pageData: PageTextData, match: PageMatch): HighlightRect => {
    const MIN_WIDTH_PERCENT = 18;
    const MIN_HEIGHT_PERCENT = 6;

    const transform = match.item.transform as number[];
    const x = transform[4] ?? 0;
    const y = transform[5] ?? 0;
    const transformHeight = Math.abs(transform?.[3] ?? 0);
    const fallbackHeight = typeof (match.item as { height?: number }).height === "number" ? Math.abs((match.item as { height?: number }).height!) : 0;
    const fontHeight = Math.max(transformHeight, fallbackHeight, 12);
    const transformWidth = Math.abs(transform?.[0] ?? 0);
    const fallbackWidth = typeof (match.item as { width?: number }).width === "number" ? Math.abs((match.item as { width?: number }).width!) : 0;
    const widthValue = Math.max(fallbackWidth, transformWidth, 40);

    const viewportWidth = pageData.viewport.width || 1;
    const viewportHeight = pageData.viewport.height || 1;

    const itemsSameLine = pageData.items.filter((candidate) => {
        const candidateTransform = candidate.item.transform as number[];
        const candidateY = candidateTransform?.[5] ?? 0;
        return Math.abs(candidateY - y) <= fontHeight * 0.6;
    });

    const lineLeft = itemsSameLine.length
        ? Math.min(
              ...itemsSameLine.map((item) => {
                  const itemTransform = item.item.transform as number[];
                  return itemTransform?.[4] ?? x;
              }),
          )
        : x;

    const lineRight = itemsSameLine.length
        ? Math.max(
              ...itemsSameLine.map((item) => {
                  const itemTransform = item.item.transform as number[];
                  const itemWidth =
                      typeof (item.item as { width?: number }).width === "number"
                          ? Math.abs((item.item as { width?: number }).width!)
                          : Math.abs(itemTransform?.[0] ?? 0) || widthValue;
                  return (itemTransform?.[4] ?? x) + itemWidth;
              }),
          )
        : x + widthValue;

    const baseLeftPercent = clamp((x / viewportWidth) * 100, 0, 100);
    const baseWidthPercent = clamp((widthValue / viewportWidth) * 100, 0.5, 100);

    const baselineY = y;
    const topPx = viewportHeight - baselineY - fontHeight;
    const topPercent = clamp((topPx / viewportHeight) * 100, 0, 100);
    let heightPercent = clamp((fontHeight / viewportHeight) * 100, 0.5, 16);

    if (match.itemNormalizedLength <= 0) {
        return {
            top: topPercent,
            left: Math.max(baseLeftPercent, 0),
            width: Math.max(baseWidthPercent, MIN_WIDTH_PERCENT),
            height: Math.max(heightPercent, MIN_HEIGHT_PERCENT),
        };
    }

    const startRatio = match.matchIndex / match.itemNormalizedLength;
    const matchRatio = match.matchLength / match.itemNormalizedLength;

    const lineWidthPercent = clamp(((lineRight - lineLeft) / viewportWidth) * 100, MIN_WIDTH_PERCENT, 100);
    const lineLeftPercent = clamp((lineLeft / viewportWidth) * 100, 0, 100 - lineWidthPercent);

    let left = clamp(lineLeftPercent + lineWidthPercent * startRatio, 0, 100);
    let width = clamp(lineWidthPercent * Math.max(matchRatio, 0.35), MIN_WIDTH_PERCENT, 100);

    const desiredSnippetLines = Math.min(3, Math.max(1, Math.ceil(match.matchLength / 80)));
    heightPercent = Math.max(heightPercent * desiredSnippetLines, MIN_HEIGHT_PERCENT);

    if (matchRatio < 0.4) {
        width = Math.max(width, lineWidthPercent * 0.7, MIN_WIDTH_PERCENT);
        left = Math.max(lineLeftPercent, 0);
    }

    return {
        top: topPercent,
        left,
        width,
        height: heightPercent,
    };
};

const createFallbackRect = (viewport: PageViewportInfo, relativeRatio: number): HighlightRect => {
    const widthPercent = clamp(70, 10, 100);
    const heightPercent = clamp((28 / viewport.height) * 100, 3, 12);
    const topPercent = clamp(relativeRatio * 80 + 10, 5, 95);

    return {
        top: topPercent,
        left: clamp(15, 0, 100 - widthPercent),
        width: widthPercent,
        height: heightPercent,
    };
};

const clampRect = (rect: HighlightRect): HighlightRect => ({
    top: clamp(rect.top, 0, 95),
    left: clamp(rect.left, 0, 100 - rect.width),
    width: clamp(rect.width, 5, 100),
    height: clamp(rect.height, 3, 35),
});

const expandRectForContext = (
    rect: HighlightRect,
    snippet: string,
    section: string,
): HighlightRect => {
    const newRect = { ...rect };
    const looksLikeList = /\n|•|-\s/.test(snippet);
    const looksLikeExperience = /expériences?|experience|mission/i.test(section);
    const looksLikeCompetency = /compétence|skill/i.test(section);

    if (looksLikeList || looksLikeCompetency) {
        newRect.width = Math.max(newRect.width, 72);
        newRect.left = clamp(newRect.left - 3, 0, 100 - newRect.width);
        newRect.height = Math.max(newRect.height, looksLikeList ? 12 : 10);
    }

    if (looksLikeExperience) {
        newRect.width = Math.max(newRect.width, 78);
        newRect.left = clamp(newRect.left - 2, 0, 100 - newRect.width);
        newRect.height = Math.max(newRect.height, 14);
    }

    return clampRect(newRect);
};

interface PdfPageCanvasProps {
    pageNumber: number;
    pdfDocRef: React.MutableRefObject<PDFDocumentProxy | null>;
}

type PdfRenderTask = { cancel: () => void; promise: Promise<unknown> };

function PdfPageCanvas({ pageNumber, pdfDocRef }: PdfPageCanvasProps): React.JSX.Element {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const renderTaskRef = useRef<PdfRenderTask | null>(null);

    useEffect(() => {
        let cancelled = false;

        const renderPage = async () => {
            const pdfDoc = pdfDocRef.current;
            const canvas = canvasRef.current;
            if (!pdfDoc || !canvas) return;

            try {
                const page = await pdfDoc.getPage(pageNumber);
                if (cancelled) {
                    page.cleanup();
                    return;
                }

                const viewport = page.getViewport({ scale: 1 });
                const context = canvas.getContext("2d");
                if (!context) {
                    page.cleanup();
                    return;
                }

                const devicePixelRatio = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
                canvas.width = viewport.width * devicePixelRatio;
                canvas.height = viewport.height * devicePixelRatio;
                canvas.style.width = "100%";
                canvas.style.height = "100%";

                context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

                const task = page.render({ canvasContext: context, viewport });
                renderTaskRef.current = task as PdfRenderTask;
                await task.promise;
                renderTaskRef.current = null;
                page.cleanup();
            } catch (error) {
                if ((error as { name?: string })?.name !== "RenderingCancelledException") {
                    console.error(`Rendering error on page ${pageNumber}`, error);
                }
            }
        };

        void renderPage();

        return () => {
            cancelled = true;
            if (renderTaskRef.current) {
                renderTaskRef.current.cancel();
                renderTaskRef.current = null;
            }
        };
    }, [pageNumber, pdfDocRef]);

    return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

export function PdfPreview({ pdfUrl, suggestions, documentText }: PdfPreviewProps): React.JSX.Element {
    const [annotationsVisible, setAnnotationsVisible] = useState<boolean>(true);
    const [activeType, setActiveType] = useState<SuggestionFilter>("all");
    const [focusedKey, setFocusedKey] = useState<string | null>(null);
    const [numPages, setNumPages] = useState<number>(0);
    const [pageHighlights, setPageHighlights] = useState<Record<number, HighlightBox[]>>({});
    const [pageViewports, setPageViewports] = useState<Record<number, PageViewportInfo>>({});
    const [contextsByKey, setContextsByKey] = useState<Map<string, MatchContext>>(new Map());
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [loadError, setLoadError] = useState<string | null>(null);

    const pdfDocRef = useRef<PDFDocumentProxy | null>(null);
    const loadingTaskRef = useRef<PDFDocumentLoadingTask | null>(null);
    const highlightElementsRef = useRef(new Map<string, HTMLDivElement>());
    const suggestionEntryRefs = useRef(new Map<string, HTMLButtonElement>());
    const navigationIntentRef = useRef(false);

    const handleManualFocus = useCallback((key: string) => {
        if (!key) return;
        navigationIntentRef.current = true;
        setFocusedKey(key);
    }, []);

    const clearFocus = useCallback(() => {
        navigationIntentRef.current = false;
        setFocusedKey(null);
    }, []);

    useEffect(() => {
        let cancelled = false;

        const run = async () => {
            setIsLoading(true);
            setLoadError(null);
            setPageHighlights({});
            setPageViewports({});
            setContextsByKey(new Map());

            const documentIndex = documentText ? makeNormalizedDocument(documentText) : null;

            try {
                if (loadingTaskRef.current) {
                    loadingTaskRef.current.destroy();
                    loadingTaskRef.current = null;
                }
                if (pdfDocRef.current) {
                    pdfDocRef.current.destroy();
                    pdfDocRef.current = null;
                }

                const loadingTask = getDocument({ url: pdfUrl });
                loadingTaskRef.current = loadingTask;

                const doc = await loadingTask.promise;
                if (cancelled) {
                    doc.destroy();
                    return;
                }

                pdfDocRef.current = doc;
                setNumPages(doc.numPages);

                const pagesData: PageTextData[] = [];

                for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber++) {
                    const page = await doc.getPage(pageNumber);
                    const rawViewport = page.getViewport({ scale: 1 });
                    const viewport: PageViewportInfo = { width: rawViewport.width, height: rawViewport.height };
                    const textContent = await page.getTextContent();
                    const items = (textContent.items as TextItem[]).map((item) => ({
                        item,
                        normalized: normalizeSnippet(item.str),
                    }));
                    pagesData.push({ pageNumber, viewport, items });
                    page.cleanup();
                }

                if (cancelled) {
                    return;
                }

                const viewportInfo: Record<number, PageViewportInfo> = {};
                pagesData.forEach((pageData) => {
                    viewportInfo[pageData.pageNumber] = {
                        width: pageData.viewport.width,
                        height: pageData.viewport.height,
                    };
                });
                setPageViewports(viewportInfo);

                const highlightEntries: HighlightBox[] = [];
                const contextMap = new Map<string, MatchContext>();
                const docMatchCache = new Map<string, ReturnType<typeof findMatchInDocument> | null>();

                suggestions.forEach((suggestion, index) => {
                    const key = getSuggestionKey(suggestion);
                    const matchSource = getPreferredMatchText(suggestion);
                    const normalizedTarget = normalizeSnippet(matchSource);
                    const contextSource = getContextFallbackText(suggestion);

                    let docMatch: ReturnType<typeof findMatchInDocument> | null = null;

                    if (documentIndex) {
                        if (!docMatchCache.has(key)) {
                            docMatchCache.set(key, findMatchInDocument(documentIndex, matchSource));
                        }
                        docMatch = docMatchCache.get(key) ?? null;
                        contextMap.set(key, deriveContext(documentIndex, docMatch, contextSource));
                    } else {
                        contextMap.set(key, deriveContext(null, null, contextSource));
                    }

                    let box: HighlightBox | null = null;
                    if (normalizedTarget) {
                        for (const pageData of pagesData) {
                            const match = findMatchInPage(pageData, normalizedTarget);
                            if (match) {
                                box = {
                                    key,
                                    suggestion,
                                    pageNumber: pageData.pageNumber,
                                    rect: expandRectForContext(
                                        computeRectFromMatch(pageData, match),
                                        contextSource,
                                        suggestion.section,
                                    ),
                                    confidence: match.confidence,
                                    context: contextMap.get(key) as MatchContext,
                                    order: index + 1,
                                };
                                break;
                            }
                        }
                    }

                    if (!box) {
                        const hintedIndex = resolvePageHintIndex(suggestion, pagesData.length);
                        const ratio = docMatch?.ratio ?? (index + 1) / (suggestions.length + 1);
                        const approx = ratio * pagesData.length;
                        let baseIndex = hintedIndex ?? Math.min(pagesData.length - 1, Math.max(0, Math.floor(approx)));
                        let relative = approx - Math.floor(approx);

                        if (hintedIndex !== null) {
                            baseIndex = hintedIndex;
                            relative = suggestion.anchor?.quote ? 0.45 : 0.5;
                        }

                        const pageData = pagesData[baseIndex] ?? pagesData[0];
                        box = {
                            key,
                            suggestion,
                            pageNumber: pageData.pageNumber,
                            rect: expandRectForContext(
                                createFallbackRect(pageData.viewport, relative),
                                contextSource,
                                suggestion.section,
                            ),
                            confidence: "fallback",
                            context: contextMap.get(key) as MatchContext,
                            order: index + 1,
                        };
                    }

                    highlightEntries.push(box);
                });

                const grouped: Record<number, HighlightBox[]> = {};
                highlightEntries.forEach((entry) => {
                    if (!grouped[entry.pageNumber]) grouped[entry.pageNumber] = [];
                    grouped[entry.pageNumber].push(entry);
                });

                if (!cancelled) {
                    setPageHighlights(grouped);
                    setContextsByKey(new Map(contextMap));
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("PDF annotations loading failed", error);
                    setLoadError(error instanceof Error ? error.message : "Impossible de charger le PDF");
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        };

        void run();

        return () => {
            cancelled = true;
            if (loadingTaskRef.current) {
                void loadingTaskRef.current.destroy();
                loadingTaskRef.current = null;
            }
            if (pdfDocRef.current) {
                void pdfDocRef.current.destroy();
                pdfDocRef.current = null;
            }
        };
    }, [pdfUrl, suggestions, documentText]);

    const allHighlights = useMemo(() => {
        return Object.values(pageHighlights).flat();
    }, [pageHighlights]);

    const highlightByKey = useMemo(() => {
        const map = new Map<string, HighlightBox>();
        allHighlights.forEach((entry) => {
            if (!map.has(entry.key)) {
                map.set(entry.key, entry);
            }
        });
        return map;
    }, [allHighlights]);

    const countsByType = useMemo(() => {
        const base = {
            add: 0,
            improve: 0,
            rewrite: 0,
            correct: 0,
            remove: 0,
        } satisfies Record<CVSuggestion["type"], number>;

        suggestions.forEach((suggestion) => {
            const key = getSuggestionKey(suggestion);
            if (highlightByKey.has(key)) {
                base[suggestion.type] += 1;
            }
        });

        return base;
    }, [suggestions, highlightByKey]);

    const suggestionEntries = useMemo(() => {
        return suggestions
            .map((suggestion, index) => {
                const key = getSuggestionKey(suggestion);
                return {
                    key,
                    suggestion,
                    highlight: highlightByKey.get(key) ?? null,
                    context: contextsByKey.get(key) ?? {
                        before: "",
                        match: getContextFallbackText(suggestion),
                        after: "",
                    },
                    order: highlightByKey.get(key)?.order ?? index + 1,
                    pageNumber: highlightByKey.get(key)?.pageNumber ?? null,
                };
            })
            .filter((entry) => activeType === "all" || entry.suggestion.type === activeType);
    }, [suggestions, highlightByKey, contextsByKey, activeType]);

    const orderedHighlightKeys = useMemo(() => {
        return [...suggestionEntries]
            .sort((a, b) => a.order - b.order)
            .map((entry) => entry.key);
    }, [suggestionEntries]);

    const focusHighlightByOffset = useCallback(
        (offset: number) => {
            if (!orderedHighlightKeys.length) return;
            const currentIndex = focusedKey ? orderedHighlightKeys.indexOf(focusedKey) : -1;
            const nextIndex = (currentIndex + offset + orderedHighlightKeys.length) % orderedHighlightKeys.length;
            navigationIntentRef.current = true;
            setFocusedKey(orderedHighlightKeys[nextIndex]);
        },
        [focusedKey, orderedHighlightKeys],
    );

    useEffect(() => {
        if (!focusedKey || !navigationIntentRef.current) return;
        const highlightNode = highlightElementsRef.current.get(focusedKey);
        if (highlightNode) {
            highlightNode.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
            const button = highlightNode.querySelector("button");
            if (button instanceof HTMLButtonElement) {
                button.focus({ preventScroll: true });
            }
        }

        const entryNode = suggestionEntryRefs.current.get(focusedKey);
        if (entryNode) {
            entryNode.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        navigationIntentRef.current = false;
    }, [focusedKey]);

    const filteredPageHighlights = useMemo(() => {
        if (activeType === "all") return pageHighlights;
        const filtered: Record<number, HighlightBox[]> = {};
        Object.entries(pageHighlights).forEach(([page, highlights]) => {
            const list = highlights.filter((entry) => entry.suggestion.type === activeType);
            if (list.length) {
                filtered[Number(page)] = list;
            }
        });
        return filtered;
    }, [pageHighlights, activeType]);

    const toggleLabel = annotationsVisible ? "Masquer les annotations" : "Afficher les annotations";
    const hasHighlights = orderedHighlightKeys.length > 0;
    const currentPosition = focusedKey ? orderedHighlightKeys.indexOf(focusedKey) + 1 : 0;

    return (
        <section className="card-modern p-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold heading-gradient" style={{ fontFamily: "var(--font-heading)" }}>
                        Aperçu du CV analysé
                    </h2>
                    <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                        Visualisez le PDF original et pointez précisément les zones à retravailler.
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    <Button
                        variant="outline"
                        className="rounded-full focus-ring"
                        style={{ borderColor: "var(--earth-border)", color: "var(--earth-text-secondary)" }}
                        onClick={() => setAnnotationsVisible((prev) => !prev)}
                    >
                        {annotationsVisible ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                        {toggleLabel}
                    </Button>
                    <Button
                        asChild
                        variant="outline"
                        className="rounded-full focus-ring"
                        style={{ borderColor: "var(--earth-gold)", color: "var(--earth-primary)" }}
                    >
                        <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                            <Sparkles className="w-4 h-4 mr-2" />
                            Ouvrir le PDF
                        </a>
                    </Button>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,340px)_1fr] gap-8">
                <div className="space-y-6">
                    <div>
                        <p className="text-xs uppercase tracking-[0.18em] mb-3" style={{ color: "var(--earth-text-muted)" }}>
                            Filtrer par type d'action
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                variant={activeType === "all" ? "default" : "outline"}
                                className={`rounded-full focus-ring text-sm ${activeType === "all" ? "bg-[var(--earth-gold)] text-[var(--earth-primary)]" : ""}`}
                                style={
                                    activeType === "all"
                                        ? { borderColor: "var(--earth-gold)", background: "var(--earth-gold-light)", color: "var(--earth-primary)" }
                                        : { borderColor: "var(--earth-border)", color: "var(--earth-text-secondary)" }
                                }
                                onClick={() => setActiveType("all")}
                            >
                                Toutes
                            </Button>
                            {(["add", "improve", "rewrite", "correct", "remove"] as const).map((type) => {
                                const meta = SUGGESTION_TYPE_META[type];
                                const isActive = activeType === type;
                                return (
                                    <Button
                                        key={type}
                                        type="button"
                                        variant={isActive ? "default" : "outline"}
                                        className="rounded-full focus-ring text-sm"
                                        style={
                                            isActive
                                                ? {
                                                      backgroundColor: meta.bg,
                                                      color: meta.text,
                                                      borderColor: meta.border,
                                                  }
                                                : { borderColor: meta.border, color: meta.text }
                                        }
                                        onClick={() => setActiveType(type)}
                                    >
                                        <span className="flex items-center gap-2">
                                            {meta.label}
                                            <span
                                                className="inline-flex items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold"
                                                style={{ backgroundColor: "var(--earth-gold-light)", color: "var(--earth-secondary)" }}
                                            >
                                                {countsByType[type]}
                                            </span>
                                        </span>
                                    </Button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--earth-text-muted)" }}>
                            Navigation rapide
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                className="rounded-full focus-ring text-sm"
                                style={{ borderColor: "var(--earth-border)", color: "var(--earth-text-secondary)" }}
                                disabled={!hasHighlights}
                                onClick={() => focusHighlightByOffset(-1)}
                            >
                                <ChevronLeft className="w-4 h-4 mr-1" />
                                Précédente
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="rounded-full focus-ring text-sm"
                                style={{ borderColor: "var(--earth-border)", color: "var(--earth-text-secondary)" }}
                                disabled={!hasHighlights}
                                onClick={() => focusHighlightByOffset(1)}
                            >
                                Suivante
                                <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                className="rounded-full focus-ring text-sm"
                                style={{ color: "var(--earth-text-muted)" }}
                                disabled={!focusedKey}
                                onClick={clearFocus}
                            >
                                <X className="w-4 h-4 mr-1" />
                                Réinitialiser
                            </Button>
                        </div>
                        <p className="text-xs" style={{ color: "var(--earth-text-muted)" }}>
                            {hasHighlights
                                ? currentPosition > 0
                                    ? `Suggestion ${currentPosition} sur ${orderedHighlightKeys.length}`
                                    : `${orderedHighlightKeys.length} suggestions prêtes à être explorées`
                                : "Aucune suggestion pour ce filtre."}
                        </p>
                    </div>

                    <div className="space-y-3">
                        <p className="text-xs uppercase tracking-[0.18em]" style={{ color: "var(--earth-text-muted)" }}>
                            Suggestions ciblées ({suggestionEntries.length})
                        </p>
                        {suggestionEntries.length === 0 ? (
                            <div className="p-4 rounded-xl border" style={{ borderColor: "var(--earth-border)", backgroundColor: "var(--earth-surface)" }}>
                                <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                    Aucune suggestion pour ce filtre.
                                </p>
                            </div>
                        ) : (
                            suggestionEntries.map(({ key, suggestion, highlight, context, order, pageNumber }) => {
                                const meta = SUGGESTION_TYPE_META[suggestion.type];
                                const isActive = focusedKey === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        onMouseEnter={() => {
                                            navigationIntentRef.current = false;
                                            setFocusedKey(key);
                                        }}
                                        onMouseLeave={() => {
                                            if (focusedKey === key) {
                                                setFocusedKey(null);
                                            }
                                        }}
                                        onFocus={() => {
                                            navigationIntentRef.current = true;
                                            setFocusedKey(key);
                                        }}
                                        onBlur={() => {
                                            if (focusedKey === key) {
                                                setFocusedKey(null);
                                            }
                                        }}
                                        onClick={() => handleManualFocus(key)}
                                        ref={(node) => {
                                            if (!node) {
                                                suggestionEntryRefs.current.delete(key);
                                            } else {
                                                suggestionEntryRefs.current.set(key, node);
                                            }
                                        }}
                                        className={`w-full text-left p-4 rounded-xl border transition-all duration-200 ${
                                            isActive ? "shadow-lg" : "shadow-sm hover:shadow-md"
                                        }`}
                                        style={{
                                            borderColor: meta.border,
                                            backgroundColor: isActive ? meta.bg : "var(--earth-surface)",
                                            color: meta.text,
                                        }}
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className="inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[0.7rem] font-semibold"
                                                    style={{ backgroundColor: "rgba(255,255,255,0.35)", color: meta.text }}
                                                >
                                                    #{order}
                                                </span>
                                                <span className="text-xs font-semibold uppercase tracking-wide">{meta.label}</span>
                                            </div>
                                            <div className="flex items-center gap-2 text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                                <span>Priorité&nbsp;: {suggestion.priority}</span>
                                                {pageNumber && <span>Page {pageNumber}</span>}
                                            </div>
                                        </div>
                                        <p className="text-sm mb-2" style={{ color: "var(--earth-text)" }}>
                                            {suggestion.suggestion}
                                        </p>
                                        <p className="text-xs uppercase tracking-[0.16em] mb-1" style={{ color: "var(--earth-text-muted)" }}>
                                            Repère dans le PDF
                                        </p>
                                        <p className="text-sm leading-relaxed" style={{ color: "var(--earth-text)" }}>
                                            {context.before && (
                                                <span style={{ color: "var(--earth-text-muted)" }}>{context.before} </span>
                                            )}
                                            <mark
                                                style={{
                                                    backgroundColor: "var(--earth-gold-light)",
                                                    color: "var(--earth-primary)",
                                                    padding: "0 0.2rem",
                                                    borderRadius: "6px",
                                                }}
                                            >
                                                {context.match}
                                            </mark>
                                            {context.after && (
                                                <span style={{ color: "var(--earth-text-muted)" }}> {context.after}</span>
                                            )}
                                        </p>
                                        {highlight && (
                                            <p className="mt-2 text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                                Position&nbsp;: Page {highlight.pageNumber} • {highlight.confidence === "fallback" ? "Approximation" : "Alignement"}
                                            </p>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    {isLoading && (
                        <div className="p-6 rounded-xl border border-dashed" style={{ borderColor: "var(--earth-border)", backgroundColor: "var(--earth-surface)" }}>
                            <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>
                                Chargement du PDF en cours...
                            </p>
                        </div>
                    )}

                    {loadError && (
                        <div className="p-6 rounded-xl border" style={{ borderColor: "var(--earth-border)", backgroundColor: "var(--earth-surface)" }}>
                            <p className="text-sm font-semibold" style={{ color: "var(--earth-accent)" }}>
                                Erreur lors du chargement du PDF
                            </p>
                            <p className="text-sm" style={{ color: "var(--earth-text-muted)" }}>{loadError}</p>
                        </div>
                    )}

                    {!isLoading && !loadError && numPages > 0 && (
                        <div className="space-y-12">
                            {Array.from({ length: numPages }, (_, index) => {
                                const pageNumber = index + 1;
                                const viewport = pageViewports[pageNumber];
                                const aspectRatio = viewport ? viewport.height / viewport.width : 1.414;
                                const highlights = filteredPageHighlights[pageNumber] ?? [];

                                return (
                                    <div key={pageNumber} className="space-y-3">
                                        <div
                                            className="relative w-full rounded-2xl border shadow-lg"
                                            style={{
                                                borderColor: "var(--earth-border)",
                                                backgroundColor: "var(--earth-surface-elevated)",
                                                overflow: "visible",
                                            }}
                                        >
                                            <div
                                                className="relative w-full"
                                                style={{ position: "relative", width: "100%", paddingBottom: `${aspectRatio * 100}%` }}
                                            >
                                                <div className="absolute inset-0 overflow-hidden rounded-2xl">
                                                    <PdfPageCanvas pageNumber={pageNumber} pdfDocRef={pdfDocRef} />
                                                </div>
                                                {annotationsVisible &&
                                                    highlights.map((highlight) => {
                                                        const meta = SUGGESTION_TYPE_META[highlight.suggestion.type];
                                                        const isActive = focusedKey === highlight.key;
                                                        const tooltipAbove = highlight.rect.top > 65;
                                                        const tooltipStyle: CSSProperties = tooltipAbove
                                                            ? {
                                                                  bottom: "calc(100% + 8px)",
                                                                  left: "50%",
                                                                  transform: "translateX(-50%)",
                                                              }
                                                            : {
                                                                  top: "calc(100% + 8px)",
                                                                  left: "50%",
                                                                  transform: "translateX(-50%)",
                                                              };
                                                        const snippet =
                                                            highlight.context.match ||
                                                            getContextFallbackText(highlight.suggestion);
                                                        const context = highlight.context;
                                                        const suggestion = highlight.suggestion;
                                                        const priorityLabel = suggestion.priority;

                                                        return (
                                                            <div
                                                                key={highlight.key}
                                                                className="absolute"
                                                                style={{
                                                                    top: `${highlight.rect.top}%`,
                                                                    left: `${highlight.rect.left}%`,
                                                                    width: `${highlight.rect.width}%`,
                                                                    height: `${highlight.rect.height}%`,
                                                                    minWidth: "56px",
                                                                    minHeight: "34px",
                                                                }}
                                                                ref={(node) => {
                                                                    if (!node) {
                                                                        highlightElementsRef.current.delete(highlight.key);
                                                                    } else {
                                                                        highlightElementsRef.current.set(highlight.key, node);
                                                                    }
                                                                }}
                                                            >
                                                                <button
                                                                    type="button"
                                                                    aria-label={`Suggestion ${meta.label} page ${highlight.pageNumber}`}
                                                                    className={`relative flex h-full w-full items-center justify-center rounded-lg border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--earth-gold)] ${
                                                                        isActive ? "scale-[1.02] shadow-lg" : "scale-100 shadow"
                                                                    }`}
                                                                    style={{
                                                                        backgroundColor: isActive
                                                                            ? "rgba(255,255,255,0.96)"
                                                                            : "rgba(255,255,255,0.9)",
                                                                        borderColor: meta.border,
                                                                        color: meta.text,
                                                                        padding: "0 0.4rem",
                                                                    }}
                                                                    onMouseEnter={() => {
                                                                        navigationIntentRef.current = false;
                                                                        setFocusedKey(highlight.key);
                                                                    }}
                                                                    onMouseLeave={() => {
                                                                        if (focusedKey === highlight.key) {
                                                                            setFocusedKey(null);
                                                                        }
                                                                    }}
                                                                    onFocus={() => {
                                                                        navigationIntentRef.current = true;
                                                                        setFocusedKey(highlight.key);
                                                                    }}
                                                                    onBlur={() => {
                                                                        if (focusedKey === highlight.key) {
                                                                            setFocusedKey(null);
                                                                        }
                                                                    }}
                                                                    onClick={() => handleManualFocus(highlight.key)}
                                                                >
                                                                    <span className="flex items-center gap-1 text-[0.72rem] font-semibold uppercase tracking-wide">
                                                                        <span
                                                                            className="inline-flex items-center justify-center rounded-full px-2 py-[2px] text-[0.65rem] font-bold"
                                                                            style={{ backgroundColor: "rgba(0,0,0,0.05)", color: meta.text }}
                                                                        >
                                                                            #{highlight.order}
                                                                        </span>
                                                                        <MapPin className="h-3.5 w-3.5" />
                                                                        {meta.label}
                                                                    </span>
                                                                </button>

                                                                {isActive && (
                                                                    <div
                                                                        className="absolute z-40 rounded-xl border bg-white/95 p-4 text-left shadow-2xl backdrop-blur-sm"
                                                                        style={{
                                                                            ...tooltipStyle,
                                                                            width: "max-content",
                                                                            minWidth: "260px",
                                                                            maxWidth: "420px",
                                                                        }}
                                                                    >
                                                                        <div className="flex items-center justify-between gap-3 mb-2">
                                                                            <span
                                                                                className="inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[0.7rem] font-semibold"
                                                                                style={{ backgroundColor: "rgba(0,0,0,0.05)", color: meta.text }}
                                                                            >
                                                                                #{highlight.order}
                                                                            </span>
                                                                            <span
                                                                                className="text-[0.6rem] uppercase tracking-[0.18em]"
                                                                                style={{ color: "var(--earth-text-muted)" }}
                                                                            >
                                                                                {meta.label} • {priorityLabel}
                                                                            </span>
                                                                        </div>
                                                                        <p
                                                                            className="text-[0.65rem] font-semibold uppercase tracking-[0.16em]"
                                                                            style={{ color: "var(--earth-text-muted)" }}
                                                                        >
                                                                            {suggestion.section}
                                                                        </p>
                                                                        <p
                                                                            className="mt-2 text-sm leading-relaxed font-medium"
                                                                            style={{ color: "var(--earth-text)", wordBreak: "break-word" }}
                                                                        >
                                                                            {suggestion.suggestion}
                                                                        </p>
                                                                        {suggestion.exactReplacement && (
                                                                            <div
                                                                                className="mt-3 rounded-lg border px-3 py-2"
                                                                                style={{ borderColor: "var(--earth-gold)", backgroundColor: "var(--earth-surface)" }}
                                                                            >
                                                                                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--earth-primary)" }}>
                                                                                    Proposition
                                                                                </p>
                                                                                <p className="mt-1 text-sm" style={{ color: "var(--earth-text)" }}>
                                                                                    {suggestion.exactReplacement}
                                                                                </p>
                                                                            </div>
                                                                        )}
                                                                        {snippet && (
                                                                            <div className="mt-3">
                                                                                <p className="text-[0.62rem] uppercase tracking-[0.12em]" style={{ color: "var(--earth-text-muted)" }}>
                                                                                    Extrait repéré
                                                                                </p>
                                                                                <p className="text-sm leading-relaxed" style={{ color: "var(--earth-text)" }}>
                                                                                    {context.before && (
                                                                                        <span style={{ color: "var(--earth-text-muted)" }}>{context.before} </span>
                                                                                    )}
                                                                                    <mark
                                                                                        style={{
                                                                                            backgroundColor: "var(--earth-gold-light)",
                                                                                            color: "var(--earth-primary)",
                                                                                            padding: "0 0.2rem",
                                                                                            borderRadius: "6px",
                                                                                        }}
                                                                                    >
                                                                                        {context.match || snippet}
                                                                                    </mark>
                                                                                    {context.after && (
                                                                                        <span style={{ color: "var(--earth-text-muted)" }}> {context.after}</span>
                                                                                    )}
                                                                                </p>
                                                                            </div>
                                                                        )}
                                                                        {(suggestion.rationale || suggestion.impact) && (
                                                                            <div className="mt-3 space-y-1 text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                                                                {suggestion.rationale && (
                                                                                    <p>
                                                                                        <strong>Pourquoi&nbsp;:</strong> {suggestion.rationale}
                                                                                    </p>
                                                                                )}
                                                                                {suggestion.impact && (
                                                                                    <p>
                                                                                        <strong>Impact&nbsp;:</strong> {suggestion.impact}
                                                                                    </p>
                                                                                )}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                            </div>
                                        </div>
                                        {highlights.length > 0 && (
                                            <div className="space-y-2">
                                                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--earth-text-muted)" }}>
                                                    <span>Page {pageNumber}</span>
                                                    {highlights.some((item) => item.confidence === "fallback") && (
                                                        <span className="rounded-full bg-[var(--earth-surface)] px-2 py-0.5">
                                                            Position approximative pour certaines suggestions
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex flex-wrap gap-2">
                                                    {highlights.map((entry) => {
                                                        const meta = SUGGESTION_TYPE_META[entry.suggestion.type];
                                                        return (
                                                            <span
                                                                key={entry.key}
                                                                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold"
                                                                style={{
                                                                    backgroundColor: meta.bg,
                                                                    color: meta.text,
                                                                    border: `1px solid ${meta.border}`,
                                                                }}
                                                            >
                                                                #{entry.order}
                                                                <span>{meta.label}</span>
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
