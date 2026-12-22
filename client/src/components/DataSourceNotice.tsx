import { Link, useLocation } from 'react-router-dom';
import { usePortfolio } from '../context/PortfolioContext';
import { StatusBanner } from './States';

/**
 * Shown on public pages whenever the portfolio content is served from the
 * built-in baseline instead of the Supabase database (or the DB was briefly
 * unreachable), so visitors and the owner always know the real data source.
 */
export function DataSourceNotice() {
  const { data } = usePortfolio();
  const location = useLocation();

  if (!data?.notice || location.pathname.startsWith('/admin')) return null;

  return (
    <div className="section-shell pt-4">
      <StatusBanner tone="info" title="Data source notice">
        <p>{data.notice}</p>
        <p className="mt-1">
          <Link to="/admin" className="font-semibold text-cyan-300 underline-offset-2 hover:underline">
            Open the admin dashboard
          </Link>{' '}
          to check the database status.
        </p>
      </StatusBanner>
    </div>
  );
}
