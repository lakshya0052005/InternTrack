import { APPLICATION_STATUSES } from '../utils/constants';
import { formatDate, getRelativeDueLabel } from '../utils/dateUtils';
import StatusBadge from './StatusBadge';

function StatsPanel({ stats, activeStatus, onSelectStatus, onOpenApplication }) {
  const counts = stats?.countsByStatus || {};
  const total = stats?.total || 0;
  const upcomingDeadlines = stats?.upcomingDeadlines || [];
  const overdueFollowUps = stats?.overdueFollowUps || [];

  return (
    <section className="stats-section" aria-label="Application overview">
      <div className="status-grid">
        <button
          type="button"
          className={`stat-card ${activeStatus === 'All' ? 'stat-card-active' : ''}`}
          onClick={() => onSelectStatus('All')}
        >
          <span className="stat-label">Total</span>
          <strong className="stat-value">{total}</strong>
        </button>

        {APPLICATION_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            className={`stat-card ${activeStatus === status ? 'stat-card-active' : ''}`}
            onClick={() => onSelectStatus(status)}
          >
            <span className="stat-label">{status}</span>
            <strong className="stat-value">{counts[status] ?? 0}</strong>
          </button>
        ))}
      </div>

      <div className="reminders-grid">
        <div className="panel reminder-panel">
          <div className="panel-header">
            <h2>Deadlines in Next 7 Days</h2>
            <span className="pill-count">{upcomingDeadlines.length}</span>
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="muted-text">No upcoming deadlines in the next 7 days.</p>
          ) : (
            <ul className="reminder-list">
              {upcomingDeadlines.map((item) => (
                <li key={item._id} className="reminder-item">
                  <button
                    type="button"
                    className="reminder-link"
                    onClick={() => onOpenApplication(item._id)}
                  >
                    <div>
                      <strong>{item.company}</strong>
                      <span className="reminder-role"> &mdash; {item.role}</span>
                    </div>
                    <div className="reminder-meta">
                      <StatusBadge status={item.status} />
                      <span className="due-chip due-upcoming">
                        {formatDate(item.deadline)} ({getRelativeDueLabel(item.deadline)})
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="panel reminder-panel">
          <div className="panel-header">
            <h2>Overdue Follow-ups</h2>
            <span className="pill-count pill-count-danger">{overdueFollowUps.length}</span>
          </div>
          {overdueFollowUps.length === 0 ? (
            <p className="muted-text">You are all caught up on follow-ups.</p>
          ) : (
            <ul className="reminder-list">
              {overdueFollowUps.map((item) => (
                <li key={item._id} className="reminder-item">
                  <button
                    type="button"
                    className="reminder-link"
                    onClick={() => onOpenApplication(item._id)}
                  >
                    <div>
                      <strong>{item.company}</strong>
                      <span className="reminder-role"> &mdash; {item.role}</span>
                    </div>
                    <div className="reminder-meta">
                      <StatusBadge status={item.status} />
                      <span className="due-chip due-overdue">
                        {formatDate(item.followUpDate)} ({getRelativeDueLabel(item.followUpDate)})
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default StatsPanel;
