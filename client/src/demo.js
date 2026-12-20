// Vite only imports this adapter in the public build. No request is made by it.
import { examples } from "./examples.js";
import { filterLibrary } from "../../shared/library.js";

export const isDemo = true;
export const exportUrl = () => undefined;
const key = "nonmoon:demo:v3";
const team = {
  id: "lab",
  name: "함께 읽는 연구실",
  memberCount: 1,
  role: "member",
};
const user = { id: "visitor", name: "체험 연구자" };
const now = () => new Date().toISOString();
const recent = (n) => new Date(Date.now() - (n + 1) * 86400000).toISOString();
function initial() {
  const cards = [
    [0, 4, "기록의 공개 범위", "연구 모임 전에 개인 메모를 정리해 두기."],
    [1, 2, "경험의 지도", "두 기호가 구분되는지 지도를 다시 그려 보자."],
    [0, 2, "질문의 변화", "처음과 마지막 질문을 나란히 적기."],
    [2, 2, "관찰과 해석", "판단을 보류한 부분을 따로 표시해 두자."],
    [3, 1, "결측치", "관찰한 시간도 표에 함께 적기."],
    [4, 2, "읽기 이력", ""],
    [5, 1, "기록 순서", "크기와 시간 순서를 나누어 적어 보기."],
  ].map(([i, page, topic, note], j) => ({
    id: "clip-" + j,
    paperId: examples[i].id,
    page,
    topic,
    quote: examples[i].pages[page - 1][1],
    note,
    keywords: [...examples[i].tags],
    visibility: j % 2 ? "team" : "private",
    teamNote: j === 1 ? "다음 모임에서 범례를 정해 봐요." : "",
    creatorName: user.name,
    canManage: true,
    isBookmarked: j === 0 || j === 2,
    anchor: null,
    createdAt: recent(j),
  }));
  return {
    papers: Object.fromEntries(
      examples.map(({ id }, i) => [
        id,
        {
          isBookmarked: i === 0 || i === 2,
          createdAt: recent(i),
          lastPage: [7, 2, null, 1, null, null][i],
          lastReadAt: [0, 1, 3].includes(i) ? recent(i) : null,
        },
      ]),
    ),
    cards,
    summaries: [],
  };
}

let memory;
function read() {
  if (memory) return memory;
  try {
    const item = JSON.parse(sessionStorage.getItem(key));
    if (
      item?.papers &&
      Array.isArray(item.cards) &&
      Array.isArray(item.summaries) &&
      examples.every((x) => item.papers[x.id])
    )
      return (memory = item);
  } catch {
    /* A fresh sample is still readable if storage is disabled. */
  }
  return (memory = initial());
}
export function resetDemo() {
  try {
    sessionStorage.removeItem(key);
  } finally {
    memory = initial();
  }
}
function persist(data) {
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    throw new Error(
      "탭에 저장할 수 없습니다. 브라우저의 사이트 저장 공간 설정을 확인해 주세요.",
    );
  }
  memory = data;
}
function matches(list, query, cards = false) {
  const params = new URLSearchParams(query);
  return filterLibrary(
    list,
    {
      q: params.get("q")?.trim().toLocaleLowerCase(),
      author: params.get("author")?.trim().toLocaleLowerCase(),
      year: params.get("year"),
      bookmarked: params.get("bookmarked") === "true",
      sort: params.get("sort"),
    },
    cards,
  );
}
export async function api(path, { method = "GET", body = {} } = {}) {
  const [route, query] = path.split("?");
  const [, kind, id, section] = route.split("/");
  const data = method === "GET" ? read() : structuredClone(read());
  const document = (pid) => examples.find((p) => p.id === pid);
  const paper = ({ pages, ...sample }, art) => ({
    ...data.papers[sample.id],
    ...sample,
    art,
    pageCount: pages.length,
    fileName: sample.id + ".pdf",
    fileUrl: import.meta.env.BASE_URL + "samples/" + sample.id + ".pdf",
    cardCount: data.cards.filter((c) => c.paperId === sample.id).length,
  });
  const card = (c) => {
    const doc = document(c.paperId);
    return {
      ...c,
      paperTitle: doc.title,
      paperAuthor: doc.author,
      paperYear: doc.year,
      pageCount: doc.pages.length,
    };
  };
  if (method === "GET") {
    if (route === "/auth/me") return { user };
    if (route === "/health") return { ok: true, summaryMode: "extractive" };
    if (route === "/teams") return [team];
    if (route === "/teams/lab/papers")
      return matches(examples.map(paper), query);
    if (route === "/teams/lab/cards")
      return matches(data.cards.map(card), query, true);
    if (kind === "papers" && document(id)) {
      if (section === "cards")
        return data.cards.filter((c) => c.paperId === id).map(card);
      if (section === "summaries")
        return data.summaries.filter((s) => s.paperId === id);
      return paper(document(id), examples.indexOf(document(id)));
    }
  }
  if (kind === "papers" && document(id)) {
    if (method === "PUT" && section === "position") {
      const pos = { lastPage: body.page, lastReadAt: now() };
      Object.assign(data.papers[id], pos);
      persist(data);
      return pos;
    }
    if (method === "PATCH" && !section && "isBookmarked" in body) {
      data.papers[id].isBookmarked = body.isBookmarked;
      persist(data);
      return data.papers[id];
    }
    if (method === "POST" && section === "cards") {
      const item = {
        ...body,
        id: crypto.randomUUID(),
        paperId: id,
        creatorName: user.name,
        createdAt: now(),
        canManage: true,
        isBookmarked: false,
      };
      data.cards.unshift(item);
      persist(data);
      return card(item);
    }
    if (method === "POST" && section === "summaries") {
      const pages = document(id).pages;
      const sourcePages = body.summary
        ? []
        : [...new Set([1, Math.ceil(pages.length / 2), pages.length])];
      const item = {
        id: crypto.randomUUID(),
        paperId: id,
        creatorName: user.name,
        createdAt: now(),
        summary:
          body.summary ||
          sourcePages.map((p) => `[p.${p}] ${pages[p - 1][1]}`).join("\n\n"),
        mode: body.summary ? "manual" : "extractive",
        sourcePages,
      };
      data.summaries.unshift(item);
      persist(data);
      return item;
    }
  }
  if (kind === "cards" || kind === "summaries") {
    const item = data[kind].find((x) => x.id === id);
    if (item && method === "PATCH") {
      if (kind === "summaries")
        Object.assign(item, {
          summary: body.summary,
          mode: "manual",
          sourcePages: [],
        });
      else {
        if (
          (body.quote !== undefined && body.quote !== item.quote) ||
          (body.page !== undefined && body.page !== item.page)
        )
          item.anchor = null;
        Object.assign(item, body);
      }
      persist(data);
      return kind === "cards" ? card(item) : item;
    }
    if (item && method === "DELETE") {
      data[kind] = data[kind].filter((x) => x.id !== id);
      persist(data);
      return null;
    }
  }
  throw new Error("이 예제를 찾을 수 없습니다. 체험판을 초기화해 주세요.");
}
