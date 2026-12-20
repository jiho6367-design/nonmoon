import React, { useState } from "react";
import {
  Plus,
  UserPlus,
  Trash2,
  LogOut,
  BookOpenText,
  ChevronDown,
  UsersRound,
} from "lucide-react";
import { api, exportUrl } from "#data";
import { Brand, Desk } from "./Artwork.jsx";
import {
  useData,
  Loading,
  Empty,
  Alert,
  Field,
  IconButton,
} from "./Common.jsx";

export function Auth({ login }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function auth(mode, body) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const { user } = await api("/auth/" + mode, { method: "POST", body });
      login(user);
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <main id="main" className="auth-page">
      <div className="auth-box">
        <div className="auth-art">
          <Brand />
          <div>
            <h1>
              다시 찾고 싶은 문장에
              <br />
              책갈피를.
            </h1>
            <p>
              논문을 읽고, 인용문과 생각을 모으세요.
              <br />
              필요한 순간 원문으로 돌아갈 수 있어요.
            </p>
          </div>
          <Desk />
        </div>
        <section className="auth-form">
          <h2>{register ? "연구 공간 시작하기" : "연구를 이어가세요"}</h2>
          <p>
            {register
              ? "로컬 서버에서 사용할 계정을 만드세요."
              : "이 서버에 등록한 계정으로 로그인하세요."}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              auth(
                register ? "register" : "login",
                Object.fromEntries(new FormData(e.currentTarget)),
              );
            }}
          >
            {register && (
              <Field
                label="이름"
                name="name"
                autoComplete="name"
                required
                maxLength={80}
              />
            )}
            <Field
              label="이메일"
              name="email"
              autoComplete="email"
              type="email"
              required
              maxLength={254}
              placeholder="name@example.com"
            />
            <Field
              label="비밀번호"
              name="password"
              autoComplete={register ? "new-password" : "current-password"}
              type="password"
              minLength={8}
              maxLength={128}
              required
              placeholder="8자 이상"
            />
            <Alert message={error} />
            <button type="submit" className="primary" disabled={busy}>
              {busy ? "연결 중…" : register ? "회원가입 →" : "로그인"}
            </button>
          </form>
          <button
            className="text-action"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "이미 가입하셨나요? 로그인" : "처음 오셨나요? 회원가입"}
          </button>
          <div className="auth-example">
            <button
              className="secondary"
              disabled={busy}
              onClick={() => auth("demo", {})}
            >
              <BookOpenText />
              샘플 연구 공간 둘러보기
            </button>
            <small>
              로컬 서버에 예제 계정이 생깁니다. 로그아웃 후 이 계정에는 다시
              접속할 수 없어요.
            </small>
          </div>
        </section>
      </div>
    </main>
  );
}
export function AccountMenu({ user, team, teams, select, edit, logout }) {
  return (
    <div className="account-menu">
      {team && (
        <>
          <label className="teams">
            <span className="sr-only">연구팀 선택</span>
            <UsersRound />
            <select value={team.id} onChange={(e) => select(e.target.value)}>
              {teams.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <IconButton
            label="연구팀 만들기"
            onClick={() => edit({ type: "team" })}
          >
            <Plus />
          </IconButton>
        </>
      )}
      <span className="avatar" title={user.name} aria-label={user.name}>
        {user.name.slice(0, 1)}
      </span>
      <IconButton label="로그아웃" onClick={logout}>
        <LogOut />
      </IconButton>
    </div>
  );
}
export function Team({ team, edit, revision }) {
  const { data, error, retry } = useData(`/teams/${team.id}/members`, revision);
  const owner = team.role === "owner";
  return (
    <div className="manage">
      <div className="section-title">
        <h1>{team.name}</h1>
        {owner && (
          <button
            className="primary"
            onClick={() => edit({ type: "member", team })}
          >
            <UserPlus />
            팀원 추가
          </button>
        )}
      </div>
      {team.description && <p>{team.description}</p>}
      <section className="panel">
        <h2>
          팀원 <span>{team.memberCount}</span>
        </h2>
        {error ? (
          <Alert message={error} retry={retry} />
        ) : !data ? (
          <Loading />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>이름</th>
                  <th>이메일</th>
                  <th>권한</th>
                  {owner && <th>관리</th>}
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>{m.email}</td>
                    <td>{m.role === "owner" ? "팀 관리자" : "팀원"}</td>
                    {owner && (
                      <td>
                        {m.role !== "owner" && (
                          <button
                            className="danger-text"
                            onClick={() =>
                              edit({
                                type: "remove",
                                title: "팀원 제거",
                                message: `${m.name} 님을 팀에서 제거할까요? 팀 자료에 접근할 수 없게 됩니다. 개인 메모는 본인에게 남습니다.`,
                                path: `/teams/${team.id}/members/${m.id}`,
                              })
                            }
                          >
                            제거
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="panel">
        <h2>팀 자료 내보내기</h2>
        <p>
          공유된 자료만 담습니다. 비공개 카드와 개인 메모는 포함하지 않습니다.
          내려받은 파일은 공유를 취소해도 회수되지 않습니다.
        </p>
        <div className="flex">
          {["JSON", "CSV", "BibTeX"].map((f) => (
            <a
              className="secondary"
              key={f}
              href={exportUrl(
                `/teams/${team.id}/export?format=${f.toLowerCase()}`,
              )}
              download
            >
              {f}
            </a>
          ))}
        </div>
      </section>
      {owner && (
        <button
          className="danger-text"
          onClick={() =>
            edit({
              type: "remove",
              title: "연구팀 삭제",
              message: `‘${team.name}’의 PDF, 논문 정보, 인용 카드와 요약이 모두 삭제됩니다. 삭제한 자료는 복원할 수 없습니다.`,
              path: `/teams/${team.id}`,
              exitTeam: true,
            })
          }
        >
          <Trash2 />
          연구팀 삭제
        </button>
      )}
    </div>
  );
}
export function Notes({ revision, edit }) {
  const { data, error, retry } = useData("/me/notes", revision);
  return (
    <div className="manage">
      <div className="section-title">
        <h1>보관 메모</h1>
      </div>
      <p>
        공유가 끝났거나 원문에 접근할 수 없는 카드에서 내가 남긴 메모만
        모았습니다. 모든 연구팀의 기록 중 나에게만 보이는 내용입니다.
      </p>
      {error ? (
        <Alert message={error} retry={retry} />
      ) : !data ? (
        <Loading />
      ) : !data.length ? (
        <Empty title="따로 보관된 메모가 없습니다" />
      ) : (
        data.map((item) => (
          <article className="panel" key={item.id}>
            <p className="pre">{item.note}</p>
            <button
              className="danger-text"
              onClick={() =>
                edit({
                  type: "remove",
                  title: "보관 메모 삭제",
                  message: "이 개인 메모를 삭제할까요?",
                  path: `/me/notes/${item.id}`,
                })
              }
            >
              <Trash2 />
              삭제
            </button>
          </article>
        ))
      )}
    </div>
  );
}
