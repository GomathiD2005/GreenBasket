/**
 * @file client/src/pages/Admin/EmailLogs.jsx
 * @description Email delivery log and promotional campaign composer.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  HiOutlineMagnifyingGlass,
  HiOutlinePaperAirplane,
  HiOutlineChevronDown,
} from 'react-icons/hi2';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import DataTable from '../../components/Admin/DataTable';

const CATEGORIES = [
  'Welcome',
  'Password Reset',
  'Order Confirmation',
  'Payment Confirmation',
  'Order Status',
  'Complaint',
  'Promotional',
  'Birthday',
  'Manual',
  'Other',
];
const SEGMENTS = ['New', 'Active', 'VIP', 'At Risk', 'Inactive'];

const statusStyles = {
  Sent: 'bg-emerald-50 text-emerald-700',
  Failed: 'bg-red-50 text-red-700',
  Skipped: 'bg-slate-100 text-slate-600',
};

const dateText = (value) =>
  value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

function EmailLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ search: '', status: '', category: '' });
  const [showCampaign, setShowCampaign] = useState(false);
  const [campaign, setCampaign] = useState({
    segment: '',
    tag: '',
    subject: '',
    message: '',
    marketingOnly: true,
  });
  const [sendingCampaign, setSendingCampaign] = useState(false);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/crm/email-logs', {
        params: { ...filters, page, limit: 20 },
      });
      if (res.data.success) {
        setLogs(res.data.logs);
        setTotalPages(res.data.totalPages);
      }
    } catch (error) {
      toast.error('Failed to fetch email logs');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const sendCampaign = async () => {
    if (!campaign.subject.trim() || !campaign.message.trim()) {
      toast.error('Subject and message are required');
      return;
    }
    try {
      setSendingCampaign(true);
      const res = await api.post('/admin/crm/campaigns', campaign);
      if (res.data.success) {
        const summary = res.data.data;
        toast.success(
          `Campaign processed: ${summary.sent} sent, ${summary.skipped} skipped, ${summary.failed} failed`
        );
        setCampaign({ segment: '', tag: '', subject: '', message: '', marketingOnly: true });
        setShowCampaign(false);
        fetchLogs();
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send campaign');
    } finally {
      setSendingCampaign(false);
    }
  };

  const columns = [
    {
      header: 'Recipient',
      render: (row) => (
        <div className="min-w-[180px]">
          <p className="text-sm font-semibold text-gray-900">{row.recipientName || row.userId?.name || 'Customer'}</p>
          <p className="text-xs text-gray-500">{row.recipientEmail}</p>
        </div>
      ),
    },
    {
      header: 'Subject',
      render: (row) => (
        <div className="max-w-[280px]">
          <p className="text-sm text-gray-900 truncate">{row.subject}</p>
          <p className="text-xs text-gray-500 mt-1">{row.template}</p>
        </div>
      ),
    },
    { header: 'Category', render: (row) => <span className="text-xs text-gray-600">{row.category}</span> },
    {
      header: 'Status',
      render: (row) => (
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusStyles[row.status]}`}>
          {row.status}
        </span>
      ),
    },
    { header: 'Provider', render: (row) => <span className="text-xs text-gray-600">{row.provider}</span> },
    {
      header: 'Date',
      render: (row) => (
        <div>
          <p className="text-xs text-gray-600">{dateText(row.createdAt)}</p>
          {row.error ? <p className="text-[11px] text-red-600 mt-1 max-w-[220px] truncate" title={row.error}>{row.error}</p> : null}
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-gray-900 text-2xl font-bold">Email Logs</h2>
          <p className="text-gray-500 text-sm">Every transactional and campaign email, including failures and skips</p>
        </div>
        <button
          onClick={() => setShowCampaign((value) => !value)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600"
        >
          <HiOutlinePaperAirplane className="w-4 h-4" />
          Send campaign
          <HiOutlineChevronDown className={`w-4 h-4 transition-transform ${showCampaign ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {showCampaign && (
        <div className="bg-white rounded-2xl border border-[#D1FAE5] p-5 space-y-4">
          <div>
            <h3 className="text-gray-900 font-semibold">Promotional campaign</h3>
            <p className="text-sm text-gray-500">Sends to opted-in customers, capped at 500 recipients per run.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-semibold text-gray-500">Segment</span>
              <select
                value={campaign.segment}
                onChange={(e) => setCampaign({ ...campaign, segment: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
              >
                <option value="">All customers</option>
                {SEGMENTS.map((segment) => <option key={segment}>{segment}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-gray-500">Tag</span>
              <input
                value={campaign.tag}
                onChange={(e) => setCampaign({ ...campaign, tag: e.target.value })}
                placeholder="e.g. wholesale"
                className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
              />
            </label>
            <label className="flex items-center gap-3 rounded-xl border border-[#D1FAE5] px-4 py-2.5 mt-5">
              <input
                type="checkbox"
                checked={campaign.marketingOnly}
                onChange={(e) => setCampaign({ ...campaign, marketingOnly: e.target.checked })}
                className="w-4 h-4 accent-[#10B981]"
              />
              <span className="text-sm text-gray-700">Only marketing-consented</span>
            </label>
          </div>
          <label className="block">
            <span className="text-xs font-semibold text-gray-500">Subject</span>
            <input
              value={campaign.subject}
              onChange={(e) => setCampaign({ ...campaign, subject: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
            />
          </label>
          <label className="block">
            <span className="text-xs font-semibold text-gray-500">Message</span>
            <textarea
              value={campaign.message}
              onChange={(e) => setCampaign({ ...campaign, message: e.target.value })}
              rows={4}
              className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
            />
          </label>
          <button
            onClick={sendCampaign}
            disabled={sendingCampaign}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60"
          >
            <HiOutlinePaperAirplane className="w-4 h-4" />
            {sendingCampaign ? 'Sending...' : 'Send campaign'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-1 flex items-center bg-white rounded-xl px-4 border border-[#D1FAE5] focus-within:border-[#10B981]">
          <HiOutlineMagnifyingGlass className="w-4 h-4 text-gray-400" />
          <input
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
            placeholder="Search recipient or subject..."
            className="w-full bg-transparent px-3 py-3 text-gray-900 placeholder-gray-400 text-sm outline-none"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) => {
            setFilters({ ...filters, status: e.target.value });
            setPage(1);
          }}
          className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
        >
          <option value="">All statuses</option>
          {['Sent', 'Failed', 'Skipped'].map((status) => <option key={status}>{status}</option>)}
        </select>
        <select
          value={filters.category}
          onChange={(e) => {
            setFilters({ ...filters, category: e.target.value });
            setPage(1);
          }}
          className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No email logs found"
        emptyMessage="Emails will appear here once delivery is attempted."
      />
    </div>
  );
}

export default EmailLogs;
