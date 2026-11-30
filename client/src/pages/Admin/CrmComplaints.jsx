/**
 * @file client/src/pages/Admin/CrmComplaints.jsx
 * @description Admin complaint queue with status and resolution management.
 */

import { useCallback, useEffect, useState } from 'react';
import { HiOutlineMagnifyingGlass, HiOutlineXMark } from 'react-icons/hi2';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import DataTable from '../../components/Admin/DataTable';

const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const statusStyles = {
  Open: 'bg-amber-50 text-amber-700',
  'In Progress': 'bg-sky-50 text-sky-700',
  Resolved: 'bg-emerald-50 text-emerald-700',
  Closed: 'bg-slate-100 text-slate-700',
};

const priorityStyles = {
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-sky-50 text-sky-700',
  High: 'bg-orange-50 text-orange-700',
  Urgent: 'bg-red-50 text-red-700',
};

const dateText = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function CrmComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', category: '' });
  const [selected, setSelected] = useState(null);
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState({
    status: 'Open',
    priority: 'Medium',
    assignedTo: '',
    resolutionNotes: '',
  });
  const [saving, setSaving] = useState(false);

  const fetchComplaints = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/crm/complaints', {
        params: { ...filters, page, limit: 20 },
      });
      if (res.data.success) {
        setComplaints(res.data.complaints);
        setTotalPages(res.data.totalPages);
      }
    } catch (error) {
      toast.error('Failed to fetch complaints');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  useEffect(() => {
    api.get('/admin/crm/admins')
      .then((res) => {
        if (res.data.success) setAdmins(res.data.admins);
      })
      .catch(() => toast.error('Failed to load admins'));
  }, []);

  const openComplaint = (complaint) => {
    setSelected(complaint);
    setForm({
      status: complaint.status,
      priority: complaint.priority,
      assignedTo: complaint.assignedTo?._id || complaint.assignedTo || '',
      resolutionNotes: complaint.resolutionNotes || '',
    });
  };

  const saveComplaint = async () => {
    try {
      setSaving(true);
      await api.put(`/admin/crm/complaints/${selected._id}`, {
        ...form,
        assignedTo: form.assignedTo || null,
      });
      toast.success('Complaint updated');
      setSelected(null);
      fetchComplaints();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update complaint');
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      header: 'Complaint',
      render: (row) => (
        <div>
          <p className="text-sm font-mono font-semibold text-[#10B981]">{row.complaintId}</p>
          <p className="text-xs text-gray-500 mt-1">{dateText(row.createdAt)}</p>
        </div>
      ),
    },
    {
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="text-sm font-semibold text-gray-900">{row.name}</p>
          <p className="text-xs text-gray-500">{row.email}</p>
          {row.phone ? <p className="text-xs text-gray-400">{row.phone}</p> : null}
        </div>
      ),
    },
    {
      header: 'Subject',
      render: (row) => (
        <div className="max-w-[260px]">
          <p className="text-sm text-gray-900 truncate">{row.subject}</p>
          <p className="text-xs text-gray-500 mt-1">{row.category}</p>
        </div>
      ),
    },
    {
      header: 'Priority',
      render: (row) => (
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${priorityStyles[row.priority]}`}>
          {row.priority}
        </span>
      ),
    },
    {
      header: 'Status',
      render: (row) => (
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${statusStyles[row.status]}`}>
          {row.status}
        </span>
      ),
    },
    {
      header: 'Assignee',
      render: (row) => <span className="text-xs text-gray-600">{row.assignedTo?.name || 'Unassigned'}</span>,
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => openComplaint(row)}
          className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] text-[#10B981] text-xs font-semibold hover:bg-[#D1FAE5]"
        >
          Manage
        </button>
      ),
    },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div>
        <h2 className="text-gray-900 text-2xl font-bold">Complaints</h2>
        <p className="text-gray-500 text-sm">Review, prioritize, and resolve customer support tickets</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-1 flex items-center bg-white rounded-xl px-4 border border-[#D1FAE5] focus-within:border-[#10B981]">
          <HiOutlineMagnifyingGlass className="w-4 h-4 text-gray-400" />
          <input
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
            placeholder="Search complaints..."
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
          {STATUSES.map((status) => <option key={status}>{status}</option>)}
        </select>
        <select
          value={filters.priority}
          onChange={(e) => {
            setFilters({ ...filters, priority: e.target.value });
            setPage(1);
          }}
          className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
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
          {['Order', 'Product', 'Delivery', 'Payment', 'Account', 'Other'].map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={complaints}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No complaints found"
        emptyMessage="Try adjusting your filters."
      />

      {selected && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between p-5 border-b border-[#D1FAE5]">
              <div>
                <p className="text-xs font-mono font-semibold text-[#10B981]">{selected.complaintId}</p>
                <h3 className="text-gray-900 text-lg font-bold mt-1">{selected.subject}</h3>
                <p className="text-gray-500 text-sm">{selected.name} · {selected.email}</p>
              </div>
              <button onClick={() => setSelected(null)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                <HiOutlineXMark className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              <div className="rounded-xl bg-[#ECFDF5] p-4">
                <p className="text-xs font-semibold text-gray-500 mb-2">Message</p>
                <p className="text-sm text-gray-700 whitespace-pre-wrap">{selected.message}</p>
                {selected.orderId ? <p className="text-xs text-gray-500 mt-2">Order: {selected.orderId}</p> : null}
                <p className="text-xs text-gray-400 mt-2">Received {dateText(selected.createdAt)} · {selected.category}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block">
                  <span className="text-xs font-semibold text-gray-500">Status</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                  >
                    {STATUSES.map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-gray-500">Priority</span>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                  >
                    {PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-gray-500">Assigned to</span>
                  <select
                    value={form.assignedTo}
                    onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                  >
                    <option value="">Unassigned</option>
                    {admins.map((admin) => (
                      <option key={admin._id} value={admin._id}>{admin.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-gray-500">Resolution / internal notes</span>
                <textarea
                  value={form.resolutionNotes}
                  onChange={(e) => setForm({ ...form, resolutionNotes: e.target.value })}
                  rows={4}
                  className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                />
              </label>

              <button
                onClick={saveComplaint}
                disabled={saving}
                className="w-full px-4 py-3 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Update complaint'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CrmComplaints;
