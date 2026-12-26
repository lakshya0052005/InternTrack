import { useCallback, useEffect, useState } from 'react';
import {
  createApplication,
  deleteApplication,
  fetchApplicationById,
  fetchApplications,
  fetchApplicationStats,
  updateApplication,
} from '../api/applicationApi';
import { getErrorMessage } from '../api/axios';
import { SORT_OPTIONS } from '../utils/constants';
import AlertBanner from '../components/AlertBanner';
import StatsPanel from '../components/StatsPanel';
import ApplicationFilters from '../components/ApplicationFilters';
import ApplicationCard from '../components/ApplicationCard';
import ApplicationModal from '../components/ApplicationModal';
import Pagination from '../components/Pagination';

const PAGE_LIMIT = 8;

function DashboardPage() {
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [stats, setStats] = useState(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortValue, setSortValue] = useState('createdAt:desc');
  const [page, setPage] = useState(1);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);

  // Debounce search input so typing does not fire an API request per keystroke
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return undefined;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage('');

    const selectedSort =
      SORT_OPTIONS.find((opt) => opt.value === sortValue) || SORT_OPTIONS[0];

    const params = {
      page,
      limit: PAGE_LIMIT,
      sortBy: selectedSort.sortBy,
      order: selectedSort.order,
    };

    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter !== 'All') params.status = statusFilter;

    try {
      const [listData, statsData] = await Promise.all([
        fetchApplications(params),
        fetchApplicationStats(),
      ]);
      setApplications(listData.applications);
      setPagination(listData.pagination);
      setStats(statsData);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load your applications'));
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, statusFilter, sortValue]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
  };

  const handleOpenCreate = () => {
    setEditingApplication(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (application) => {
    setEditingApplication(application);
    setIsModalOpen(true);
  };

  const handleOpenFromReminder = async (applicationId) => {
    const localMatch = applications.find((item) => item._id === applicationId);
    if (localMatch) {
      handleOpenEdit(localMatch);
      return;
    }

    try {
      const fetched = await fetchApplicationById(applicationId);
      handleOpenEdit(fetched);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Could not open application details'));
    }
  };

  const handleSaveApplication = async (formData, applicationId) => {
    if (applicationId) {
      await updateApplication(applicationId, formData);
      showSuccess('Application updated.');
    } else {
      await createApplication(formData);
      setPage(1);
      showSuccess('Application added.');
    }
    await loadDashboardData();
  };

  const handleQuickStatusChange = async (applicationId, nextStatus) => {
    setErrorMessage('');
    try {
      await updateApplication(applicationId, { status: nextStatus });
      showSuccess(`Status updated to ${nextStatus}.`);
      await loadDashboardData();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleDeleteApplication = async (applicationId) => {
    setErrorMessage('');
    try {
      await deleteApplication(applicationId);
      showSuccess('Application deleted.');
      if (applications.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await loadDashboardData();
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to delete application'));
    }
  };

  const handleStatusSelect = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  const handleSortChange = (nextSort) => {
    setSortValue(nextSort);
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('All');
    setSortValue('createdAt:desc');
    setPage(1);
  };

  const hasActiveFilter =
    Boolean(debouncedSearch) || statusFilter !== 'All' || sortValue !== 'createdAt:desc';

  return (
    <main className="container dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Internship Tracker</h1>
          <p className="muted-text">
            Monitor your applications, upcoming deadlines, and overdue follow-ups.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          + Add Application
        </button>
      </div>

      <AlertBanner
        type="success"
        message={successMessage}
        onDismiss={() => setSuccessMessage('')}
      />
      <AlertBanner
        type="error"
        message={errorMessage}
        onDismiss={() => setErrorMessage('')}
      />

      <StatsPanel
        stats={stats}
        activeStatus={statusFilter}
        onSelectStatus={handleStatusSelect}
        onOpenApplication={handleOpenFromReminder}
      />

      <ApplicationFilters
        search={searchInput}
        status={statusFilter}
        sortValue={sortValue}
        onSearchChange={setSearchInput}
        onStatusChange={handleStatusSelect}
        onSortChange={handleSortChange}
        onReset={handleResetFilters}
      />

      {isLoading ? (
        <div className="panel state-box">
          <div className="spinner" aria-label="Loading applications" />
          <p className="muted-text">Loading applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="panel state-box">
          {hasActiveFilter ? (
            <>
              <h3>No matching applications</h3>
              <p className="muted-text">Try adjusting your search query or status filter.</p>
              <button type="button" className="btn btn-secondary" onClick={handleResetFilters}>
                Clear Filters
              </button>
            </>
          ) : (
            <>
              <h3>No internship applications yet</h3>
              <p className="muted-text">
                Start by adding your first internship application to track its deadlines and stages.
              </p>
              <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
                + Add First Application
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="apps-grid">
            {applications.map((app) => (
              <ApplicationCard
                key={app._id}
                application={app}
                onStatusChange={handleQuickStatusChange}
                onEdit={handleOpenEdit}
                onDelete={handleDeleteApplication}
              />
            ))}
          </div>

          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}

      <ApplicationModal
        isOpen={isModalOpen}
        initialApplication={editingApplication}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveApplication}
      />
    </main>
  );
}

export default DashboardPage;
