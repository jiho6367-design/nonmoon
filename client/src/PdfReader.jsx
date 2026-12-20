import React, { useEffect, useRef, useState } from "react";
import {
  getDocument,
  TextLayer,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import workerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import {
  ChevronLeft,
  ChevronRight,
  Highlighter,
  ZoomIn,
  ZoomOut,
  X,
} from "lucide-react";
import { isDemo } from "#data";
import "./pdf-reader.css";

GlobalWorkerOptions.workerSrc = workerUrl;

// Store rectangles relative to the PDF viewport. Searching the quote again
// would confuse identical sentences and different occurrences on the page.
function readSelection(sheet, page) {
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return null;
  const layer = sheet.querySelector(".textLayer");
  if (
    !layer?.contains(selection.anchorNode) ||
    !layer.contains(selection.focusNode)
  )
    return null;
  const quote = selection
    .toString()
    .trim()
    .replace(/\s*\n\s*/g, " ");
  if (!quote) return null;
  const bounds = sheet.getBoundingClientRect();
  const boxes = [];
  for (const rect of selection.getRangeAt(0).getClientRects()) {
    const x = Math.max(bounds.left, rect.left),
      y = Math.max(bounds.top, rect.top);
    const w = Math.min(bounds.right, rect.right) - x,
      h = Math.min(bounds.bottom, rect.bottom) - y;
    if (w < 0.5 || h < 0.5) continue;
    const box = [
      (x - bounds.left) / bounds.width,
      (y - bounds.top) / bounds.height,
      w / bounds.width,
      h / bounds.height,
    ];
    // A Hangul line can have one text node per character. Browsers also
    // report both the node and the enclosing span. Merge only neighbours
    // on the same baseline to avoid painting the gutter between columns.
    const line = boxes.at(-1);
    const overlap = line
      ? Math.min(line[1] + line[3], box[1] + box[3]) - Math.max(line[1], box[1])
      : 0;
    if (
      line &&
      overlap >= 0.7 * Math.min(line[3], box[3]) &&
      box[0] <= line[0] + line[2] + 0.002 &&
      box[0] + box[2] >= line[0] - 0.002
    ) {
      const end = Math.max(line[0] + line[2], box[0] + box[2]);
      const bottom = Math.max(line[1] + line[3], box[1] + box[3]);
      line[0] = Math.min(line[0], box[0]);
      line[2] = end - line[0];
      line[1] = Math.min(line[1], box[1]);
      line[3] = bottom - line[1];
    } else boxes.push(box);
    if (boxes.length > 128) return { quote, page, anchor: null };
  }
  return { quote, page, anchor: boxes.length ? boxes : null };
}

export default function PdfReader({
  fileUrl,
  page,
  onPageChange,
  title,
  onCite,
  focus,
  clearFocus,
}) {
  const wrapRef = useRef(null);
  const scrollRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState(null);
  const [ready, setReady] = useState(null);
  const hostRef = useRef(null);
  const [pdf, setPdf] = useState(null);
  const [width, setWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState("");
  const [pageText, setPageText] = useState("");
  const [textError, setTextError] = useState("");
  const [pageInput, setPageInput] = useState(String(page));
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const element = wrapRef.current;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(
        Math.max(160, Math.floor((entry.contentRect.width - 28) * zoom)),
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [zoom]);

  useEffect(() => {
    function update() {
      const sheet = hostRef.current?.firstElementChild;
      setSelection(sheet ? readSelection(sheet, page) : null);
    }
    document.addEventListener("selectionchange", update);
    return () => document.removeEventListener("selectionchange", update);
  }, [page]);
  useEffect(() => {
    setSelection(null);
    scrollRef.current?.scrollTo(0, 0);
  }, [page, fileUrl]);

  useEffect(() => {
    const sheet = hostRef.current?.firstElementChild;
    if (
      !sheet ||
      !focus ||
      ready?.page !== page ||
      focus.page !== page ||
      ready.width !== width
    )
      return;
    const marks = (focus.anchor ?? []).map(([x, y, w, h]) => {
      const node = document.createElement("i");
      node.className = "source-mark";
      node.setAttribute("aria-hidden", "true");
      Object.assign(node.style, {
        left: x * 100 + "%",
        top: y * 100 + "%",
        width: w * 100 + "%",
        height: h * 100 + "%",
      });
      sheet.append(node);
      return node;
    });
    const region = scrollRef.current;
    if (marks[0]) {
      const bounds = marks[0].getBoundingClientRect();
      const scroll = region.getBoundingClientRect();
      region.scrollBy(
        bounds.left - scroll.left - region.clientWidth / 4,
        bounds.top - scroll.top - region.clientHeight / 3,
      );
    } else region.scrollTo(0, 0);
    if (window.matchMedia("(max-width: 960px)").matches)
      wrapRef.current?.scrollIntoView({ block: "start" });
    return () => marks.forEach((m) => m.remove());
  }, [focus, ready, page, width]);

  useEffect(() => {
    let cancelled = false;
    setPdf(null);
    setError("");
    setPageText("");
    setLoading(true);
    setRendering(false);
    hostRef.current.replaceChildren();
    const controller = new AbortController();
    let task;
    let timedOut = false;
    let rejectTimeout;
    const deadline = new Promise((_, reject) => {
      rejectTimeout = reject;
    });
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
      rejectTimeout(new Error("PDF_TIMEOUT"));
    }, 30000);
    const load = async () => {
      const response = await fetch(fileUrl, {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) {
        const message =
          response.status === 401
            ? "로그인이 만료되었습니다. 다시 로그인한 뒤 원문을 열어 주세요."
            : response.status === 403
              ? "이 논문의 원문을 볼 권한이 없습니다. 팀 소속을 확인해 주세요."
              : response.status === 404
                ? "원본 PDF 파일을 찾을 수 없습니다. 업로드한 파일이 보관되어 있는지 확인해 주세요."
                : `PDF 파일 요청에 실패했습니다. (HTTP ${response.status})`;
        throw Object.assign(new Error(message), { userMessage: message });
      }
      const data = new Uint8Array(await response.arrayBuffer());
      if (cancelled) return null;
      if (String.fromCharCode(...data.subarray(0, 5)) !== "%PDF-") {
        const message =
          "서버에서 PDF 대신 다른 응답을 받았습니다. 로그인과 실행 주소를 확인해 주세요.";
        throw Object.assign(new Error(message), { userMessage: message });
      }
      const materials = new URL("/pdfjs/", window.location.href).href;
      task = getDocument({
        data,
        ...(isDemo
          ? { useWasm: false }
          : {
              cMapUrl: materials + "cmaps/",
              cMapPacked: true,
              standardFontDataUrl: materials + "standard_fonts/",
              wasmUrl: materials + "wasm/",
            }),
      });
      return task.promise;
    };
    Promise.race([load(), deadline])
      .then((document) => {
        if (!cancelled && document) setPdf(document);
      })
      .catch((failure) => {
        if (!cancelled) {
          setError(
            timedOut
              ? "PDF를 불러오는 시간이 초과됐습니다. 서버 연결을 확인한 뒤 다시 불러와 주세요."
              : failure.userMessage ||
                  (failure.name === "InvalidPDFException"
                    ? "PDF가 손상되었거나 지원하지 않는 형식입니다. 원본 파일을 확인해 주세요."
                    : failure.name === "PasswordException"
                      ? "암호로 보호된 PDF입니다. 암호를 해제한 파일을 업로드해 주세요."
                      : "PDF 읽기 모듈 또는 연결에 문제가 생겼습니다. 다시 불러오기를 누르거나 새 창에서 원문을 확인해 주세요."),
          );
          task?.destroy().catch(() => {});
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      controller.abort();
      task?.destroy().catch(() => {});
    };
  }, [fileUrl, reload]);

  useEffect(() => {
    if (pdf && (page < 1 || page > pdf.numPages))
      onPageChange(Math.min(Math.max(page, 1), pdf.numPages));
  }, [pdf, page, onPageChange]);

  useEffect(() => setPageInput(String(page)), [page]);

  useEffect(() => {
    if (!pdf || !width || page < 1 || page > pdf.numPages) return;
    let cancelled = false;
    let renderTask, textLayer;
    setReady(null);
    setSelection(null);
    // A fresh canvas isolates cancelled work from subsequent page renders.
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `${title}, ${page}페이지`);
    const sheet = document.createElement("div");
    sheet.className = "pdf-sheet";
    sheet.append(canvas);
    hostRef.current.replaceChildren(sheet);
    setRendering(true);
    setError("");
    setPageText("");
    setTextError("");
    (async () => {
      try {
        const current = await pdf.getPage(page);
        if (cancelled) return;
        const original = current.getViewport({ scale: 1 });
        const viewport = current.getViewport({ scale: width / original.width });
        const ratio = Math.min(
          window.devicePixelRatio || 1,
          2,
          Math.sqrt(16000000 / (viewport.width * viewport.height)),
        );
        sheet.style.width = viewport.width + "px";
        sheet.style.height = viewport.height + "px";
        sheet.style.setProperty("--total-scale-factor", String(viewport.scale));
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        renderTask = current.render({
          canvasContext: canvas.getContext("2d"),
          viewport,
          transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
        });
        await renderTask.promise;
        if (cancelled) return;
        setRendering(false);
        setReady({ page, width });
        try {
          const content = await current.getTextContent();
          if (cancelled) return;
          const layer = document.createElement("div");
          layer.className = "textLayer";
          layer.setAttribute("aria-hidden", "true");
          sheet.append(layer);
          textLayer = new TextLayer({
            textContentSource: content,
            container: layer,
            viewport,
          });
          await textLayer.render();
          if (!cancelled)
            setPageText(
              content.items
                .filter((item) => "str" in item)
                .map((item) => item.str + (item.hasEOL ? "\n" : ""))
                .join("")
                .trim(),
            );
        } catch {
          if (!cancelled)
            setTextError("이 페이지의 텍스트를 추출하지 못했습니다.");
        }
      } catch (failure) {
        if (!cancelled && failure.name !== "RenderingCancelledException") {
          setError(
            "페이지를 표시하지 못했습니다. 새 창에서 원문을 확인해 주세요.",
          );
          setRendering(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      renderTask?.cancel();
      textLayer?.cancel();
      sheet.remove();
    };
  }, [pdf, width, page, title]);

  const applyPage = (event) => {
    event.preventDefault();
    const selected = Number(pageInput);
    if (
      pdf &&
      Number.isInteger(selected) &&
      selected >= 1 &&
      selected <= pdf.numPages
    )
      onPageChange(selected);
    else setPageInput(String(page));
  };

  return (
    <div className="pdf-reader" data-testid="pdf-reader" ref={wrapRef}>
      <div className="pdf-reader-controls">
        <button
          type="button"
          disabled={!pdf || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="이전 PDF 페이지"
        >
          <ChevronLeft />
        </button>
        <form onSubmit={applyPage}>
          <label htmlFor="pdf-page-number" className="sr-only">
            PDF 페이지 번호
          </label>
          <input
            id="pdf-page-number"
            type="number"
            min="1"
            max={pdf?.numPages || 1}
            value={pageInput}
            onChange={(event) => setPageInput(event.target.value)}
            disabled={!pdf}
          />
          <span>/ {pdf?.numPages || "—"}</span>
          <button type="submit" disabled={!pdf}>
            이동
          </button>
        </form>
        <button
          type="button"
          disabled={!pdf || page >= pdf.numPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="다음 PDF 페이지"
        >
          <ChevronRight />
        </button>
        <div className="zoom-tools">
          <button
            type="button"
            aria-label="PDF 축소"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => z - 0.25)}
          >
            <ZoomOut />
          </button>
          <button
            type="button"
            aria-label="페이지 너비에 맞추기"
            onClick={() => setZoom(1)}
          >
            {zoom * 100}%
          </button>
          <button
            type="button"
            aria-label="PDF 확대"
            disabled={zoom >= 2.5}
            onClick={() => setZoom((z) => z + 0.25)}
          >
            <ZoomIn />
          </button>
        </div>
      </div>
      <div className="reader-frame">
        {selection ? (
          <button
            type="button"
            className="selection-action primary"
            onPointerDown={(e) => e.preventDefault()}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onCite(selection);
              window.getSelection()?.removeAllRanges();
              setSelection(null);
            }}
          >
            <Highlighter />
            선택한 문장 인용
          </button>
        ) : focus ? (
          <div className="source-info" role="status">
            {focus.anchor ? "선택한 문장" : "원문"} · {page}쪽
            <button aria-label="출처 표시 닫기" onClick={clearFocus}>
              <X />
            </button>
          </div>
        ) : null}
        <div
          className="pdf-scroll"
          ref={scrollRef}
          tabIndex="0"
          role="region"
          aria-label="PDF 문서 보기"
        >
          {(loading || rendering) && (
            <p className="pdf-reader-status" role="status">
              {loading ? "PDF를 불러오는 중…" : `${page}페이지를 그리는 중…`}
            </p>
          )}
          {error && (
            <div className="pdf-reader-error">
              <p role="alert">{error}</p>
              <button
                className="secondary"
                type="button"
                onClick={() => setReload((value) => value + 1)}
              >
                PDF 다시 불러오기
              </button>
            </div>
          )}
          <div
            className="pdf-canvas-host"
            ref={hostRef}
            aria-busy={loading || rendering}
          />
        </div>
      </div>
      {pdf && (
        <details className="pdf-page-text">
          <summary>현재 페이지 텍스트 · 인용문 복사</summary>
          <p>
            추출된 문장은 줄 순서가 원문과 다를 수 있습니다. 인용 전에 PDF와
            대조하세요.
          </p>
          {textError ? (
            <p role="status">{textError}</p>
          ) : (
            <pre tabIndex="0">
              {pageText ||
                (rendering
                  ? "텍스트를 불러오는 중…"
                  : "추출 가능한 텍스트가 없습니다. 스캔한 문서는 인용 카드에 문장을 직접 입력하세요.")}
            </pre>
          )}
        </details>
      )}
    </div>
  );
}
