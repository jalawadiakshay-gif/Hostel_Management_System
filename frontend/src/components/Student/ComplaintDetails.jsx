import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getComplaint, withdrawComplaint } from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import Navbar from '../Shared/Navbar';
import { STATUS_COLORS } from '../../utils/constants';

const ComplaintDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [withdrawing, setWithdrawing] = useState(false);
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const fetchComplaint = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await getComplaint(id);
        if (active) setComplaint(response.data.complaint);
      } catch (requestError) {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load this complaint.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchComplaint();
    return () => {
      active = false;
    };
  }, [id]);

  const canWithdraw = complaint?.status === 'Pending' && !complaint?.assignedTo;

  const handleWithdraw = async () => {
    if (!window.confirm('Withdraw this complaint? It will be deleted and cannot be restored.')) return;
    setWithdrawing(true);
    try {
      await withdrawComplaint(complaint._id);
      navigate('/student/complaints', { replace: true });
    } catch (requestError) {
      window.alert(getApiErrorMessage(requestError, 'Could not withdraw this complaint.'));
      setWithdrawing(false);
    }
  };

  const history = [...(complaint?.history || [])].reverse();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        <Link to="/student/complaints" className="text-sm font-medium text-kle-red hover:text-red-700">
          ← Back to my complaints
        </Link>

        {loading ? (
          <div className="py-20 text-center text-gray-600">Loading complaint…</div>
        ) : error ? (
          <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-5 text-red-700">
            {error}
          </div>
        ) : complaint ? (
          <article className="mt-6 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
            <div className="border-b border-gray-100 p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-mono text-gray-500">#{complaint.complaintId}</p>
                  <h1 className="mt-2 text-2xl font-bold text-gray-900">{complaint.title}</h1>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-3 py-1 text-sm font-semibold ${STATUS_COLORS[complaint.status] || 'bg-gray-100 text-gray-700'}`}>
                    {complaint.status}
                  </span>
                  {canWithdraw && (
                    <button
                      type="button"
                      onClick={handleWithdraw}
                      disabled={withdrawing}
                      className="rounded-md border border-red-200 bg-red-50 px-3 py-1 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      {withdrawing ? 'Withdrawing…' : 'Withdraw'}
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-gray-700">{complaint.description}</p>
            </div>

            <dl className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Category</dt>
                <dd className="mt-1 text-gray-900">{complaint.category}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Priority</dt>
                <dd className="mt-1 text-gray-900">{complaint.priority}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Location</dt>
                <dd className="mt-1 text-gray-900">
                  {complaint.hostelName}, Block {complaint.block}, Room {complaint.roomNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Submitted</dt>
                <dd className="mt-1 text-gray-900">
                  {new Date(complaint.createdAt).toLocaleString()}
                </dd>
              </div>
              {complaint.resolvedAt && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Resolved</dt>
                  <dd className="mt-1 text-gray-900">
                    {new Date(complaint.resolvedAt).toLocaleString()}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">Assigned staff</dt>
                <dd className="mt-1 text-gray-900">
                  {complaint.assignedTo
                    ? `${complaint.assignedTo.name} (${complaint.assignedTo.role})`
                    : 'Not assigned yet'}
                </dd>
              </div>
            </dl>

            {history.length > 0 && (
              <div className="border-t border-gray-100 p-6 sm:p-8">
                <h2 className="mb-4 text-sm font-semibold text-gray-700">Progress</h2>
                <ol className="relative border-l border-gray-200 ml-2 space-y-5">
                  {history.map((entry, index) => (
                    <li key={`${entry.at}-${index}`} className="ml-5">
                      <span className={`absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white ${index === 0 ? 'bg-kle-red' : 'bg-gray-300'}`} />
                      <p className="text-sm font-medium text-gray-900">
                        {entry.status}
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          {new Date(entry.at).toLocaleString()}{entry.by ? ` · ${entry.by}` : ''}
                        </span>
                      </p>
                      {entry.note && <p className="mt-1 text-sm text-gray-600 whitespace-pre-wrap">{entry.note}</p>}
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {complaint.imageUrl && (
              <div className="border-t border-gray-100 p-6 sm:p-8">
                <h2 className="mb-3 text-sm font-semibold text-gray-700">Attached photo</h2>
                <a href={complaint.imageUrl} target="_blank" rel="noreferrer">
                  <img
                    src={complaint.imageUrl}
                    alt={`Photo attached to ${complaint.title}`}
                    className="max-h-96 rounded-lg border border-gray-200 object-contain"
                  />
                </a>
              </div>
            )}

            {complaint.feedback?.submittedAt && (
              <div className="border-t border-gray-100 bg-gray-50 p-6 sm:p-8">
                <h2 className="text-sm font-semibold text-gray-700">Your feedback</h2>
                <p className="mt-2 text-amber-600" aria-label={`${complaint.feedback.rating} out of 5 stars`}>
                  {'★'.repeat(complaint.feedback.rating)}{'☆'.repeat(5 - complaint.feedback.rating)}
                </p>
                {complaint.feedback.comment && (
                  <p className="mt-2 whitespace-pre-wrap text-gray-700">{complaint.feedback.comment}</p>
                )}
              </div>
            )}
          </article>
        ) : null}
      </main>
    </div>
  );
};

export default ComplaintDetails;
