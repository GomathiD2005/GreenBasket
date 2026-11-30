/**
 * @file client/src/pages/Admin/CrmDashboard.jsx
 * @description CRM overview with customer segments, email health, and complaint queues.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HiOutlineUsers,
  HiOutlineEnvelope,
  HiOutlineChatBubbleLeftRight,
  HiOutlineStar,
  HiOutlineUserGroup,
  HiOutlineGift,
  HiOutlineArrowPath,
} from 'react-icons/hi2';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import StatsCard from '../../components/Admin/StatsCard';

const SEGMENTS = [
  { key: 'New', color: 'bg-sky-50 text-sky-700 border-sky-200' },
  { key: 'Active', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { key: 'VIP', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  { key: 'At Risk', color: 'bg-orange-50 text-orange-700 border-orange-200' },
  { key: 'Inactive', color: 'bg-slate-50 text-slate-700 border-slate-200' },
];

function CrmDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/crm/stats');
      if (res.data.success) setStats(res.data.data);
    } catch (error) {
      toast.error('Failed to load CRM stats');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const runBirthdayCheck = async () => {
    try {
      setRunning(true);
      const res = await api.post('/admin/crm/automation/birthday');
      if (res.data.success) {
        const data = res.data.data;
        toast.success(
          `Birthday emails: ${data.sent} sent, ${data.skipped} skipped, ${data.failed} failed`
        );
        fetchStats();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Birthday automation failed');
    } finally {
      setRunning(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4 lg:p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-[#D1FAE5] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-gray-900 text-2xl font-bold">CRM Overview</h2>
          <p className="text-gray-500 text-sm">Customers, segments, email health, and support queue</p>
        </div>
        <button
          onClick={runBirthdayCheck}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60 transition-colors"
        >
          <HiOutlineGift className="w-4 h-4" />
          {running ? 'Running...' : 'Run birthday check'}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard title="Total Customers" value={stats?.totalCustomers || 0} icon={HiOutlineUsers} color="green" />
        <StatsCard title="New This Month" value={stats?.newThisMonth || 0} icon={HiOutlineUserGroup} color="blue" />
        <StatsCard title="Marketing Opt-in" value={stats?.marketingOptIn || 0} icon={HiOutlineEnvelope} color="orange" />
        <StatsCard title="Open Complaints" value={stats?.openComplaints || 0} icon={HiOutlineChatBubbleLeftRight} color="red" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#D1FAE5] p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-gray-900 font-semibold text-lg">Customer Segments</h3>
              <p className="text-gray-500 text-sm">Auto-calculated from orders and spend</p>
            </div>
            <Link to="/admin/customers" className="text-sm font-semibold text-[#10B981] hover:text-emerald-700">
              View customers
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {SEGMENTS.map((segment) => (
              <div key={segment.key} className={`rounded-xl border p-4 ${segment.color}`}>
                <p className="text-2xl font-bold">{stats?.segments?.[segment.key] || 0}</p>
                <p className="text-xs font-semibold mt-1">{segment.key}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D1FAE5] p-6 space-y-4">
          <h3 className="text-gray-900 font-semibold text-lg">Email Health</h3>
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
            <span className="text-sm text-gray-600">Sent (30 days)</span>
            <span className="text-lg font-bold text-emerald-700">{stats?.emailsSent || 0}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3">
            <span className="text-sm text-gray-600">Failed (30 days)</span>
            <span className="text-lg font-bold text-red-700">{stats?.emailsFailed || 0}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#ECFDF5] px-4 py-3">
            <span className="text-sm text-gray-600">Birthdays this month</span>
            <span className="text-lg font-bold text-emerald-700">{stats?.birthdayThisMonth || 0}</span>
          </div>
          <Link to="/admin/email-logs" className="block text-center text-sm font-semibold text-[#10B981] hover:text-emerald-700">
            View email logs
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#D1FAE5] p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-gray-900 font-semibold text-lg">Recent Complaints</h3>
            <Link to="/admin/complaints" className="text-sm font-semibold text-[#10B981] hover:text-emerald-700">
              Manage complaints
            </Link>
          </div>
          {stats?.recentComplaints?.length ? (
            <div className="space-y-3">
              {stats.recentComplaints.map((complaint) => (
                <div key={complaint._id} className="flex items-start justify-between gap-3 rounded-xl border border-[#D1FAE5] p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{complaint.subject}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {complaint.complaintId} · {complaint.name} · {complaint.category}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 whitespace-nowrap">
                    {complaint.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No open complaints.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#D1FAE5] p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600">
              <HiOutlineStar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-500 text-sm">Product Reviews</p>
              <p className="text-gray-900 text-2xl font-bold">{stats?.totalReviews || 0}</p>
            </div>
          </div>
          <p className="text-sm text-gray-500">
            Average rating: <span className="font-semibold text-gray-900">{stats?.averageRating || 0} / 5</span>
          </p>
          <Link to="/admin/reviews" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#10B981] hover:text-emerald-700">
            Moderate reviews
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D1FAE5] p-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-600">
            <HiOutlineArrowPath className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-gray-900 font-semibold">Automation</h3>
            <p className="text-sm text-gray-500">
              Birthday emails run automatically when `ENABLE_EMAIL_AUTOMATION=true`. Use the button above to run a check now.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CrmDashboard;
