import { useState, useEffect } from 'react';
import { getComplaints, submitFeedback } from '../../services/api';
import Navbar from '../Shared/Navbar';

const Comments = () => {
  const [resolvedComplaints, setResolvedComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(null);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [feedback, setFeedback] = useState({ rating: 0, comment: '' });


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

  useEffect(() => {
    fetchResolvedComplaints();
  }, []);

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
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => !readonly && onRate(star)}
            disabled={readonly}
            className={`transition-all duration-200 ${!readonly && 'hover:scale-110 cursor-pointer focus:outline-none'
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className={`h-8 w-8 ${star <= rating ? 'text-yellow-400' : 'text-gray-200'}`} viewBox="0 0 20 20" fill="currentColor">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Feedback & Comments</h1>
          <p className="text-gray-600 mt-2">
            Share your experience after complaint resolution
          </p>
        </div>

        {/* Resolved Complaints */}
        {resolvedComplaints.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Resolved Complaints</h3>
            <p className="text-gray-600">
              Feedback can be provided once your complaints are resolved
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {resolvedComplaints.map((complaint) => (
              <div
                key={complaint._id}
                className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 overflow-hidden transition-all hover:shadow-md"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {complaint.title}
                    </h3>
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {complaint.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center bg-gray-100 px-2 py-1 rounded">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                        </svg>
                        {complaint.category}
                      </span>
                      <span className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                        Room {complaint.roomNumber}, Block {complaint.block}
                      </span>
                      <span className="flex items-center text-green-600">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        Resolved on {new Date(complaint.resolvedAt).toLocaleDateString()}
                      </span>
                      {complaint.assignedTo && (
                        <span className="flex items-center text-blue-600">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                          </svg>
                          By {complaint.assignedTo.name}
                        </span>
                      )}
                    </div>
                  </div>

                  {complaint.imageUrl && (
                    <img
                      src={complaint.imageUrl}
                      alt="Complaint"
                      className="w-20 h-20 rounded-lg object-cover ml-4 border border-gray-200"
                    />
                  )}
                </div>

                {/* Feedback Section */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  {complaint.feedback?.rating ? (
                    // Already submitted feedback
                    <div className="bg-green-50/50 border border-green-100 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold text-green-900 flex items-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          Your Feedback
                        </h4>
                        <span className="text-xs text-green-700">
                          Submitted on{' '}
                          {new Date(complaint.feedback.submittedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <StarRating rating={complaint.feedback.rating} readonly />
                      {complaint.feedback.comment && (
                        <p className="mt-3 text-sm text-gray-700 italic bg-white/50 p-2 rounded border border-green-100">
                          "{complaint.feedback.comment}"
                        </p>
                      )}
                    </div>
                  ) : (
                    // Feedback form
                    <div className="bg-gray-50 rounded-lg p-4">
                      {selectedComplaint?._id === complaint._id ? (
                        // Feedback form expanded
                        <div className="animate-fade-in-down">
                          <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2 text-yellow-500" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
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
                              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-transparent transition-all resize-none"
                              placeholder="Share your experience... (optional)"
                            />
                            <p className="text-xs text-gray-500 mt-1 text-right">
                              {feedback.comment.length}/500 characters
                            </p>
                          </div>

                          <div className="flex gap-3">
                            <button
                              onClick={handleSubmitFeedback}
                              disabled={submittingFeedback === complaint._id}
                              className="px-6 py-2 bg-kle-red text-white rounded-lg font-medium hover:bg-red-700 transition-colors disabled:opacity-50 shadow-sm"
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
                              className="px-6 py-2 bg-white text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors border border-gray-300 shadow-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        // Feedback button
                        <button
                          onClick={() => setSelectedComplaint(complaint)}
                          className="w-full py-3 text-kle-red font-medium hover:text-red-700 transition-colors flex items-center justify-center border border-dashed border-red-200 rounded-lg hover:border-red-300 bg-red-50 hover:bg-red-100"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                          </svg>
                          Provide Feedback
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Comments;