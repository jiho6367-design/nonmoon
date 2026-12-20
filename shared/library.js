// Values are normalized by the API or by the tab-only demo before filtering.
export function filterLibrary(
  items,
  { q, author, year: yr, sort, bookmarked },
  cards,
) {
  return items
    .filter(
      (p) =>
        (!q ||
          (cards
            ? [
                p.quote,
                p.topic,
                p.note,
                p.teamNote,
                p.paperTitle,
                ...p.keywords,
              ]
            : [p.title, p.author, p.abstract, ...p.tags]
          )
            .join(" ")
            .toLocaleLowerCase()
            .includes(q)) &&
        (!author ||
          (cards ? p.paperAuthor : p.author)
            .toLocaleLowerCase()
            .includes(author)) &&
        (!yr || (cards ? p.paperYear : p.year) === yr) &&
        (!bookmarked || p.isBookmarked),
    )
    .sort((a, b) =>
      sort === "title"
        ? (a.title || a.paperTitle).localeCompare(b.title || b.paperTitle, "ko")
        : sort === "oldest"
          ? a.createdAt.localeCompare(b.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
    );
}
