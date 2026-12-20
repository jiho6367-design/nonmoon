import React, { useEffect, useRef, useState } from "react";
import { X, LockKeyhole, UsersRound, FileUp } from "lucide-react";
import { api, isDemo, resetDemo } from "#data";
import { Alert, Field, IconButton, list } from "./Common.jsx";

function PaperFields({ paper }) {
  return (
    <>
      {!paper && (
        <>
          <Field label="PDF 파일">
            <input
              type="file"
              name="file"
              required
              accept="application/pdf,.pdf"
            />
          </Field>
          <small>
            <FileUp />
            팀원 모두가 원문을 볼 수 있습니다. 최대 20MB, 300쪽
          </small>
        </>
      )}
      <Field
        label="논문 제목"
        name="title"
        required
        maxLength={300}
        defaultValue={paper?.title}
      />
      <div className="pair">
        <Field
          label="저자"
          name="author"
          defaultValue={paper?.author}
          maxLength={200}
        />
        <Field
          label="발행 연도"
          name="year"
          inputMode="numeric"
          maxLength={4}
          pattern="[0-9]{4}"
          defaultValue={paper?.year}
        />
      </div>
      <Field
        label="태그 (쉼표로 구분)"
        name="tags"
        defaultValue={paper?.tags.join(", ")}
        placeholder="연구 방법, 협업"
      />
      <Field label="초록">
        <textarea
          name="abstract"
          rows="4"
          defaultValue={paper?.abstract}
          maxLength={10000}
        />
      </Field>
    </>
  );
}
function CardFields({ card, sample, paper }) {
  const [scope, setScope] = useState(card?.visibility ?? "private");
  const canEdit = !card || card.canManage;
  return (
    <>
      {canEdit ? (
        <>
          <fieldset className="visibility">
            <legend>공개 범위</legend>
            <div className="choice">
              {[
                ["private", "나만 보기", LockKeyhole],
                ["team", "팀에 공유", UsersRound],
              ].map(([key, title, Icon]) => (
                <label key={key}>
                  <input
                    type="radio"
                    name="visibility"
                    value={key}
                    checked={scope === key}
                    onChange={() => setScope(key)}
                  />
                  <Icon />
                  {title}
                </label>
              ))}
            </div>
          </fieldset>
          {isDemo && scope === "team" ? (
            <small>
              공유 예시는 이 탭에서만 보입니다. 다른 방문자에게 전송되지
              않습니다.
            </small>
          ) : card?.visibility === "team" && scope === "private" ? (
            <small>
              팀원에게 카드가 숨겨집니다. 팀원이 남긴 개인 메모와 이미 내려받은
              파일은 본인에게 남습니다.
            </small>
          ) : scope === "team" ? (
            <small>
              인용문, 출처, 주제, 키워드와 팀 메모가 팀원과 내보내기 파일에
              공개됩니다.
            </small>
          ) : null}
          <Field label="원문 인용문">
            <textarea
              required
              name="quote"
              rows="3"
              maxLength={10000}
              defaultValue={card?.quote ?? sample?.quote}
            />
          </Field>
          <div className="pair">
            <Field
              label="주제"
              name="topic"
              defaultValue={card?.topic}
              maxLength={200}
              placeholder="예시  연구 방법"
            />
            <Field
              label="원문 페이지"
              name="page"
              type="number"
              required
              min="1"
              max={paper?.pageCount ?? card?.pageCount}
              defaultValue={card?.page ?? sample?.page ?? 1}
            />
          </div>
          {(card?.anchor || sample?.anchor) && (
            <small>
              인용문이나 쪽수를 바꾸면 원문으로 돌아갈 때 쪽만 표시합니다.
            </small>
          )}
          <Field
            label="키워드 (쉼표로 구분)"
            name="keywords"
            defaultValue={card?.keywords.join(", ")}
            placeholder="협업, 기록"
          />
          <div hidden={scope !== "team"}>
            <Field label="팀 메모">
              <textarea
                name="teamNote"
                rows="2"
                maxLength={10000}
                defaultValue={card?.teamNote}
                placeholder="팀원에게 전할 내용을 입력하세요."
              />
            </Field>
          </div>
        </>
      ) : (
        <blockquote>{card.quote}</blockquote>
      )}
      <Field label="내 메모">
        <textarea
          name="note"
          rows="3"
          maxLength={10000}
          placeholder="나에게만 보이는 메모"
          defaultValue={card?.note}
        />
      </Field>
      <small>
        <LockKeyhole />내 메모는 공유하거나 내보낼 때에도 포함되지 않습니다.
      </small>
    </>
  );
}
async function save(editor, form) {
  const { type, paper, card, sample, summary, team } = editor;
  const fields = new FormData(form);
  const values = Object.fromEntries(fields);
  switch (type) {
    case "team":
      if (isDemo) break;
      return api("/teams", { method: "POST", body: values });
    case "member":
      return api(`/teams/${team.id}/members`, { method: "POST", body: values });
    case "paper":
      if (isDemo) break;
      return paper
        ? api(`/papers/${paper.id}`, {
            method: "PATCH",
            body: { ...values, tags: list(values.tags) },
          })
        : api(`/teams/${team.id}/papers`, { method: "POST", body: fields });
    case "card": {
      if (card && !card.canManage)
        return api(`/cards/${card.id}`, {
          method: "PATCH",
          body: { note: values.note },
        });
      const body = {
        ...values,
        quote: values.quote.trim(),
        page: Number(values.page),
        keywords: list(values.keywords),
      };
      if (!body.quote) throw Error("인용할 문장을 입력하세요.");
      if (
        body.keywords.length > 12 ||
        body.keywords.some((word) => word.length > 60)
      )
        throw Error("키워드는 각각 60자까지, 총 12개까지 입력할 수 있습니다.");
      if (!card) {
        body.anchor =
          sample?.quote === body.quote && sample?.page === body.page
            ? (sample.anchor ?? null)
            : null;
        return api(`/papers/${paper.id}/cards`, { method: "POST", body });
      }
      return api(`/cards/${card.id}`, { method: "PATCH", body });
    }
    case "summary":
      if (!values.summary.trim()) throw Error("요약 내용을 입력하세요.");
      return summary
        ? api(`/summaries/${summary.id}`, { method: "PATCH", body: values })
        : api(`/papers/${paper.id}/summaries`, {
            method: "POST",
            body: values,
          });
    case "remove":
      return api(editor.path, { method: "DELETE" });
    case "reset":
      return resetDemo();
    case "generate":
      return api(`/papers/${paper.id}/summaries`, { method: "POST", body: {} });
    default:
      throw Error("지원하지 않는 작업입니다.");
  }
}
export default function Editor({ editor, close, done }) {
  const { type, card, paper, summary } = editor;
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);
  const title =
    editor.title ??
    {
      card: card
        ? card.canManage
          ? "인용 카드 수정"
          : "내 메모 수정"
        : "인용 카드 작성",
      ...(isDemo
        ? {}
        : {
            paper: paper ? "논문 정보 수정" : "새 논문 추가",
            team: "연구팀 만들기",
            member: "팀원 추가",
          }),
      summary: summary ? "요약 수정" : "직접 요약 작성",
      reset: "체험판 초기화",
      generate: "AI 요약 만들기",
    }[type];
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await save(editor, e.currentTarget);
      done(editor, result);
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <div className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <IconButton label="창 닫기" disabled={busy} onClick={close}>
            <X />
          </IconButton>
        </div>
        <div className="dialog-body">
          {!isDemo && type === "paper" && <PaperFields paper={paper} />}
          {!isDemo && type === "team" && (
            <>
              <Field label="연구팀 이름" name="name" required maxLength={100} />
              <Field label="소개">
                <textarea name="description" maxLength={1000} />
              </Field>
              <small>
                혼자 사용해도 됩니다. 나중에 가입한 동료를 추가할 수 있어요.
              </small>
            </>
          )}
          {!isDemo && type === "member" && (
            <>
              <Field
                label="이메일"
                name="email"
                type="email"
                required
                maxLength={254}
              />
              <small>현재 서버에 가입한 계정만 등록할 수 있습니다.</small>
            </>
          )}
          {type === "card" && <CardFields {...editor} />}
          {type === "summary" && (
            <>
              <Field label="요약 내용">
                <textarea
                  rows={9}
                  maxLength={20000}
                  name="summary"
                  defaultValue={summary?.summary}
                  required
                />
              </Field>
              <small>
                {isDemo
                  ? "이 탭에만 저장됩니다."
                  : "요약은 팀원과 함께 봅니다."}{" "}
                {summary &&
                  "수정한 요약은 직접 작성으로 바뀌고 기존 출처 표시는 사라집니다."}
              </small>
            </>
          )}
          {type === "remove" && <p>{editor.message}</p>}
          {type === "reset" && (
            <p>
              이 탭에서 작성한 카드와 메모, 요약, 읽던 위치를 지우고 처음 예제로
              돌아갑니다.
            </p>
          )}
          {!isDemo && type === "generate" && (
            <p>
              이 논문의 발췌 본문이 OpenAI로 전송되며 설정된 계정에 비용이
              발생할 수 있습니다. 팀원과 공유할 수 있는 자료인지 확인해 주세요.
            </p>
          )}
        </div>
        <Alert message={error} />
        <div className="dialog-actions">
          <button
            type="button"
            className="secondary"
            onClick={close}
            disabled={busy}
          >
            취소
          </button>
          <button
            type="submit"
            className={type === "remove" ? "danger" : "primary"}
            disabled={busy}
          >
            {busy
              ? "처리 중…"
              : ({
                  remove: "삭제하기",
                  reset: "초기화하기",
                  generate: "전송하고 생성",
                }[type] ?? "저장하기")}
          </button>
        </div>
      </form>
    </dialog>
  );
}
