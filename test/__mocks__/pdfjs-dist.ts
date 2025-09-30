export const GlobalWorkerOptions: { workerSrc: string } = {
    workerSrc: 'mock-worker.js',
};

interface MockPdfPage {
    getViewport: ({ scale }: { scale: number }) => { width: number; height: number };
    getTextContent: () => Promise<{ items: Array<{ str: string }> }>;
    cleanup: () => void;
}

interface MockPdfDocument {
    numPages: number;
    getPage: (pageNumber: number) => Promise<MockPdfPage>;
    destroy: () => void;
}

interface MockLoadingTask {
    promise: Promise<MockPdfDocument>;
    destroy: () => void;
}

export const getDocument = (params: { url: string }): MockLoadingTask => {
    // Mock implementation - params.url could be used for different mock behavior
    console.debug('Mock getDocument called with URL:', params.url);
    const createPage = (): MockPdfPage => ({
        getViewport: ({ scale }) => ({ width: 612 * scale, height: 792 * scale }),
        getTextContent: async () => ({ items: [] }),
        cleanup: () => undefined,
    });

    const document: MockPdfDocument = {
        numPages: 1,
        getPage: async () => createPage(),
        destroy: () => undefined,
    };

    return {
        promise: Promise.resolve(document),
        destroy: () => undefined,
    };
};
