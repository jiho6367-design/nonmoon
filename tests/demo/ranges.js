// PDF.js may split a Korean sentence over many independently positioned
// spans, depending on the document's font subsets. Locate actual glyph ranges.
export async function sentenceRects(page, quote, scroll = false) {
  return page.locator(".textLayer").evaluate(
    (layer, { quote, scroll }) => {
      const spans = Array.from(layer.querySelectorAll("span")).filter(
        (s) => s.firstChild?.nodeType === Node.TEXT_NODE,
      );
      const text = spans.map((s) => s.textContent).join("");
      function locate(offset) {
        for (const span of spans) {
          if (offset < span.textContent.length)
            return [span.firstChild, offset];
          offset -= span.textContent.length;
        }
      }
      const selections = [];
      for (
        let i = text.indexOf(quote);
        i !== -1;
        i = text.indexOf(quote, i + quote.length)
      ) {
        const range = document.createRange();
        const [end, n] = locate(i + quote.length - 1);
        range.setStart(...locate(i));
        range.setEnd(end, n + 1);
        selections.push(range);
      }
      if (scroll)
        selections
          .at(-1)
          ?.startContainer.parentElement.scrollIntoView({ block: "center" });
      return selections.map((range) => range.getBoundingClientRect().toJSON());
    },
    { quote, scroll },
  );
}
