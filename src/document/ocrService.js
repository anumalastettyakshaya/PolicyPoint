import { createWorker } from 'tesseract.js';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import tesseractWorkerUrl from 'tesseract.js/dist/worker.min.js?url';
import tesseractCoreUrl from 'tesseract.js-core/tesseract-core-simd.wasm.js?url';
import { MAX_PDF_PAGES, validateDocumentFile } from './fileValidation.js';

GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function canvasForViewport(viewport) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  return canvas;
}

function extractTextLinesFromItems(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const rows = [];
  let currentRow = null;

  for (const item of items) {
    const text = String(item?.str ?? '');
    if (!text.trim()) {
      if (item?.hasEOL && currentRow) currentRow = null;
      continue;
    }
    const y = Array.isArray(item?.transform) ? item.transform[5] : null;
    const x = Array.isArray(item?.transform) ? item.transform[4] : 0;
    const sameLine = currentRow
      && (y == null || currentRow.y == null || Math.abs(y - currentRow.y) <= 3);

    if (!sameLine) {
      currentRow = { y, parts: [{ x, text: text.trim() }] };
      rows.push(currentRow);
    } else {
      currentRow.parts.push({ x, text: text.trim() });
    }

    if (item?.hasEOL) {
      currentRow = null;
    }
  }

  return rows
    .map((row) => row.parts
      .sort((a, b) => a.x - b.x)
      .map((part) => part.text)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim())
    .filter(Boolean)
    .join('\n');
}

async function cleanupPdfResources({ pdf, loadingTask }) {
  if (pdf && typeof pdf.cleanup === 'function') {
    await pdf.cleanup().catch(() => {});
  }
  if (loadingTask && typeof loadingTask.destroy === 'function') {
    await loadingTask.destroy().catch(() => {});
  }
}

async function getPdfPages(file) {
  const data = await file.arrayBuffer();
  const loadingTask = getDocument({
    data,
    isEvalSupported: false,
    useSystemFonts: true,
  });

  let pdf = null;
  try {
    pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new Error(`The local checker supports up to ${MAX_PDF_PAGES} pages per PDF.`);
    }

    const pages = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      try {
        const textContent = await page.getTextContent();
        const embeddedText = extractTextLinesFromItems(textContent.items);
        if (embeddedText) {
          pages.push({ pageNumber, text: embeddedText, source: 'pdf-text', confidence: 100 });
          continue;
        }

        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = canvasForViewport(viewport);
        await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
        pages.push({ pageNumber, image: canvas });
      } finally {
        if (typeof page?.cleanup === 'function') {
          page.cleanup();
        }
      }
    }
    return pages;
  } finally {
    await cleanupPdfResources({ pdf, loadingTask });
  }
}

export async function extractDocumentText(file, { onProgress = () => {} } = {}) {
  validateDocumentFile(file);

  const pages = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
    ? await getPdfPages(file)
    : [{ pageNumber: 1, image: file }];
  const imagePages = pages.filter((page) => page.image);
  if (imagePages.length === 0) return pages;

  const worker = await createWorker('eng', 1, {
    workerPath: tesseractWorkerUrl,
    corePath: tesseractCoreUrl,
    langPath: `${import.meta.env.BASE_URL}tessdata`,
    logger: (status) => {
      if (status.status === 'recognizing text') {
        onProgress(`Reading sample document locally: ${Math.round((status.progress ?? 0) * 100)}%`);
      }
    },
  });
  try {
    for (const page of imagePages) {
      const { data } = await worker.recognize(page.image);
      page.text = data.text ?? '';
      page.source = 'ocr';
      page.confidence = typeof data.confidence === 'number' ? data.confidence : null;
      page.lines = Array.isArray(data.lines)
        ? data.lines.map((line) => ({
          text: String(line.text ?? '').trim(),
          confidence: typeof line.confidence === 'number' ? line.confidence : page.confidence,
        }))
        : [];
      delete page.image;
    }
  } finally {
    if (typeof worker?.terminate === 'function') {
      await worker.terminate().catch(() => {});
    }
  }
  return pages;
}
