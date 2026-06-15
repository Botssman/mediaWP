// src/pages/media/MediaPagination.jsx
import "./MediaPagination.css";

function buildPages(page, totalPages) {
  const pages = [];

  if (totalPages <= 7) {
    for (let p = 1; p <= totalPages; p++) {
      pages.push(p);
    }
    return pages;
  }

  // Всегда показываем первые 2
  pages.push(1, 2);

  // Окно вокруг текущей страницы
  const left = Math.max(3, page - 1);
  const right = Math.min(totalPages - 2, page + 1);

  if (left > 3) {
    pages.push("...");
  }

  for (let p = left; p <= right; p++) {
    pages.push(p);
  }

  if (right < totalPages - 2) {
    pages.push("...");
  }

  // Всегда показываем последние 2
  pages.push(totalPages - 1, totalPages);

  // Убираем дубли на всякий случай
  return pages.filter((value, index, self) => self.indexOf(value) === index);
}

export function MediaPagination({
  page, // текущая страница (1-based)
  totalPages, // всего страниц
  perPage, // сколько на страницу
  totalItems, // всего элементов
  onChangePage, // (nextPage: number) => void
  onChangePerPage, // (nextPerPage: number) => void
}) {
  if (!totalPages || totalPages <= 1) {
    // Если одна страница — просто показать селект и счетчик
    return (
      <div className="media-footer" id="mediaFooter">
        <div className="media-perpage">
          <span className="media-perpage__label">Показать:</span>
          <select
            value={perPage}
            onChange={(e) => onChangePerPage(Number(e.target.value))}
          >
            <option value={21}>21</option>
            <option value={42}>42</option>
            <option value={70}>70</option>
            <option value={98}>98</option>
            <option value={140}>140</option>
          </select>
          <span className="media-perpage__total">
            <strong>{totalItems}</strong> элементов
          </span>
        </div>
      </div>
    );
  }

  const canPrev = page > 1;
  const canNext = page < totalPages;

  const pages = buildPages(page, totalPages);

  return (
    <div className="media-footer" id="mediaFooter">
      <div className="media-perpage">
        <span className="media-perpage__label">Показать:</span>
        <select
          value={perPage}
          onChange={(e) => onChangePerPage(Number(e.target.value))}
        >
          <option value={21}>21</option>
          <option value={42}>42</option>
          <option value={70}>70</option>
          <option value={98}>98</option>
          <option value={140}>140</option>
        </select>
        <span className="media-perpage__total">
          <strong>{totalItems}</strong> элементов
        </span>
      </div>

      <div className="media-pagination">
        <button
          className="media-pagination__btn media-pagination__btn--arrow"
          type="button"
          onClick={() => canPrev && onChangePage(page - 1)}
          disabled={!canPrev}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        {pages.map((p, index) =>
          p === "..." ? (
            <span key={`dots-${index}`} className="media-pagination__dots">
              …
            </span>
          ) : (
            <button
              key={p}
              className={
                "media-pagination__btn" +
                (p === page ? " media-pagination__btn--active" : "")
              }
              type="button"
              onClick={() => onChangePage(p)}
            >
              {p}
            </button>
          )
        )}

        <button
          className="media-pagination__btn media-pagination__btn--arrow"
          type="button"
          onClick={() => canNext && onChangePage(page + 1)}
          disabled={!canNext}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <polyline points="9 6 15 12 9 18"></polyline>
          </svg>
        </button>
      </div>
    </div>
  );
}
