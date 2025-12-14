import { useState, useEffect } from 'react';
import { getAllFeedback } from '../../services/api';
import Navbar from '../Shared/Navbar';

const ViewFeedback = () => {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRating, setFilterRating] = useState('all');

  useEffect(() => {
    fetchFeedback();
  }, []);

  const fetchFeedback = async () => {
    try {
      const response = await getAllFeedback();
      setFeedback(response.data.feedback);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ rating }) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <span
            key={star}
            className={`text-xl ${star <= rating ? 'text-yellow-400' : 'text-gray-300'}`}
          >
            ★
          </span>
        ))}
      </div>
    );
  };

  const filteredFeedback = filterRating === 'all'
    ? feedback
    : feedback.filter((f) => f.feedback.rating === parseInt(filterRating));

  const averageRating = feedback.length > 0
    ? (feedback.reduce((sum, f) => sum + f.feedback.rating, 0) / feedback.length).toFixed(1)
    : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: feedback.filter((f) => f.feedback.rating === rating).length,
  }));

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
          <h1 className="text-3xl font-bold text-gray-900">Student Feedback</h1>
          <p className="text-gray-600 mt-2">
            View feedback from resolved complaints
          </p>
        </div>

        {feedback.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <span className="text-6xl mb-4 block">💬</span>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Feedback Yet</h3>
            <p className="text-gray-600">
              Feedback will appear here once students rate resolved complaints
            </p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {/* Average Rating */}
              <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl p-6 text-white">
                <h3 className="text-lg font-semibold mb-2 opacity-90">Average Rating</h3>
                <div className="flex items-center justify-between">
                  <p className="text-5xl font-bold">{averageRating}</p>
                  <span className="text-4xl">⭐</span>
                </div>
                <p className="text-yellow-100 text-sm mt-2">Based on {feedback.length} reviews</p>
              </div>

              {/* Total Feedback */}
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
                <h3 className="text-lg font-semibold mb-2 opacity-90">Total Feedback</h3>
                <div className="flex items-center justify-between">
                  <p className="text-5xl font-bold">{feedback.length}</p>
                  <span className="text-4xl">💬</span>
                </div>
                <p className="text-blue-100 text-sm mt-2">From resolved complaints</p>
              </div>

              {/* Satisfaction Rate */}
              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
                <h3 className="text-lg font-semibold mb-2 opacity-90">Satisfaction Rate</h3>
                <div className="flex items-center justify-between">
                  <p className="text-5xl font-bold">
                    {feedback.length > 0
                      ? Math.round((feedback.filter((f) => f.feedback.rating >= 4).length / feedback.length) * 100)
                      : 0}%
                  </p>
                  <span className="text-4xl">✅</span>
                </div>
                <p className="text-green-100 text-sm mt-2">4+ star ratings</p>
              </div>
            </div>

            {/* Rating Distribution */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Rating Distribution</h2>
              <div className="space-y-3">
                {ratingDistribution.map(({ rating, count }) => {
                  const percentage = feedback.length > 0 ? (count / feedback.length) * 100 : 0;
                  return (
                    <div key={rating} className="flex items-center gap-4">
                      <div className="flex items-center gap-1 w-20">
                        <span className="font-medium text-gray-900">{rating}</span>
                        <span className="text-yellow-400">★</span>
                      </div>
                      <div className="flex-1 h-4 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="w-16 text-right text-sm text-gray-600">
                        {count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Filter */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Rating
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilterRating('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    filterRating === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  All Ratings
                </button>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => setFilterRating(rating.toString())}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      filterRating === rating.toString()
                        ? 'bg-yellow-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {rating} ⭐
                  </button>
                ))}
              </div>
            </div>

            {/* Feedback List */}
            <div className="space-y-4">
              {filteredFeedback.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
                  <p className="text-gray-600">No feedback found for selected rating</p>
                </div>
              ) : (
                filteredFeedback.map((item) => (
                  <div
                    key={item.complaintId}
                    className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                          <span>👤 {item.student?.name}</span>
                          <span>📁 {item.category}</span>
                          <span>
                            ✅ Resolved on{' '}
                            {new Date(item.resolvedAt).toLocaleDateString()}
                          </span>
                          {item.assignedTo && (
                            <span>👷 Handled by {item.assignedTo.name}</span>
                          )}
                        </div>
                        <StarRating rating={item.feedback.rating} />
                      </div>
                    </div>

                    {item.feedback.comment && (
                      <div className="bg-gray-50 rounded-lg p-4 mt-4">
                        <p className="text-gray-700 italic">"{item.feedback.comment}"</p>
                      </div>
                    )}

                    <div className="mt-3 text-xs text-gray-500">
                      Submitted on{' '}
                      {new Date(item.feedback.submittedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ViewFeedback;