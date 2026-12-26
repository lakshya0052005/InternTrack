import { APPLICATION_STATUSES, SORT_OPTIONS } from '../utils/constants';

function ApplicationFilters({
  search,
  status,
  sortValue,
  onSearchChange,
  onStatusChange,
  onSortChange,
  onReset,
}) {
  const hasFilters = Boolean(search.trim()) || status !== 'All' || sortValue !== 'createdAt:desc';

  return (
    <div className="panel filters-bar">
      <div className="filter-group filter-search">
        <label htmlFor="search-input" className="sr-only">
          Search by company or role
        </label>
        <input
          id="search-input"
          type="search"
          className="input"
          placeholder="Search company or role..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label htmlFor="status-filter" className="sr-only">
          Filter by status
        </label>
        <select
          id="status-filter"
          className="select"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="All">All Statuses</option>
          {APPLICATION_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="sort-select" className="sr-only">
          Sort applications
        </label>
        <select
          id="sort-select"
          className="select"
          value={sortValue}
          onChange={(e) => onSortChange(e.target.value)}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
          Reset
        </button>
      )}
    </div>
  );
}

export default ApplicationFilters;
