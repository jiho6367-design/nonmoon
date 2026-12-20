import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpenText,
  Bookmark,
  LayoutGrid,
  Table2,
  List,
  Plus,
  Search,
  SlidersHorizontal,
  SquarePen,
  Trash2,
  Quote,
  RotateCcw,
  X,
  ChevronDown,
  FileText,
} from "lucide-react";
import { isDemo } from "#data";
import { Desk, Cover } from "./Artwork.jsx";
import {
  Alert,
  Loading,
  Empty,
  IconButton,
  BookmarkButton,
  Tags,
  useData,
  splitDate,
} from "./Common.jsx";
import { QuoteCard, CardTable } from "./Cards.jsx";

const initial = {
  q: "",
  author: "",
  year: "",
  bookmarked: false,
  sort: "recent",
  scope: "",
};
function Tools({ cards, filters, setFilters, compact, setCompact }) {
  const [show, setShow] = useState(false);
  function change(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
  }
  useEffect(() => {
    function find(e) {
      if (
        e.key !== "/" ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      )
        return;
      e.preventDefault();
      document.getElementById("search")?.focus();
    }
    window.addEventListener("keydown", find);
    return () => window.removeEventListener("keydown", find);
  }, []);
  return (
    <div
      className={`toolbar${show ? " expanded" : ""}`}
      role="search"
      aria-label={cards ? "카드 찾기" : "논문 찾기"}
    >
      <div className="searchbox">
        <Search />
        <input
          id="search"
          aria-label={cards ? "인용 카드 검색" : "논문 검색"}
          placeholder={
            cards ? "인용문, 메모, 키워드 검색" : "논문 제목, 저자, 태그 검색"
          }
          value={filters.q}
          maxLength={500}
          onChange={(e) => change("q", e.target.value)}
        />
        {filters.q ? (
          <IconButton label="검색어 지우기" onClick={() => change("q", "")}>
            <X />
          </IconButton>
        ) : (
          <kbd aria-hidden="true">/</kbd>
        )}
      </div>
      <button
        type="button"
        className="filter-btn secondary"
        onClick={() => setShow((v) => !v)}
        aria-expanded={show}
      >
        <SlidersHorizontal />
        필터
      </button>
      <div className="subfilters">
        <input
          aria-label="저자 필터"
          placeholder="저자"
          maxLength={200}
          value={filters.author}
          onChange={(e) => change("author", e.target.value)}
        />
        <input
          aria-label="연도 필터"
          placeholder="연도"
          inputMode="numeric"
          maxLength={4}
          value={filters.year}
          onChange={(e) => change("year", e.target.value)}
        />
        {cards && (
          <select
            aria-label="공개 범위 필터"
            value={filters.scope}
            onChange={(e) => change("scope", e.target.value)}
          >
            <option value="">모든 카드</option>
            <option value="private">나만 보기</option>
            <option value="team">팀 공유</option>
          </select>
        )}
      </div>
      <button
        type="button"
        className="bookmark-filter"
        onClick={() => change("bookmarked", !filters.bookmarked)}
        aria-pressed={filters.bookmarked}
      >
        <Bookmark fill={filters.bookmarked ? "currentColor" : "none"} />
        북마크
      </button>
      <div className="sort">
        <select
          aria-label="정렬"
          value={filters.sort}
          onChange={(e) => change("sort", e.target.value)}
        >
          <option value="recent">최신순</option>
          <option value="oldest">오래된순</option>
          <option value="title">제목순</option>
        </select>
        <ChevronDown />
      </div>
      <div className="switch-view">
        <IconButton
          label="카드형 보기"
          aria-pressed={!compact}
          onClick={() => setCompact(false)}
        >
          <LayoutGrid />
        </IconButton>
        <IconButton
          label={cards ? "표로 보기" : "목록형 보기"}
          aria-pressed={compact}
          onClick={() => setCompact(true)}
        >
          {cards ? <Table2 /> : <List />}
        </IconButton>
      </div>
    </div>
  );
}
function Continue({ paper, open }) {
  return (
    <section className="resume" aria-label="이어서 읽기">
      <div className="resume-text">
        <span>
          <BookOpenText />
          이어서 읽기
        </span>
        <h2>{paper.title}</h2>
        <p>{splitDate(paper)}</p>
        <div className="read-next">
          <button className="primary" onClick={() => open(paper.id)}>
            {paper.lastPage}쪽부터 읽기
            <ArrowRight />
          </button>
          <div className="progress">
            <progress
              aria-label="읽던 위치"
              value={paper.lastPage}
              max={paper.pageCount}
            />
            <span>
              {paper.lastPage} / {paper.pageCount}쪽
            </span>
          </div>
        </div>
      </div>
      <Desk />
    </section>
  );
}

