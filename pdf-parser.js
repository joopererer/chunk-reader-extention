/**
 * pdf-parser.js — ChunkReader PDF parsing module (v1.6.0)
 * Exposes window.__ChunkReaderPDFParser with:
 *   - isPdfPage(): boolean
 *   - parsePdfBuffer(arrayBuffer, onProgress): Promise<{title, chunks: [{type, text}]}>
 */
(function () {
  'use strict';
  if (window.__ChunkReaderPDFParser) return;

  const pdfjsLib = window['pdfjs-dist'] || window.pdfjsLib;
  if (!pdfjsLib) {
    console.warn('[ChunkReader] pdfjs-dist not loaded');
    return;
  }

  // Set worker source — use web_accessible_resource URL
  pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdf.worker.min.js');

  /* ── PDF page detection ── */
  function isPdfPage() {
    if (document.contentType === 'application/pdf') return true;
    if (document.querySelector('embed[type="application/pdf"]')) return true;
    const pathname = location.pathname.toLowerCase();
    if (pathname.endsWith('.pdf')) return true;
    if (/^\/pdf\/\d+\.\d+/.test(location.pathname)) return true;
    if (document.querySelector('#viewer') && document.querySelector('.page')) return true;
    return false;
  }

  /* ── Normalize URL for progress key (strip #page= etc.) ── */
  function normalizePdfUrl(url) {
    try {
      const u = new URL(url);
      u.hash = '';
      return u.toString();
    } catch (_) {
      return url.replace(/#.*$/, '');
    }
  }

  /* ── Hyphenation fix: rejoin broken words ── */
  function fixHyphenation(text) {
    return text.replace(/(\w)-\s*\n\s*(\w)/g, '$1$2');
  }

  /* ── Header/footer filter ── */
  function isHeaderFooter(item, pageHeight) {
    const y = item.transform[5];
    const margin = pageHeight * 0.06;
    if (y > pageHeight - margin || y < margin) return true;
    return false;
  }

  /* ── Isolated page number detection ── */
  function isPageNumber(text) {
    const trimmed = text.trim();
    return /^\d{1,4}$/.test(trimmed) ||
      /^[ivxlcdm]+$/i.test(trimmed) ||
      /^page\s*\d+$/i.test(trimmed) ||
      /^-?\s*\d+\s*-$/.test(trimmed);
  }

  /* ── Filter out rotated text (vertical watermarks etc.) ── */
  function isRotatedText(item) {
    const matrix = item.transform;
    if (Math.abs(matrix[0]) < 0.1 && Math.abs(matrix[3]) < 0.1) return true;
    return false;
  }

  /* ── Estimate average font size ── */
  function estimateAvgFontSize(items) {
    if (items.length === 0) return 12;
    const sizes = items.map(it => Math.abs(it.transform[0]) || 12);
    sizes.sort((a, b) => a - b);
    const mid = Math.floor(sizes.length / 2);
    return sizes.length % 2 ? sizes[mid] : (sizes[mid - 1] + sizes[mid]) / 2;
  }

  /* ── Estimate average line height from Y gaps ── */
  function estimateAvgLineHeight(lines) {
    if (lines.length < 2) return 14;
    const gaps = [];
    for (let i = 1; i < lines.length; i++) {
      const gap = Math.abs(lines[i - 1].y - lines[i].y);
      if (gap > 0 && gap < 50) gaps.push(gap);
    }
    if (gaps.length === 0) return 14;
    gaps.sort((a, b) => a - b);
    const mid = Math.floor(gaps.length / 2);
    return gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
  }

  /* ── Group items into lines (sorted by Y desc) ── */
  function groupIntoLines(items) {
    if (items.length === 0) return [];
    
    // Sort by Y descending (top to bottom), then X ascending
    const sorted = [...items].sort((a, b) => {
      const dy = b.transform[5] - a.transform[5];
      if (Math.abs(dy) > 3) return dy;
      return a.transform[4] - b.transform[4];
    });

    const lines = [];
    let currentLine = [];
    let lastY = null;

    for (const item of sorted) {
      const y = item.transform[5];
      if (lastY !== null && Math.abs(y - lastY) > 3) {
        if (currentLine.length > 0) {
          currentLine.sort((a, b) => a.transform[4] - b.transform[4]);
          lines.push({ items: currentLine, y: lastY });
        }
        currentLine = [];
      }
      currentLine.push(item);
      lastY = y;
    }
    if (currentLine.length > 0) {
      currentLine.sort((a, b) => a.transform[4] - b.transform[4]);
      lines.push({ items: currentLine, y: lastY });
    }
    return lines;
  }

  /* ── Build line text with proper word spacing ── */
  function buildLineText(line) {
    const items = line.items;
    if (items.length === 0) return { text: '', fontSize: 0 };

    let lineText = '';
    let lineFontSize = 0;
    let prevEnd = null;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const x = item.transform[4];
      const w = item.width || 0;
      const fontSize = Math.abs(item.transform[0]) || 12;
      lineFontSize = Math.max(lineFontSize, fontSize);

      if (prevEnd !== null) {
        const gap = x - prevEnd;
        const prevStr = items[i - 1].str;
        const currStr = item.str;

        const needsSpace = (
          gap > fontSize * 0.15 ||
          (!/[\s\-]$/.test(prevStr) && !/^[\s.,;:!?)\]}>]/.test(currStr))
        );

        if (needsSpace) {
          lineText += ' ';
        }
      }

      lineText += item.str;
      prevEnd = x + w;
    }

    return { text: lineText.trim(), fontSize: lineFontSize };
  }

  /* ── Heading detection ── */
  function isHeading(lineText, avgFontSize, lineFontSize) {
    const trimmed = lineText.trim();
    if (!trimmed || trimmed.length > 100) return false;

    if (lineFontSize > avgFontSize * 1.3) return true;

    const sectionPatterns = [
      /^(abstract|摘要)\s*$/i,
      /^\d+\.?\s+[A-Z][a-zA-Z\s&:]+$/,
      /^\d+\.\d+\.?\s+[A-Z]/,
      /^(references|bibliography|acknowledg?ments?)\s*$/i,
      /^(appendix|附录)\s*[:\d]?/i,
      /^[IVX]+\.?\s+[A-Z]/,
      /^(keywords|index terms)\s*[:.]/i,
    ];

    for (const pat of sectionPatterns) {
      if (pat.test(trimmed)) return true;
    }

    return false;
  }

  /* ── ITEM-LEVEL FIRST: Detect dual-column at item level, then split ── */
  function parsePageContent(textContent, pageWidth, pageHeight) {
    // Step 1: Filter raw items
    const rawItems = textContent.items
      .filter(it => it.str && it.str.trim().length > 0)
      .filter(it => !isHeaderFooter(it, pageHeight))
      .filter(it => !isPageNumber(it.str))
      .filter(it => !isRotatedText(it));

    if (rawItems.length === 0) return [];

    const avgFontSize = estimateAvgFontSize(rawItems);
    const pageMidX = pageWidth / 2;

    // Step 2: Sort items by Y descending (top to bottom)
    const sortedItems = [...rawItems].sort((a, b) => {
      const dy = b.transform[5] - a.transform[5];
      if (Math.abs(dy) > 3) return dy;
      return a.transform[4] - b.transform[4];
    });

    // Step 3: Group items into Y-bands (rough horizontal slices)
    const yBands = [];
    let currentBand = [];
    let lastBandY = null;

    for (const item of sortedItems) {
      const y = item.transform[5];
      
      // New band if Y gap is significant (> 30px)
      if (lastBandY !== null && Math.abs(y - lastBandY) > 30) {
        if (currentBand.length > 0) {
          yBands.push(currentBand);
        }
        currentBand = [];
      }
      currentBand.push(item);
      lastBandY = y;
    }
    if (currentBand.length > 0) {
      yBands.push(currentBand);
    }

    // Step 4: For each Y-band, detect if it's dual-column and split accordingly
    const allBlocks = [];

    for (const band of yBands) {
      // Calculate X bounds for this band
      let bandXMin = Infinity, bandXMax = -Infinity;
      for (const item of band) {
        const x = item.transform[4];
        const w = item.width || 0;
        bandXMin = Math.min(bandXMin, x);
        bandXMax = Math.max(bandXMax, x + w);
      }

      // Detect if this band spans both columns
      const spansLeft = bandXMin < pageMidX - 15;
      const spansRight = bandXMax > pageMidX + 15;
      const isDualColumn = spansLeft && spansRight && (bandXMax - bandXMin) > pageWidth * 0.5;

      if (isDualColumn) {
        // Split items into left and right buckets by centerX
        const leftItems = [];
        const rightItems = [];
        
        for (const item of band) {
          const x = item.transform[4];
          const w = item.width || 0;
          const centerX = x + w / 2;
          
          if (centerX < pageMidX) {
            leftItems.push(item);
          } else {
            rightItems.push(item);
          }
        }

        // Process left column first: group into lines, then merge paragraphs
        const leftLines = groupIntoLines(leftItems);
        const leftBlocks = processLinesToBlocks(leftLines, avgFontSize, pageWidth);
        allBlocks.push(...leftBlocks);

        // Then process right column
        const rightLines = groupIntoLines(rightItems);
        const rightBlocks = processLinesToBlocks(rightLines, avgFontSize, pageWidth);
        allBlocks.push(...rightBlocks);
      } else {
        // Single column band: process normally
        const lines = groupIntoLines(band);
        const blocks = processLinesToBlocks(lines, avgFontSize, pageWidth);
        allBlocks.push(...blocks);
      }
    }

    // Calculate avgLineHeight for paragraph merging
    const allLines = groupIntoLines(rawItems);
    const avgLineHeight = estimateAvgLineHeight(allLines);
    allBlocks._avgLineHeight = avgLineHeight;

    return allBlocks;
  }

  /* ── Process lines into blocks (headings and lines with metadata) ── */
  function processLinesToBlocks(lines, avgFontSize, pageWidth) {
    const blocks = [];
    
    // Calculate column bounds
    let colLeft = Infinity, colRight = -Infinity;
    for (const line of lines) {
      for (const item of line.items) {
        const x = item.transform[4];
        const w = item.width || 0;
        colLeft = Math.min(colLeft, x);
        colRight = Math.max(colRight, x + w);
      }
    }
    const colWidth = colRight - colLeft;

    for (const line of lines) {
      const { text: lineText, fontSize: lineFontSize } = buildLineText(line);

      if (!lineText) continue;
      if (isPageNumber(lineText)) continue;

      // Check if heading
      if (isHeading(lineText, avgFontSize, lineFontSize)) {
        blocks.push({ type: 'heading', text: lineText });
        continue;
      }

      // Calculate line metrics
      const lineItems = line.items;
      let lineXStart = Infinity, lineXEnd = -Infinity;
      for (const item of lineItems) {
        const x = item.transform[4];
        const w = item.width || 0;
        lineXStart = Math.min(lineXStart, x);
        lineXEnd = Math.max(lineXEnd, x + w);
      }
      const lineWidth = lineXEnd - lineXStart;
      const lineIndent = lineXStart - colLeft;

      blocks.push({
        type: 'line',
        text: lineText,
        fontSize: lineFontSize,
        y: line.y,
        xStart: lineXStart,
        indent: lineIndent,
        lineWidth: lineWidth,
        colWidth: colWidth
      });
    }

    return blocks;
  }

  /* ── Merge consecutive lines into paragraphs with smarter splitting ── */
  function mergeParagraphs(allBlocks) {
    const result = [];
    let currentParagraph = '';
    let avgLineHeight = allBlocks._avgLineHeight || 14;

    for (let i = 0; i < allBlocks.length; i++) {
      const block = allBlocks[i];

      if (block.type === 'heading') {
        if (currentParagraph.trim()) {
          result.push({ type: 'paragraph', text: currentParagraph.trim() });
          currentParagraph = '';
        }
        result.push({ type: 'heading', text: block.text });
        continue;
      }

      const lineText = block.text;
      const lineY = block.y || 0;
      const lineIndent = block.indent || 0;
      const lineWidth = block.lineWidth || 0;
      const colWidth = block.colWidth || 500;
      const lineFontSize = block.fontSize || 12;

      if (!currentParagraph) {
        currentParagraph = lineText;
        continue;
      }

      // Get previous line info
      const prevBlock = allBlocks[i - 1];
      const prevY = prevBlock.y || 0;
      const deltaY = Math.abs(prevY - lineY);

      // Check paragraph break conditions
      const shouldBreak = (
        deltaY > avgLineHeight * 1.35 ||
        lineIndent > lineFontSize * 1.2 ||
        (/[.!?。！？]\s*$/.test(currentParagraph) && lineWidth < colWidth * 0.82)
      );

      const prevEndsWithHyphen = /-$/.test(currentParagraph);

      if (prevEndsWithHyphen) {
        currentParagraph = currentParagraph.replace(/-\s*$/, '') + lineText;
      } else if (shouldBreak) {
        result.push({ type: 'paragraph', text: currentParagraph.trim() });
        currentParagraph = lineText;
      } else {
        currentParagraph += ' ' + lineText;
      }
    }

    if (currentParagraph.trim()) {
      result.push({ type: 'paragraph', text: currentParagraph.trim() });
    }

    return result;
  }

  /* ── Extract title from first heading or first significant text ── */
  function extractTitle(chunks) {
    for (const chunk of chunks) {
      if (chunk.type === 'heading') return chunk.text;
    }
    for (const chunk of chunks) {
      if (chunk.type === 'paragraph' && chunk.text.length > 5) {
        const firstLine = chunk.text.split(/[.!?。！？]/)[0];
        if (firstLine.length < 120) return firstLine;
        return firstLine.substring(0, 100) + '...';
      }
    }
    return 'Untitled PDF';
  }

  /* ── Main parse function ── */
  async function parsePdfBuffer(arrayBuffer, onProgress) {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    const numPages = pdf.numPages;
    const allChunks = [];

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      if (onProgress) {
        onProgress(pageNum, numPages);
      }

      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1.0 });
      const pageWidth = viewport.width;
      const pageHeight = viewport.height;

      const textContent = await page.getTextContent();
      const blocks = parsePageContent(textContent, pageWidth, pageHeight);
      allChunks.push(...blocks);
    }

    const merged = mergeParagraphs(allChunks);

    for (const chunk of merged) {
      chunk.text = fixHyphenation(chunk.text);
    }

    const title = extractTitle(merged);

    return { title, chunks: merged };
  }

  /* ── Expose API ── */
  window.__ChunkReaderPDFParser = {
    isPdfPage,
    parsePdfBuffer,
    normalizePdfUrl,
  };
})();
