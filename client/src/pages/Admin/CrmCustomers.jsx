/**
 * @file client/src/pages/Admin/CrmCustomers.jsx
 * @description CRM customer list with segments and customer 360 detail view.
 */

import { useCallback, useEffect, useState } from 'react';
import {
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
  HiOutlineEnvelope,
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlineArrowPath,
} from 'react-icons/hi2';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import DataTable from '../../components/Admin/DataTable';

const SEGMENT_OPTIONS = ['New', 'Active', 'VIP', 'At Risk', 'Inactive'];
const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'complaints', label: 'Complaints' },
  { key: 'emails', label: 'Emails' },
  { key: 'notes', label: 'Notes' },
  { key: 'activity', label: 'Activity' },
];

const segmentStyles = {
  New: 'bg-sky-50 text-sky-700',
  Active: 'bg-emerald-50 text-emerald-700',
  VIP: 'bg-amber-50 text-amber-700',
  'At Risk': 'bg-orange-50 text-orange-700',
  Inactive: 'bg-slate-100 text-slate-700',
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const dateText = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function CrmCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filters, setFilters] = useState({ search: '', segment: '', tag: '', marketingConsent: '' });
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [editForm, setEditForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [emailForm, setEmailForm] = useState({ subject: '', message: '' });
  const [sendingEmail, setSendingEmail] = useState(false);

  const fetchCustomers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/crm/customers', {
        params: {
          search: filters.search,
          segment: filters.segment,
          tag: filters.tag,
          marketingConsent: filters.marketingConsent,
          page,
          limit: 20,
        },
      });
      if (res.data.success) {
        setCustomers(res.data.customers);
        setTotalPages(res.data.totalPages);
      }
    } catch (error) {
      toast.error('Failed to fetch customers');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const openCustomer = async (id) => {
    try {
      setDetailLoading(true);
      setDetail(null);
      const res = await api.get(`/admin/crm/customers/${id}`);
      if (res.data.success) {
        const data = res.data.data;
        setDetail(data);
        setActiveTab('overview');
        setEditForm({
          name: data.customer.name || '',
          phone: data.customer.phone || '',
          whatsapp: data.customer.whatsapp || '',
          dateOfBirth: data.customer.dateOfBirth
            ? new Date(data.customer.dateOfBirth).toISOString().slice(0, 10)
            : '',
          gender: data.customer.gender || '',
          marketingConsent: Boolean(data.customer.marketingConsent),
          tags: (data.customer.tags || []).join(', '),
        });
        setNoteText('');
        setEmailForm({ subject: '', message: '' });
      }
    } catch (error) {
      toast.error('Failed to load customer');
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = async () => {
    if (!detail?.customer?._id) return;
    await openCustomer(detail.customer._id);
    fetchCustomers();
  };

  const saveProfile = async () => {
    if (!detail?.customer?._id) return;
    try {
      setSaving(true);
      await api.put(`/admin/crm/customers/${detail.customer._id}`, {
        ...editForm,
        tags: editForm.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        dateOfBirth: editForm.dateOfBirth || null,
      });
      toast.success('Customer updated');
      await refreshDetail();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update customer');
    } finally {
      setSaving(false);
    }
  };

  const addNote = async () => {
    if (!noteText.trim()) return;
    try {
      await api.post(`/admin/crm/customers/${detail.customer._id}/notes`, { text: noteText });
      setNoteText('');
      toast.success('Note added');
      await refreshDetail();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add note');
    }
  };

  const deleteNote = async (noteId) => {
    try {
      await api.delete(`/admin/crm/customers/${detail.customer._id}/notes/${noteId}`);
      toast.success('Note deleted');
      await refreshDetail();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete note');
    }
  };

  const sendEmail = async () => {
    if (!emailForm.subject.trim() || !emailForm.message.trim()) {
      toast.error('Subject and message are required');
      return;
    }
    try {
      setSendingEmail(true);
      const res = await api.post(`/admin/crm/customers/${detail.customer._id}/emails`, emailForm);
      if (res.data.success) toast.success('Email sent');
      else toast.error(res.data.message || 'Email could not be sent');
      setEmailForm({ subject: '', message: '' });
      await refreshDetail();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send email');
    } finally {
      setSendingEmail(false);
    }
  };

  const columns = [
    {
      header: 'Customer',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-sm font-bold">
            {row.name?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="text-gray-900 text-sm font-semibold truncate">{row.name}</p>
            <p className="text-gray-500 text-xs truncate">{row.email}</p>
            {row.phone ? <p className="text-gray-400 text-xs">{row.phone}</p> : null}
          </div>
        </div>
      ),
    },
    {
      header: 'Segment',
      render: (row) => (
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${segmentStyles[row.segment] || segmentStyles.Inactive}`}>
          {row.segment}
        </span>
      ),
    },
    { header: 'Orders', render: (row) => <span className="text-sm text-gray-700">{row.orderCount || 0}</span> },
    { header: 'Spend', render: (row) => <span className="text-sm font-semibold text-gray-900">{money(row.totalSpent)}</span> },
    { header: 'Last Order', render: (row) => <span className="text-xs text-gray-600">{dateText(row.lastOrderAt)}</span> },
    {
      header: 'Marketing',
      render: (row) => (
        <span className={`text-xs font-semibold px-2 py-1 rounded-full ${row.marketingConsent ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
          {row.marketingConsent ? 'Opted in' : 'No'}
        </span>
      ),
    },
    {
      header: 'Tags',
      render: (row) =>
        row.tags?.length ? (
          <div className="flex flex-wrap gap-1">
            {row.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-[#ECFDF5] text-emerald-700">
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        ),
    },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => openCustomer(row._id)}
          className="px-3 py-1.5 rounded-lg bg-[#ECFDF5] text-[#10B981] text-xs font-semibold hover:bg-[#D1FAE5]"
        >
          View 360
        </button>
      ),
    },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div>
        <h2 className="text-gray-900 text-2xl font-bold">Customers</h2>
        <p className="text-gray-500 text-sm">Segments, lifetime value, notes, complaints, and email history</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="md:col-span-2 flex items-center bg-white rounded-xl px-4 border border-[#D1FAE5] focus-within:border-[#10B981]">
          <HiOutlineMagnifyingGlass className="w-4 h-4 text-gray-400" />
          <input
            value={filters.search}
            onChange={(e) => {
              setFilters({ ...filters, search: e.target.value });
              setPage(1);
            }}
            placeholder="Search name, email, phone..."
            className="w-full bg-transparent px-3 py-3 text-gray-900 placeholder-gray-400 text-sm outline-none"
          />
        </div>
        <select
          value={filters.segment}
          onChange={(e) => {
            setFilters({ ...filters, segment: e.target.value });
            setPage(1);
          }}
          className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
        >
          <option value="">All segments</option>
          {SEGMENT_OPTIONS.map((segment) => (
            <option key={segment} value={segment}>{segment}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <input
            value={filters.tag}
            onChange={(e) => {
              setFilters({ ...filters, tag: e.target.value });
              setPage(1);
            }}
            placeholder="Filter by tag"
            className="w-full bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
          />
          <select
            value={filters.marketingConsent}
            onChange={(e) => {
              setFilters({ ...filters, marketingConsent: e.target.value });
              setPage(1);
            }}
            className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
          >
            <option value="">All email</option>
            <option value="true">Opted in</option>
            <option value="false">Not opted</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={customers}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No customers found"
        emptyMessage="Try adjusting your filters."
      />

      {(detail || detailLoading) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-6" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between p-5 border-b border-[#D1FAE5]">
              <div>
                <h3 className="text-gray-900 text-xl font-bold">{detail?.customer?.name || 'Loading customer...'}</h3>
                <p className="text-gray-500 text-sm">{detail?.customer?.email}</p>
                {detail?.customer && (
                  <span className={`inline-flex mt-2 text-xs font-semibold px-2.5 py-1 rounded-full ${segmentStyles[detail.customer.segment] || segmentStyles.Inactive}`}>
                    {detail.customer.segment}
                  </span>
                )}
              </div>
              <button onClick={() => setDetail(null)} className="p-2 rounded-lg hover:bg-gray-100 text-gray-500">
                <HiOutlineXMark className="w-5 h-5" />
              </button>
            </div>

            {detailLoading || !detail ? (
              <div className="p-10 text-center text-gray-500">Loading customer 360...</div>
            ) : (
              <>
                <div className="px-5 pt-4 flex gap-2 overflow-x-auto border-b border-[#D1FAE5]">
                  {TABS.map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg whitespace-nowrap ${
                        activeTab === tab.key ? 'bg-[#ECFDF5] text-[#10B981]' : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="p-5 overflow-y-auto">
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {[
                          ['Orders', detail.stats.orderCount],
                          ['Lifetime spend', money(detail.stats.totalSpent)],
                          ['Avg. order', money(detail.stats.averageOrderValue)],
                          ['Open complaints', detail.stats.openComplaintCount],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-xl border border-[#D1FAE5] p-4">
                            <p className="text-xs text-gray-500">{label}</p>
                            <p className="text-lg font-bold text-gray-900 mt-1">{value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          ['name', 'Name'],
                          ['phone', 'Phone'],
                          ['whatsapp', 'WhatsApp'],
                          ['dateOfBirth', 'Date of birth'],
                        ].map(([field, label]) => (
                          <label key={field} className="block">
                            <span className="text-xs font-semibold text-gray-500">{label}</span>
                            <input
                              type={field === 'dateOfBirth' ? 'date' : 'text'}
                              value={editForm[field]}
                              onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })}
                              className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                            />
                          </label>
                        ))}
                        <label className="block">
                          <span className="text-xs font-semibold text-gray-500">Gender</span>
                          <select
                            value={editForm.gender}
                            onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                          >
                            <option value="">Not set</option>
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                            <option>Prefer not to say</option>
                          </select>
                        </label>
                        <label className="block">
                          <span className="text-xs font-semibold text-gray-500">Tags (comma separated)</span>
                          <input
                            value={editForm.tags}
                            onChange={(e) => setEditForm({ ...editForm, tags: e.target.value })}
                            className="mt-1 w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                          />
                        </label>
                      </div>

                      <label className="flex items-center gap-3 rounded-xl border border-[#D1FAE5] p-4">
                        <input
                          type="checkbox"
                          checked={editForm.marketingConsent}
                          onChange={(e) => setEditForm({ ...editForm, marketingConsent: e.target.checked })}
                          className="w-4 h-4 accent-[#10B981]"
                        />
                        <span className="text-sm text-gray-700">Marketing email consent</span>
                      </label>

                      <button
                        onClick={saveProfile}
                        disabled={saving}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60"
                      >
                        <HiOutlineArrowPath className="w-4 h-4" />
                        {saving ? 'Saving...' : 'Save profile'}
                      </button>
                    </div>
                  )}

                  {activeTab === 'orders' && (
                    <div className="space-y-3">
                      {detail.orders.length ? detail.orders.map((order) => (
                        <div key={order._id} className="rounded-xl border border-[#D1FAE5] p-4 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-mono font-semibold text-[#10B981]">{order.orderId}</p>
                            <p className="text-xs text-gray-500 mt-1">{dateText(order.createdAt)} · {order.products?.length || 0} items</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-gray-900">{money(order.totalAmount)}</p>
                            <p className="text-xs text-gray-500">{order.status} · {order.paymentStatus}</p>
                          </div>
                        </div>
                      )) : <p className="text-sm text-gray-500">No orders yet.</p>}
                    </div>
                  )}

                  {activeTab === 'complaints' && (
                    <div className="space-y-3">
                      {detail.complaints.length ? detail.complaints.map((complaint) => (
                        <div key={complaint._id} className="rounded-xl border border-[#D1FAE5] p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{complaint.subject}</p>
                              <p className="text-xs text-gray-500 mt-1">{complaint.complaintId} · {complaint.category} · {dateText(complaint.createdAt)}</p>
                            </div>
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">{complaint.status}</span>
                          </div>
                          <p className="text-sm text-gray-600 mt-3 whitespace-pre-wrap">{complaint.message}</p>
                        </div>
                      )) : <p className="text-sm text-gray-500">No complaints.</p>}
                    </div>
                  )}

                  {activeTab === 'emails' && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[#D1FAE5] p-4 space-y-3">
                        <h4 className="text-sm font-semibold text-gray-900">Send manual email</h4>
                        <input
                          value={emailForm.subject}
                          onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                          placeholder="Subject"
                          className="w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                        />
                        <textarea
                          value={emailForm.message}
                          onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                          placeholder="Message"
                          rows={3}
                          className="w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                        />
                        <button
                          onClick={sendEmail}
                          disabled={sendingEmail}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60"
                        >
                          <HiOutlineEnvelope className="w-4 h-4" />
                          {sendingEmail ? 'Sending...' : 'Send email'}
                        </button>
                      </div>
                      {detail.emailLogs.length ? detail.emailLogs.map((log) => (
                        <div key={log._id} className="rounded-xl border border-[#D1FAE5] p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-gray-900">{log.subject}</p>
                              <p className="text-xs text-gray-500 mt-1">{log.category} · {log.provider} · {dateText(log.createdAt)}</p>
                              {log.error ? <p className="text-xs text-red-600 mt-1">{log.error}</p> : null}
                            </div>
                            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                              log.status === 'Sent' ? 'bg-emerald-50 text-emerald-700' :
                              log.status === 'Failed' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'
                            }`}>{log.status}</span>
                          </div>
                        </div>
                      )) : <p className="text-sm text-gray-500">No emails logged.</p>}
                    </div>
                  )}

                  {activeTab === 'notes' && (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-[#D1FAE5] p-4">
                        <textarea
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Add an internal CRM note..."
                          rows={3}
                          className="w-full rounded-xl border border-[#D1FAE5] px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
                        />
                        <button
                          onClick={addNote}
                          disabled={!noteText.trim()}
                          className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#10B981] text-white text-sm font-semibold hover:bg-emerald-600 disabled:opacity-60"
                        >
                          <HiOutlinePlus className="w-4 h-4" />
                          Add note
                        </button>
                      </div>
                      {detail.customer.crmNotes?.length ? detail.customer.crmNotes.map((note) => (
                        <div key={note._id} className="rounded-xl border border-[#D1FAE5] p-4 flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm text-gray-700 whitespace-pre-wrap">{note.text}</p>
                            <p className="text-xs text-gray-400 mt-2">{dateText(note.createdAt)}</p>
                          </div>
                          <button onClick={() => deleteNote(note._id)} className="p-2 rounded-lg text-red-500 hover:bg-red-50">
                            <HiOutlineTrash className="w-4 h-4" />
                          </button>
                        </div>
                      )) : <p className="text-sm text-gray-500">No CRM notes yet.</p>}
                    </div>
                  )}

                  {activeTab === 'activity' && (
                    <div className="space-y-3">
                      {detail.activity.map((item, index) => (
                        <div key={`${item.type}-${index}`} className="flex gap-3 rounded-xl border border-[#D1FAE5] p-4">
                          <div className="w-2 h-2 rounded-full bg-[#10B981] mt-2 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-semibold text-gray-900">{item.title}</p>
                            <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                            <p className="text-xs text-gray-400 mt-1">{dateText(item.date)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CrmCustomers;