function PaperTile({ paper, team, edit, toggle, open }) {
  return (
    <article className="paper-tile">
      <div className="paper-top">
        <Cover paper={paper} />
        <div className="paper-description">
          <h2>
            <button onClick={() => open(paper.id)} title={paper.title}>
              {paper.title}
            </button>
          </h2>
          <p>{splitDate(paper)}</p>
          <Tags values={paper.tags.slice(0, 3)} />
        </div>
        <BookmarkButton
          kind="논문"
          item={paper}
          toggle={() => toggle("papers", paper)}
        />
      </div>
      <div className="paper-bottom">
        <span>
          <FileText />
          {paper.pageCount}쪽
        </span>
        <span>
          <Quote />
          카드 {paper.cardCount}
        </span>
        {!isDemo ? (
          <div className="paper-manage">
            <IconButton
              label="정보 수정"
              onClick={() => edit({ type: "paper", team, paper })}
            >
              <SquarePen />
            </IconButton>
            <IconButton
              label="삭제"
              className="danger-text"
              onClick={() =>
                edit({
                  type: "remove",
                  path: `/papers/${paper.id}`,
                  title: "논문 삭제",
                  message: `‘${paper.title}’ 원문 PDF와 연결된 카드, 요약이 팀 전체에서 삭제됩니다. 계속할까요?`,
                })
              }
            >
              <Trash2 />
            </IconButton>
          </div>
        ) : (
          <small className={paper.lastPage ? "reading" : ""}>
            {!paper.lastPage
              ? "읽기 전"
              : paper.lastPage === paper.pageCount
                ? "마지막 쪽"
                : `${paper.lastPage}쪽 읽는 중`}
          </small>
        )}
      </div>
    </article>
  );
}

export default function Library({
  team,
  revision,
  cards,
  open,
  edit,
  toggle,
  refresh,
}) {
  const [compact, setCompact] = useState(false);
  const [filters, setFilters] = useState(initial);
  const [term, setTerm] = useState("");
  const { q, author, year, bookmarked, scope, sort } = filters;
  const filtering = !!(
    q ||
    author ||
    year ||
    bookmarked ||
    scope ||
    sort !== "recent"
  );
  useEffect(() => {
    if (!q) {
      setTerm("");
      return;
    }
    const timer = setTimeout(() => setTerm(q), 175);
    return () => clearTimeout(timer);
  }, [q]);
  const query = new URLSearchParams({
    q: term,
    author,
    year,
    bookmarked: String(bookmarked),
    sort,
  });
  const { data, error, retry } = useData(
    `/teams/${team.id}/${cards ? "cards" : "papers"}?${query}`,
    revision,
  );
  const items = scope ? data?.filter((c) => c.visibility === scope) : data;
  const last =
    !cards &&
    !filtering &&
    items
      ?.filter((p) => p.lastPage)
      .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))[0];
  const props = { jump: (c) => open(c.paperId, c), edit, toggle, refresh };
  return (
    <div className="library">
      <div className="section-title">
        <h1>
          {cards ? "인용 카드" : "논문 서가"}
          {items && (
            <span className="count" aria-label={`${items.length}개`}>
              {items.length}
            </span>
          )}
        </h1>
        {!isDemo && !cards && (
          <button
            className="primary"
            onClick={() => edit({ type: "paper", team })}
          >
            <Plus />
            논문 추가
          </button>
        )}
        {isDemo && (
          <small className="demo-info">
            가상의 예제입니다. 변경 내용은 이 탭에만 저장됩니다.
          </small>
        )}
      </div>
      {last && <Continue paper={last} open={open} />}
      {cards && (
        <p className="section-sub">
          쪽수를 누르면 원문이 열립니다. 표에서 인용문과 메모를 바로 수정할 수
          있어요.
        </p>
      )}
      <Tools {...{ cards, filters, setFilters, compact, setCompact }} />
      {filtering && (
        <div className="filter-status">
          <span>{items ? `검색 결과 ${items.length}개` : "검색 중"}</span>
          <button className="text-action" onClick={() => setFilters(initial)}>
            <RotateCcw />
            필터 초기화
          </button>
        </div>
      )}
      {error ? (
        <Alert message={error} retry={retry} />
      ) : !items ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty
          title={
            filtering
              ? "조건에 맞는 자료가 없습니다"
              : cards
                ? "아직 인용 카드가 없습니다"
                : "연구 서가를 채워보세요"
          }
        >
          <p>
            {filtering
              ? "검색어나 필터를 바꿔 보세요."
              : cards
                ? "논문 원문에서 문장을 선택해 첫 카드를 만들어 보세요."
                : isDemo
                  ? "체험판을 초기화해 예제를 다시 불러오세요."
                  : "논문 추가를 눌러 PDF를 올려 보세요."}
          </p>
        </Empty>
      ) : cards ? (
        compact ? (
          <CardTable cards={items} {...props} />
        ) : (
          <div className="card-grid">
            {items.map((c) => (
              <QuoteCard showTitle card={c} key={c.id} {...props} />
            ))}
          </div>
        )
      ) : (
        <div className={compact ? "paper-list" : "paper-grid"}>
          {items.map((p) => (
            <PaperTile key={p.id} paper={p} {...{ team, edit, toggle, open }} />
          ))}
        </div>
      )}
    </div>
  );
}
