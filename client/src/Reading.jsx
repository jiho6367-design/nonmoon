import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  FileText,
  BookOpenText,
  Plus,
  Quote,
  ScrollText,
  PenLine,
} from "lucide-react";
import { api, exportUrl, isDemo } from "#data";
import {
  Alert,
  Loading,
  Empty,
  Tags,
  date,
  useData,
  splitDate,
} from "./Common.jsx";
import { QuoteCard } from "./Cards.jsx";
const PdfReader = lazy(() => import("./PdfReader.jsx"));

function Summaries({ paper, edit, mode, refresh, jump, revision }) {
  const { data, error, retry } = useData(
    `/papers/${paper.id}/summaries`,
    revision,
  );
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function generate() {
    if (mode === "openai") {
      edit({ type: "generate", paper });
      return;
    }
    setBusy(true);
    setProblem("");
    try {
      await api(`/papers/${paper.id}/summaries`, { method: "POST", body: {} });
      refresh("원문에서 발췌했습니다.");
    } catch (e) {
      setProblem(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="summary-controls">
        <button className="primary" disabled={busy} onClick={generate}>
          <ScrollText />
          {busy
            ? "준비 중…"
            : mode === "openai"
              ? "AI 요약 만들기"
              : "원문 기반 요약 만들기"}
        </button>
        <button
          className="secondary"
          onClick={() => edit({ type: "summary", paper })}
        >
          <PenLine />
          직접 요약 작성
        </button>
      </div>
      <small>
        {mode === "openai"
          ? "발췌한 본문을 외부 AI로 전송합니다."
          : "원문 일부를 그대로 발췌합니다. 결론은 원문에서 확인하세요."}{" "}
        {!isDemo && "요약은 팀원 모두에게 보입니다."}
      </small>
      <Alert message={problem} />
      {error ? (
        <Alert message={error} retry={retry} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <Empty title="저장한 요약이 없습니다" />
      ) : (
        data.map((s) => (
          <article className="summary-card" key={s.id}>
            <div className="flex">
              <strong>
                {{
                  manual: "직접 작성",
                  extractive: "원문 발췌",
                  openai: "AI 생성",
                }[s.mode] ?? "기존 요약"}
              </strong>
              <small>{date(s.createdAt)}</small>
            </div>
            {!!s.sourcePages?.length && (
              <div className="flex sources">
                <small>
                  {s.mode === "openai" ? "AI에 제공한 쪽" : "발췌한 쪽"}
                </small>
                {s.sourcePages.map((p) => (
                  <button
                    className="source-link"
                    key={p}
                    onClick={() => jump({ page: p })}
                  >
                    p.{p}
                  </button>
                ))}
              </div>
            )}
            <p className="pre">{s.summary}</p>
            <div className="card-actions">
              <small>{s.creatorName}</small>
              <button
                onClick={() => edit({ type: "summary", paper, summary: s })}
              >
                수정
              </button>
              <button
                className="danger-text"
                onClick={() =>
                  edit({
                    type: "remove",
                    title: "요약 삭제",
                    message: "저장한 요약을 삭제할까요?",
                    path: `/summaries/${s.id}`,
                  })
                }
              >
                삭제
              </button>
            </div>
          </article>
        ))
      )}
    </>
  );
}

function Notebook({ paper, selected, jump, create, tab, setTab, ...props }) {
  const { data, error, retry } = useData(
    `/papers/${paper.id}/cards`,
    props.revision,
  );
  const ref = useRef(null);
  const tabs = [
    ["cards", "인용 카드", Quote],
    ["summary", "요약", ScrollText],
    ["info", "논문 정보", FileText],
  ];
  function onKey(e) {
    const index = tabs.findIndex(([id]) => id === tab);
    const next = {
      ArrowRight: (index + 1) % 3,
      ArrowLeft: (index + 2) % 3,
      Home: 0,
      End: 2,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setTab(tabs[next][0]);
    ref.current.children[next].focus();
  }
  return (
    <section className="notebook" aria-label="연구 기록">
      <div
        role="tablist"
        className="tabs"
        aria-label="연구 노트"
        ref={ref}
        onKeyDown={onKey}
      >
        {tabs.map(([id, title, Icon]) => (
          <button
            key={id}
            id={id + "-tab"}
            role="tab"
            aria-selected={tab === id}
            aria-controls="note-panel"
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
          >
            <Icon />
            {title}
          </button>
        ))}
      </div>
      <div
        className="tab-body"
        role="tabpanel"
        id="note-panel"
        aria-labelledby={tab + "-tab"}
        tabIndex="0"
        key={tab}
      >
        {tab === "cards" ? (
          <>
            <button className="primary add-card" onClick={() => create()}>
              <Plus />
              인용 카드 작성
            </button>
            <small>원문에서 문장을 선택하거나 인용문을 직접 입력하세요.</small>
            {error ? (
              <Alert message={error} retry={retry} />
            ) : !data ? (
              <Loading />
            ) : !data.length ? (
              <Empty title="첫 문장을 기록해 보세요" />
            ) : (
              data.map((c) => (
                <QuoteCard
                  key={c.id}
                  card={c}
                  active={selected?.id === c.id}
                  jump={jump}
                  {...props}
                />
              ))
            )}
          </>
        ) : tab === "summary" ? (
          <Summaries {...props} paper={paper} jump={jump} />
        ) : (
          <div className="paper-info">
            <h2>{paper.title}</h2>
            <p>
              {splitDate(paper)} · {paper.pageCount}쪽
            </p>
            <Tags values={paper.tags} />
            <h3>초록</h3>
            <p className="pre">{paper.abstract || "등록한 초록이 없습니다."}</p>
            {!isDemo && (
              <button
                className="secondary"
                onClick={() => props.edit({ type: "paper", paper })}
              >
                논문 정보 수정
              </button>
            )}
          </div>
        )}
      </div>
      {!isDemo && (
        <div className="exports">
          <a
            href={exportUrl(`/papers/${paper.id}/export?format=markdown`)}
            download
          >
            <Download />
            Markdown 내보내기
          </a>
          <a
            href={exportUrl(`/papers/${paper.id}/export?format=bibtex`)}
            download
          >
            BibTeX
          </a>
          <small>비공개 카드와 내 메모는 제외됩니다.</small>
        </div>
      )}
    </section>
  );
}

function Reader({ paper, initial, back, fromCards, edit, ...props }) {
  const [page, setPage] = useState(initial?.page ?? paper.lastPage ?? 1);
  const [source, setSource] = useState(initial);
  const [tab, setTab] = useState("cards");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const writes = useRef(Promise.resolve());
  // Serialize position changes. A slow response for an earlier page must
  // never move the bookmark backwards after rapid navigation.
  useEffect(() => {
    let alive = true;
    setError("");
    writes.current = writes.current
      .then(() =>
        api(`/papers/${paper.id}/position`, {
          method: "PUT",
          body: { page },
          keepalive: true,
        }),
      )
      .catch(() => {
        if (alive) setError("읽던 쪽을 저장하지 못했습니다.");
      });
    return () => {
      alive = false;
    };
  }, [page, paper.id, retry]);
  const changePage = useCallback((p) => {
    setSource(null);
    setPage(p);
  }, []);
  function jump(card) {
    setSource({ ...card });
    setPage(card.page);
  }
  function create(sample) {
    setTab("cards");
    edit({ type: "card", paper, sample: sample ?? { page } });
  }
  return (
    <div className="reading-page">
      <header className="reader-header">
        <button
          className="back"
          onClick={back}
          aria-label={fromCards ? "인용 카드로" : "아카이브로"}
        >
          <ArrowLeft />
          {fromCards ? "인용 카드" : "논문 서가"}
        </button>
        <h1>{paper.title}</h1>
      </header>
      <Alert message={error} retry={() => setRetry((n) => n + 1)} />
      <div className="reading-layout">
        <section className="pdf-section" aria-label="PDF 원문">
          <div className="pdf-toolbar">
            <FileText />
            <span title={paper.fileName}>{paper.fileName}</span>
            <a href={paper.fileUrl} target="_blank" rel="noreferrer">
              <ArrowUpRight />새 창
            </a>
            <a href={paper.fileUrl} download={paper.fileName}>
              <Download />
              내려받기
            </a>
          </div>
          <Suspense fallback={<Loading />}>
            <PdfReader
              fileUrl={paper.fileUrl}
              title={paper.title}
              page={page}
              onPageChange={changePage}
              focus={source}
              clearFocus={() => setSource(null)}
              onCite={create}
            />
          </Suspense>
        </section>
        <Notebook
          paper={paper}
          tab={tab}
          setTab={setTab}
          selected={source}
          jump={jump}
          create={create}
          edit={edit}
          {...props}
        />
      </div>
    </div>
  );
}

export default function Reading({ reader, revision, ...props }) {
  const { data, error, retry } = useData("/papers/" + reader.id, revision);
  if (error)
    return (
      <>
        <button className="back" onClick={props.back}>
          <ArrowLeft />
          돌아가기
        </button>
        <Alert message={error} retry={retry} />
      </>
    );
  return data ? (
    <Reader
      paper={data}
      initial={reader.source}
      revision={revision}
      {...props}
    />
  ) : (
    <Loading />
  );
}
