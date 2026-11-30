/**
 * @file client/src/pages/Admin/CrmReviews.jsx
 * @description Admin product review moderation.
 */

import { useCallback, useEffect, useState } from 'react';
import { HiOutlineMagnifyingGlass, HiOutlineStar, HiOutlineTrash } from 'react-icons/hi2';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import DataTable from '../../components/Admin/DataTable';

const dateText = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

function CrmReviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('');

  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/crm/reviews', {
        params: { search, rating, page, limit: 20 },
      });
      if (res.data.success) {
        setReviews(res.data.reviews);
        setTotalPages(res.data.totalPages);
      }
    } catch (error) {
      toast.error('Failed to fetch reviews');
    } finally {
      setLoading(false);
    }
  }, [search, rating, page]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  const deleteReview = async (row) => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/crm/reviews/${row.productId}/${row.review._id}`);
      toast.success('Review deleted');
      fetchReviews();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete review');
    }
  };

  const columns = [
    {
      header: 'Product',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[200px]">
          {row.productImage ? (
            <img src={row.productImage} alt={row.productName} className="w-10 h-10 rounded-lg object-cover bg-[#ECFDF5]" />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#ECFDF5]" />
          )}
          <div>
            <p className="text-sm font-semibold text-gray-900 truncate max-w-[220px]">{row.productName}</p>
            <p className="text-xs text-gray-500">{row.productCategory}</p>
          </div>
        </div>
      ),
    },
    {
      header: 'Reviewer',
      render: (row) => <span className="text-sm text-gray-700">{row.review.userName || 'Anonymous'}</span>,
    },
    {
      header: 'Rating',
      render: (row) => (
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-600">
          <HiOutlineStar className="w-4 h-4" />
          {row.review.rating}
        </span>
      ),
    },
    {
      header: 'Comment',
      render: (row) => (
        <p className="text-sm text-gray-600 max-w-[320px] line-clamp-2" title={row.review.comment}>
          {row.review.comment}
        </p>
      ),
    },
    { header: 'Date', render: (row) => <span className="text-xs text-gray-500">{dateText(row.review.createdAt)}</span> },
    {
      header: 'Actions',
      render: (row) => (
        <button
          onClick={() => deleteReview(row)}
          className="p-2 rounded-lg text-red-500 hover:bg-red-50"
          title="Delete review"
        >
          <HiOutlineTrash className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="p-4 lg:p-6 space-y-6 animate-fade-in">
      <div>
        <h2 className="text-gray-900 text-2xl font-bold">Reviews</h2>
        <p className="text-gray-500 text-sm">Moderate customer product reviews</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 flex items-center bg-white rounded-xl px-4 border border-[#D1FAE5] focus-within:border-[#10B981]">
          <HiOutlineMagnifyingGlass className="w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search product, reviewer, or comment..."
            className="w-full bg-transparent px-3 py-3 text-gray-900 placeholder-gray-400 text-sm outline-none"
          />
        </div>
        <select
          value={rating}
          onChange={(e) => {
            setRating(e.target.value);
            setPage(1);
          }}
          className="bg-white border border-[#D1FAE5] text-gray-700 text-sm rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#10B981]/30"
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={reviews}
        loading={loading}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        emptyTitle="No reviews found"
        emptyMessage="Try adjusting your search or rating filter."
      />
    </div>
  );
}

export default CrmReviews;
