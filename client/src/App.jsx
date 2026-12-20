import React, { useState, useEffect } from "react";
import {
  LibraryBig,
  Quote,
  UsersRound,
  NotebookText,
  RotateCcw,
  ArrowUpRight,
  Plus,
  CircleCheck,
  X,
} from "lucide-react";
import { api, isDemo } from "#data";
import { Loading, Empty, Alert, IconButton, useData } from "./Common.jsx";
import { Brand } from "./Artwork.jsx";
import { Auth, AccountMenu, Team, Notes } from "./Account.jsx";
import Editor from "./Editor.jsx";
import Library from "./Library.jsx";
import Reading from "./Reading.jsx";

function Workspace({ user, mode, logout }) {
  const [revision, revise] = useState(0);
  const [selected, select] = useState(null);
  const [screen, setScreen] = useState("papers");
  const [reader, read] = useState(null);
  const [editor, edit] = useState(null);
  const [error, setError] = useState("");
  const [notice, notify] = useState("");
  const { data: teams, error: teamError, retry } = useData("/teams", revision);
  const team = teams?.find((t) => t.id === selected) ?? teams?.[0];
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  function refresh(message = "") {
    revise((n) => n + 1);
    setError("");
    notify(message);
  }
  function navigate(where) {
    read(null);
    setScreen(where);
    setError("");
    notify("");
    window.scrollTo(0, 0);
  }
  function open(id, source) {
    read({ id, source });
    setError("");
    notify("");
    window.scrollTo(0, 0);
  }
  function switchTeam(id) {
    select(id);
    navigate("papers");
  }
  function done(action, result) {
    edit(null);
    if (action.type === "team") switchTeam(result.id);
    if (action.exitTeam || action.type === "reset") switchTeam(null);
    refresh(
      { remove: "삭제했습니다.", reset: "예제를 처음 상태로 되돌렸습니다." }[
        action.type
      ] ?? "저장했습니다.",
    );
  }
  async function toggle(kind, item) {
    try {
      await api(`/${kind}/${item.id}`, {
        method: "PATCH",
        body: { isBookmarked: !item.isBookmarked },
      });
      refresh(
        item.isBookmarked ? "북마크를 해제했습니다." : "북마크에 추가했습니다.",
      );
    } catch (e) {
      setError(e.message);
    }
  }
  const menu = [
    ["papers", "논문 서가", LibraryBig],
    ["cards", "인용 카드", Quote],
    ...(isDemo
      ? []
      : [
          ["notes", "보관 메모", NotebookText],
          ["team", "팀 관리", UsersRound],
        ]),
  ];
  const tools = { edit, toggle, revision, refresh };
  return (
    <>
      <a href="#main" className="skip">
        본문 바로가기
      </a>
      <header className="top">
        <div className="top-inner">
          <button onClick={() => navigate("papers")} aria-label="nonmoon 홈">
            <Brand />
          </button>
          <nav aria-label="주 메뉴">
            {menu.map(([id, name, Icon]) => (
              <button
                key={id}
                aria-current={screen === id ? "page" : undefined}
                onClick={() => navigate(id)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          {isDemo ? (
            <div className="demo-menu">
              <span className="badge">체험판</span>
              <button
                aria-label="체험판 초기화"
                title="체험판 초기화"
                onClick={() => edit({ type: "reset" })}
              >
                <RotateCcw />
                <span>초기화</span>
              </button>
              <a
                href="https://github.com/jiho6367-design/nonmoon"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
                <ArrowUpRight />
              </a>
            </div>
          ) : (
            <AccountMenu
              user={user}
              team={team}
              teams={teams}
              select={switchTeam}
              edit={edit}
              logout={async () => {
                try {
                  await logout();
                } catch (e) {
                  setError(e.message);
                }
              }}
            />
          )}
        </div>
      </header>
      <main id="main" className={reader ? "main reader-main" : "main"}>
        <Alert message={error} />
        {teamError ? (
          <Alert message={teamError} retry={retry} />
        ) : !teams ? (
          <Loading />
        ) : screen === "notes" && !isDemo ? (
          <Notes {...tools} />
        ) : !team ? (
          isDemo ? (
            <Empty title="예제를 불러올 수 없습니다">
              <button
                className="primary"
                onClick={() => edit({ type: "reset" })}
              >
                체험판 초기화
              </button>
            </Empty>
          ) : (
            <Empty title="첫 연구 공간을 만들어 보세요">
              <p>
                논문과 기록을 모을 연구팀에 이름을 붙여 주세요.
                <br />
                혼자 사용하거나 나중에 동료와 함께 읽을 수 있습니다.
              </p>
              <button
                className="primary"
                onClick={() => edit({ type: "team" })}
              >
                <Plus />
                연구팀 만들기
              </button>
            </Empty>
          )
        ) : reader ? (
          <Reading
            key={reader.id}
            reader={reader}
            mode={mode}
            fromCards={screen === "cards"}
            back={() => navigate(screen)}
            {...tools}
          />
        ) : screen === "team" && !isDemo ? (
          <Team team={team} {...tools} />
        ) : (
          <Library
            key={team.id + screen}
            team={team}
            cards={screen === "cards"}
            open={open}
            {...tools}
          />
        )}
      </main>
      {notice && (
        <div className="toast" role="status">
          <CircleCheck />
          {notice}
          <IconButton label="알림 닫기" onClick={() => notify("")}>
            <X />
          </IconButton>
        </div>
      )}
      {editor && (
        <Editor editor={editor} done={done} close={() => edit(null)} />
      )}
    </>
  );
}
export default function App() {
  const [user, login] = useState(undefined);
  const session = useData("/auth/me");
  const health = useData("/health");
  if (session.error || health.error)
    return (
      <main className="boot">
        <Alert
          message={session.error || health.error}
          retry={() => {
            session.retry();
            health.retry();
          }}
        />
      </main>
    );
  if (!session.data || !health.data)
    return (
      <main className="boot">
        <Loading />
      </main>
    );
  const active = user === undefined ? session.data.user : user;
  if (!isDemo && !active) return <Auth login={login} />;
  return (
    <Workspace
      key={active.id}
      user={active}
      mode={health.data.summaryMode}
      logout={async () => {
        await api("/auth/logout", { method: "POST" });
        login(null);
      }}
    />
  );
}
