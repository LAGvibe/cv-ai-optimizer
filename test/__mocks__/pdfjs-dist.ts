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

export const getDocument = (_params: { url: string }): MockLoadingTask => {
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
