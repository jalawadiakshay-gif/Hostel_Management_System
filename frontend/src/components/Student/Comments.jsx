import { useState, useEffect } from 'react';
import { getComplaints, submitFeedback } from '../../services/api';
import Navbar from '../Shared/Navbar';

const Comments = () => {
  const [resolvedComplaints, setResolvedComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' });

  useEffect(() => {
    fetchResolvedComplaints();
  }, []);

  const fetchResolvedComplaints = async () => {
    try {
      const response = await getComplaints({ status: 'Resolved' });
      setResolvedComplaints(response.data.complaints);
    } catch (error) {
      console.error('Error fetching complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async () => {
    if (!selectedComplaint || feedback.rating === 0) {
      alert('Please provide a rating');
      return;
    }

    setSubmittingFeedback(selectedComplaint._id);

    try {
      await submitFeedback(selectedComplaint._id, feedback);
      
      // Update local state
      setResolvedComplaints((prev) =>
        prev.map((c) =>
          c._id === selectedComplaint._id
            ? { ...c, feedback: { ...feedback, submittedAt: new Date() } }
            : c
        )
      );

      // Reset form
      setSelectedComplaint(null);
      setFeedback({ rating: 0, comment: '' });
      
      alert('Feedback submitted successfully! Thank you.');
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert('Failed to submit feedback. Please try again.');
    } finally {
      setSubmittingFeedback(null);
    }
  };

  const StarRating = ({ rating, onRate, readonly = false }) => {
    return (
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => !readonly && onRate(star)}
            disabled={readonly}
            className={`text-3xl transition-transform ${
              !readonly && 'hover:scale-110 cursor-pointer'
            } ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
          >
            ★
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Feedback & Comments</h1>
          <p className="text-gray-600 mt-2">
            Share your experience after complaint resolution
          </p>
        </div>

        {/* Resolved Complaints */}
        {resolvedComplaints.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <span className="text-6xl mb-4 block">💬</span>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Resolved Complaints</h3>
            <p className="text-gray-600">
              Feedback can be provided once your complaints are resolved
            </p>
          </div>
        ) : (
          <div className="grid gap-6">
            {resolvedComplaints.map((complaint) => (
              <div
                key={complaint._id}
                className="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {complaint.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {complaint.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>📁 {complaint.category}</span>
                      <span>📍 Room {complaint.roomNumber}, Block {complaint.block}</span>
                      <span>
                        ✅ Resolved on{' '}
                        {new Date(complaint.resolvedAt).toLocaleDateString()}
                      </span>
                      {complaint.assignedTo && (
                        <span>👤 By {complaint.assignedTo.name}</span>
                      )}
                    </div>
                  </div>

                  {complaint.imageUrl && (
                    <img
                      src={complaint.imageUrl}
                      alt="Complaint"
                      className="w-20 h-20 rounded-lg object-cover ml-4"
                    />
                  )}
                </div>

                {/* Feedback Section */}
                {complaint.feedback?.rating ? (
                  // Already submitted feedback
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold text-green-900">Your Feedback</h4>
                      <span className="text-xs text-green-700">
                        Submitted on{' '}
                        {new Date(complaint.feedback.submittedAt).toLocaleDateString()}
                      </span>
                    </div>
                    <StarRating rating={complaint.feedback.rating} readonly />
                    {complaint.feedback.comment && (
                      <p className="mt-3 text-sm text-gray-700 italic">
                        "{complaint.feedback.comment}"
                      </p>
                    )}
                  </div>
                ) : (
                  // Feedback form
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    {selectedComplaint?._id === complaint._id ? (
                      // Feedback form expanded
                      <div>
                        <h4 className="font-semibold text-blue-900 mb-4">
                          Rate Your Experience
                        </h4>

                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Rating *
                          </label>
                          <StarRating
                            rating={feedback.rating}
                            onRate={(rating) => setFeedback({ ...feedback, rating })}
                          />
                        </div>

                        <div className="mb-4">
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Comments (Optional)
                          </label>
                          <textarea
                            value={feedback.comment}
                            onChange={(e) =>
                              setFeedback({ ...feedback, comment: e.target.value })
                            }
                            maxLength="500"
                            rows="3"
                            className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                            placeholder="Share your experience... (optional)"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            {feedback.comment.length}/500 characters
                          </p>
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={handleSubmitFeedback}
                            disabled={submittingFeedback === complaint._id}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
                          >
                            {submittingFeedback === complaint._id
                              ? 'Submitting...'
                              : 'Submit Feedback'}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedComplaint(null);
                              setFeedback({ rating: 0, comment: '' });
                            }}
                            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      // Feedback button
                      <button
                        onClick={() => setSelectedComplaint(complaint)}
                        className="w-full py-3 text-blue-700 font-medium hover:text-blue-800 transition-colors"
                      >
                        💬 Provide Feedback
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Comments;