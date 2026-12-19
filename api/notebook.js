import { randomUUID } from "node:crypto";

// Pre-v3 cards were always visible to the entire team. Never assign that
// collaborative text to a single person's private notebook.
function stored(data) {
  const { note, ...fields } = JSON.parse(data);
  return {
    anchor: null,
    ...fields,
    visibility: fields.visibility === undefined ? "team" : fields.visibility,
    teamNote: fields.teamNote ?? note ?? "",
  };
}

const shared = "COALESCE(json_extract(c.data,'$.visibility'),'team')='team'";
const readable = "(c.creator_id=? OR " + shared + ")";

export function createNotebook({
  db,
  get,
  all,
  run,
  transaction,
  clean,
  list,
  boolean,
  fail,
  now,
  userName,
  marked,
  mark,
  itemAccess,
  paperAccess,
  teamAccess,
  filterItems,
}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS private_notes(
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      card_id TEXT REFERENCES cards(id) ON DELETE SET NULL,
      body TEXT NOT NULL, updated_at TEXT NOT NULL,
      UNIQUE(user_id, card_id)
    );
    CREATE INDEX IF NOT EXISTS notes_card ON private_notes(card_id);
    CREATE TABLE IF NOT EXISTS reading_positions(
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      paper_id TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
      page INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(user_id,paper_id)
    );
  `);
  const missing = () => fail(404, "NOT_FOUND", "인용 카드를 찾을 수 없습니다.");
  const ownerOnly = () =>
    fail(403, "FORBIDDEN", "카드 작성자만 변경할 수 있습니다.");
  const visibility = (v) => {
    if (v !== "private" && v !== "team")
      fail(400, "VALIDATION_ERROR", "카드 공개 범위를 확인해 주세요.");
    return v;
  };
  function pageNumber(page, max) {
    if (!Number.isInteger(page) || page < 1 || page > max)
      fail(
        400,
        "VALIDATION_ERROR",
        `페이지는 1~${max} 사이의 정수여야 합니다.`,
      );
    return page;
  }
  function selection(value) {
    if (value === null) return null;
    if (
      !Array.isArray(value) ||
      value.length < 1 ||
      value.length > 128 ||
      !value.every(
        (box) =>
          Array.isArray(box) &&
          box.length === 4 &&
          box.every(Number.isFinite) &&
          box[0] >= 0 &&
          box[1] >= 0 &&
          box[2] > 0 &&
          box[3] > 0 &&
          box[0] + box[2] <= 1.00001 &&
          box[1] + box[3] <= 1.00001,
      )
    )
      fail(400, "VALIDATION_ERROR", "원문에서 다시 선택해 주세요.");
    return value;
  }
  function validate(body, original, pageCount) {
    const data = { ...original };
    for (const [key, max] of [
      ["quote", 10000],
      ["teamNote", 10000],
      ["topic", 200],
    ]) {
      if (key in body) data[key] = clean(body[key], key, max, key === "quote");
    }
    if (!data.quote) fail(400, "VALIDATION_ERROR", "인용문을 입력해 주세요.");
    if ("visibility" in body) data.visibility = visibility(body.visibility);
    if ("keywords" in body) data.keywords = list(body.keywords);
    if ("page" in body) data.page = pageNumber(body.page, pageCount);
    if (data.quote !== original.quote || data.page !== original.page)
      data.anchor = null;
    if ("anchor" in body) data.anchor = selection(body.anchor);
    return data;
  }
  function personal(req, cardId) {
    const { body, user } = req;
    if ("note" in body) {
      const note = clean(body.note, "개인 메모", 10000);
      if (note)
        run(
          `INSERT INTO private_notes VALUES (?,?,?,?,?)
        ON CONFLICT(user_id,card_id) DO UPDATE SET body=excluded.body, updated_at=excluded.updated_at`,
          randomUUID(),
          user.id,
          cardId,
          note,
          now(),
        );
      else
        run(
          "DELETE FROM private_notes WHERE user_id=? AND card_id=?",
          user.id,
          cardId,
        );
    }
    if ("isBookmarked" in body)
      mark(req, "card", cardId, boolean(body.isBookmarked));
  }
  function access(req) {
    const row = itemAccess(req, "cards", req.params.id);
    if (
      row.creator_id !== req.user.id &&
      stored(row.data).visibility !== "team"
    )
      missing();
    return row;
  }
  function view(req, row, exporting = false) {
    const data = stored(row.data);
    const owner = req.user.id === row.creator_id;
    if ((exporting || !owner) && data.visibility !== "team") missing();
    const paper = JSON.parse(
      row.paper_data ??
        get("SELECT data FROM papers WHERE id=?", row.paper_id).data,
    );
    const basic = {
      ...data,
      id: row.id,
      paperId: row.paper_id,
      creatorName: row.creator_name ?? userName(row.creator_id),
      paperTitle: paper.title,
      paperAuthor: paper.author,
      paperYear: paper.year,
    };
    if (exporting) return { ...basic, note: data.teamNote };
    const note =
      row.private_body !== undefined
        ? row.private_body
        : get(
            "SELECT body FROM private_notes WHERE user_id=? AND card_id=?",
            req.user.id,
            row.id,
          )?.body;
    return {
      ...basic,
      note: note ?? "",
      canManage: owner,
      pageCount: paper.pageCount,
      isBookmarked:
        row.saved === undefined ? marked(req, "card", row.id) : !!row.saved,
    };
  }
  // The same SQL predicate is used for totals and list queries. Filter before
  // searching, so an invisible match can't be inferred from the result count.
  function cards(req, scope, id, exporting = false) {
    const target = scope === "paper" ? "p.id" : "p.team_id";
    const sql = `SELECT c.*, p.data AS paper_data, u.name AS creator_name,
       ${exporting ? "NULL AS private_body, 0 AS saved" : "n.body AS private_body, b.resource_id AS saved"}
       FROM cards c JOIN papers p ON p.id=c.paper_id JOIN users u ON u.id=c.creator_id
       ${
         exporting
           ? ""
           : `LEFT JOIN private_notes n ON n.card_id=c.id AND n.user_id=?
       LEFT JOIN bookmarks b ON b.kind='card' AND b.resource_id=c.id AND b.user_id=?`
       }
       WHERE ${target}=? AND ${exporting ? shared : readable}
       ORDER BY json_extract(c.data,'$.createdAt') DESC,c.rowid DESC`;
    const uid = req.user.id;
    return all(sql, ...(exporting ? [id] : [uid, uid, id, uid])).map((row) =>
      view(req, row, exporting),
    );
  }
  function paperState(req, id, exporting = false) {
    if (exporting)
      return {
        cardCount: get(
          `SELECT count(*) n FROM cards c WHERE c.paper_id=? AND ${shared}`,
          id,
        ).n,
      };
    const pos = get(
      "SELECT page,updated_at FROM reading_positions WHERE user_id=? AND paper_id=?",
      req.user.id,
      id,
    );
    return {
      lastPage: pos?.page ?? null,
      lastReadAt: pos?.updated_at ?? null,
      cardCount: get(
        `SELECT count(*) n FROM cards c WHERE c.paper_id=? AND ${readable}`,
        id,
        req.user.id,
      ).n,
    };
  }
  function removeMember(userId, teamId) {
    run(
      `UPDATE private_notes SET card_id=NULL WHERE user_id=? AND card_id IN
       (SELECT c.id FROM cards c JOIN papers p ON p.id=c.paper_id WHERE p.team_id=?)`,
      userId,
      teamId,
    );
    run(
      "DELETE FROM reading_positions WHERE user_id=? AND paper_id IN (SELECT id FROM papers WHERE team_id=?)",
      userId,
      teamId,
    );
    run(
      `DELETE FROM bookmarks WHERE user_id=? AND
       ((kind='paper' AND resource_id IN (SELECT id FROM papers WHERE team_id=?)) OR
       (kind='card' AND resource_id IN (SELECT c.id FROM cards c JOIN papers p ON p.id=c.paper_id WHERE p.team_id=?)))`,
      userId,
      teamId,
      teamId,
    );
  }
  function mount(app) {
    app.get("/api/me/notes", (req, res) =>
      res.json(
        all(
          "SELECT id,body AS note,updated_at AS updatedAt FROM private_notes WHERE user_id=? AND card_id IS NULL ORDER BY updated_at DESC",
          req.user.id,
        ),
      ),
    );
    app.delete("/api/me/notes/:id", (req, res) => {
      const result = run(
        "DELETE FROM private_notes WHERE id=? AND user_id=? AND card_id IS NULL",
        req.params.id,
        req.user.id,
      );
      if (!result.changes) fail(404, "NOT_FOUND", "메모를 찾을 수 없습니다.");
      res.status(204).end();
    });
    app.put("/api/papers/:id/position", (req, res) => {
      const paper = paperAccess(req, req.params.id);
      const page = pageNumber(req.body.page, JSON.parse(paper.data).pageCount);
      const updated = now();
      run(
        `INSERT INTO reading_positions VALUES(?,?,?,?) ON CONFLICT(user_id,paper_id)
           DO UPDATE SET page=excluded.page,updated_at=excluded.updated_at`,
        req.user.id,
        paper.id,
        page,
        updated,
      );
      res.json({ lastPage: page, lastReadAt: updated });
    });
    app.get("/api/teams/:teamId/cards", (req, res) => {
      const team = teamAccess(req, req.params.teamId);
      res.json(filterItems(cards(req, "team", team.id), req.query, true));
    });
    app.get("/api/papers/:id/cards", (req, res) => {
      const paper = paperAccess(req, req.params.id);
      res.json(cards(req, "paper", paper.id));
    });
    app.post("/api/papers/:id/cards", (req, res) => {
      const paper = paperAccess(req, req.params.id),
        id = randomUUID();
      const data = validate(
        req.body,
        {
          quote: "",
          teamNote: "",
          topic: "",
          page: 1,
          keywords: [],
          visibility: "private",
          anchor: null,
          createdAt: now(),
          updatedAt: now(),
        },
        JSON.parse(paper.data).pageCount,
      );
      transaction(() => {
        run(
          "INSERT INTO cards VALUES (?,?,?,?)",
          id,
          paper.id,
          req.user.id,
          JSON.stringify(data),
        );
        personal(req, id);
      });
      res
        .status(201)
        .json(view(req, get("SELECT * FROM cards WHERE id=?", id)));
    });
    app.patch("/api/cards/:id", (req, res) => {
      const card = access(req);
      const changes = [
        "quote",
        "teamNote",
        "topic",
        "page",
        "keywords",
        "visibility",
        "anchor",
      ].some((k) => k in req.body);
      if (changes && card.creator_id !== req.user.id) ownerOnly();
      if (!changes && !("note" in req.body) && !("isBookmarked" in req.body))
        fail(400, "VALIDATION_ERROR", "수정할 필드를 입력해 주세요.");
      transaction(() => {
        if (changes) {
          const paper = paperAccess(req, card.paper_id);
          const before = stored(card.data);
          const data = validate(
            req.body,
            before,
            JSON.parse(paper.data).pageCount,
          );
          if (before.visibility === "team" && data.visibility === "private") {
            run(
              "UPDATE private_notes SET card_id=NULL WHERE card_id=? AND user_id<>?",
              card.id,
              req.user.id,
            );
            run(
              "DELETE FROM bookmarks WHERE kind='card' AND resource_id=? AND user_id<>?",
              card.id,
              req.user.id,
            );
          }
          data.updatedAt = now();
          run(
            "UPDATE cards SET data=? WHERE id=?",
            JSON.stringify(data),
            card.id,
          );
        }
        personal(req, card.id);
      });
      res.json(view(req, get("SELECT * FROM cards WHERE id=?", card.id)));
    });
    app.delete("/api/cards/:id", (req, res) => {
      const card = access(req);
      if (card.creator_id !== req.user.id) ownerOnly();
      transaction(() => {
        run(
          "DELETE FROM bookmarks WHERE kind='card' AND resource_id=?",
          card.id,
        );
        run(
          "DELETE FROM private_notes WHERE user_id=? AND card_id=?",
          req.user.id,
          card.id,
        );
        run("DELETE FROM cards WHERE id=?", card.id);
      });
      res.status(204).end();
    });
  }
  return { mount, cards, removeMember, paperState };
}
