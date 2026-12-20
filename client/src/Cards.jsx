import React, { useState } from "react";
import {
  ArrowUpRight,
  LockKeyhole,
  UsersRound,
  Quote,
  Check,
  SquarePen,
  Trash2,
} from "lucide-react";
import { api } from "#data";
import {
  Scope,
  BookmarkButton,
  IconButton,
  Tags,
  Alert,
  date,
  list,
} from "./Common.jsx";

function Source({ card, jump }) {
  return (
    <button
      className="source-link"
      onClick={() => jump(card)}
      title="원문으로 이동"
    >
      p.{card.page}
      <ArrowUpRight />
    </button>
  );
}
export function QuoteCard({
  card,
  edit,
  toggle,
  jump,
  showTitle = false,
  active = false,
}) {
  const shared = card.visibility === "team";
  const open = () => edit({ type: "card", card });
  return (
    <article className={`quote-card${active ? " active" : ""}`}>
      <div className="card-top">
        <Scope value={card.visibility} />
        <Source card={card} jump={jump} />
        <BookmarkButton
          kind="카드"
          item={card}
          toggle={() => toggle("cards", card)}
        />
      </div>
      {showTitle && (
        <button className="quote-title" onClick={() => jump(card)}>
          {card.paperTitle}
        </button>
      )}
      {card.topic && <h3>{card.topic}</h3>}
      <blockquote>
        <Quote />
        <span>{card.quote}</span>
      </blockquote>
      <Tags values={card.keywords} />
      {shared && card.teamNote && (
        <div className="note-line">
          <small>
            <UsersRound />팀 메모
          </small>
          <p>{card.teamNote}</p>
        </div>
      )}
      {card.note && (
        <div className="note-line">
          <small>
            <LockKeyhole />내 메모
          </small>
          <p>{card.note}</p>
        </div>
      )}
      <div className="card-actions">
        <small>
          {shared && card.creatorName + " · "}
          {date(card.createdAt)}
        </small>
        <button onClick={open}>
          {card.canManage ? "수정" : "내 메모 수정"}
        </button>
        {card.canManage && (
          <button
            className="danger-text"
            onClick={() =>
              edit({
                type: "remove",
                title: "인용 카드 삭제",
                message:
                  "이 카드와 내 메모를 삭제할까요? 다른 사람이 남긴 개인 메모는 각자에게 남습니다.",
                path: `/cards/${card.id}`,
              })
            }
          >
            삭제
          </button>
        )}
      </div>
    </article>
  );
}

function CardRow({ card, jump, edit, toggle, refresh }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const owner = card.canManage,
    shared = card.visibility === "team",
    form = "update-" + card.id;
  function finish() {
    setError("");
    setEditing(false);
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (owner) {
      body.page = Number(body.page);
      body.quote = body.quote.trim();
      if (!body.quote) return setError("인용할 문장을 입력하세요.");
      body.keywords = list(body.keywords);
      if (body.keywords.length > 12 || body.keywords.some((k) => k.length > 60))
        return setError("키워드는 60자 이내로 최대 12개까지 입력하세요.");
    }
    setBusy(true);
    setError("");
    try {
      await api("/cards/" + card.id, { method: "PATCH", body });
      finish();
      refresh("카드를 수정했습니다.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <tr
      onKeyDown={(e) => {
        if (e.key === "Escape" && !busy) finish();
      }}
    >
      <td>
        <div className="flex">
          <Scope value={card.visibility} />
          <Source card={card} jump={jump} />
        </div>
        <button className="table-title" onClick={() => jump(card)}>
          {card.paperTitle}
        </button>
        {editing && owner ? (
          <div className="form-stack">
            <textarea
              aria-label="원문 인용문"
              form={form}
              name="quote"
              defaultValue={card.quote}
              rows="3"
              required
              maxLength={10000}
            />
            <label className="page-edit">
              원문 페이지
              <input
                type="number"
                form={form}
                name="page"
                min="1"
                max={card.pageCount}
                defaultValue={card.page}
                required
              />
            </label>
            {card.anchor && (
              <small>인용문이나 쪽수를 바꾸면 강조 표시가 사라집니다.</small>
            )}
          </div>
        ) : (
          <div className="pre">{card.quote}</div>
        )}
      </td>
      <td>
        {editing && owner ? (
          <div className="form-stack">
            <input
              aria-label="주제"
              form={form}
              name="topic"
              defaultValue={card.topic}
              maxLength={200}
              placeholder="주제"
            />
            <input
              aria-label="키워드"
              form={form}
              name="keywords"
              defaultValue={card.keywords.join(", ")}
              placeholder="키워드, 쉼표로 구분"
            />
          </div>
        ) : (
          <>
            <strong>{card.topic || "—"}</strong>
            <Tags values={card.keywords} />
          </>
        )}
      </td>
      <td>
        {shared ? (
          editing && owner ? (
            <textarea
              form={form}
              rows="4"
              name="teamNote"
              defaultValue={card.teamNote}
              aria-label="팀 메모"
              maxLength={10000}
            />
          ) : (
            <div className="pre">{card.teamNote || "—"}</div>
          )
        ) : (
          <small>비공개 카드</small>
        )}
      </td>
      <td>
        {editing ? (
          <textarea
            form={form}
            name="note"
            rows="4"
            aria-label="내 메모"
            maxLength={10000}
            defaultValue={card.note}
            autoFocus
          />
        ) : (
          <div className="pre">{card.note || "—"}</div>
        )}
        <Alert message={error} />
      </td>
      <td>
        {editing ? (
          <form id={form} onSubmit={submit}>
            <button
              className="small-primary"
              aria-label="행 저장"
              type="submit"
              disabled={busy}
            >
              <Check />
              저장
            </button>
            <button
              className="text-action"
              type="button"
              onClick={finish}
              disabled={busy}
            >
              취소
            </button>
          </form>
        ) : (
          <div className="row-tools">
            <IconButton label="행 수정" onClick={() => setEditing(true)}>
              <SquarePen />
            </IconButton>
            <BookmarkButton
              kind="카드"
              item={card}
              toggle={() => toggle("cards", card)}
            />
            <button
              className="text-action"
              onClick={() => edit({ type: "card", card })}
            >
              상세 수정
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}
export function CardTable({ cards, ...props }) {
  return (
    <div
      className="table-wrap clips-table"
      tabIndex="0"
      role="region"
      aria-label="인용 카드 표"
    >
      <table>
        <thead>
          <tr>
            <th>인용문과 출처</th>
            <th>주제와 키워드</th>
            <th>팀 메모</th>
            <th>내 메모</th>
            <th>관리</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((c) => (
            <CardRow key={c.id} card={c} {...props} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
