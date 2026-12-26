function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total === 0) return null;

  const { page, totalPages, total, hasPrevPage, hasNextPage } = pagination;

  return (
    <nav className="pagination" aria-label="Pagination">
      <span className="muted-text">
        Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} application
        {total === 1 ? '' : 's'})
      </span>

      <div className="pagination-buttons">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasPrevPage}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={!hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

export default Pagination;
