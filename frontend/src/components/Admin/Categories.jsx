import { useState, useEffect } from 'react';
import { getCategories, initializeCategories } from '../../services/api';
import Navbar from '../Shared/Navbar';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      setCategories(response.data.categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInitialize = async () => {
    if (!confirm('This will initialize default categories. Continue?')) return;

    setActionLoading(true);
    try {
      await initializeCategories();
      await fetchCategories();
      alert('Categories initialized successfully!');
    } catch (error) {
      console.error('Error initializing categories:', error);
      alert(error.response?.data?.message || 'Failed to initialize categories');
    } finally {
      setActionLoading(false);
    }
  };

  const getCategoryColor = (name) => {
    const colors = {
      Plumbing: 'from-blue-500 to-blue-600',
      Electrical: 'from-yellow-500 to-yellow-600',
      Carpentry: 'from-amber-500 to-amber-600',
      Cleaning: 'from-green-500 to-green-600',
      Other: 'from-gray-500 to-gray-600',
    };
    return colors[name] || 'from-gray-500 to-gray-600';
  };

  const getCategoryIcon = (name) => {
    const icons = {
      Plumbing: '🚰',
      Electrical: '💡',
      Carpentry: '🪛',
      Cleaning: '🧹',
      Other: '🔧',
    };
    return icons[name] || '📁';
  };

  const totalComplaints = categories.reduce((sum, cat) => sum + cat.complaintCount, 0);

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
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Complaint Categories</h1>
            <p className="text-gray-600 mt-2">
              View complaint distribution across different categories
            </p>
          </div>
          {categories.length === 0 && (
            <button
              onClick={handleInitialize}
              disabled={actionLoading}
              className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all disabled:opacity-50"
            >
              Initialize Categories
            </button>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
            <span className="text-6xl mb-4 block">📁</span>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Categories Found</h3>
            <p className="text-gray-600 mb-6">
              Initialize default categories to start tracking complaints
            </p>
          </div>
        ) : (
          <>
            {/* Summary Card */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-8 text-white mb-8">
              <div className="grid md:grid-cols-3 gap-8">
                <div>
                  <p className="text-blue-100 mb-2">Total Categories</p>
                  <p className="text-4xl font-bold">{categories.length}</p>
                </div>
                <div>
                  <p className="text-blue-100 mb-2">Total Complaints</p>
                  <p className="text-4xl font-bold">{totalComplaints}</p>
                </div>
                <div>
                  <p className="text-blue-100 mb-2">Average per Category</p>
                  <p className="text-4xl font-bold">
                    {categories.length > 0 ? Math.round(totalComplaints / categories.length) : 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Categories Grid */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {categories
                .sort((a, b) => b.complaintCount - a.complaintCount)
                .map((category) => {
                  const percentage = totalComplaints > 0 
                    ? ((category.complaintCount / totalComplaints) * 100).toFixed(1)
                    : 0;

                  return (
                    <div
                      key={category._id}
                      className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-lg transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div
                          className={`w-14 h-14 bg-gradient-to-br ${getCategoryColor(
                            category.name
                          )} rounded-xl flex items-center justify-center`}
                        >
                          <span className="text-3xl">{getCategoryIcon(category.name)}</span>
                        </div>
                        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-bold">
                          {category.complaintCount}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 mb-2">{category.name}</h3>
                      
                      {category.description && (
                        <p className="text-sm text-gray-600 mb-4">{category.description}</p>
                      )}

                      {/* Progress Bar */}
                      <div className="mb-2">
                        <div className="flex items-center justify-between text-sm mb-2">
                          <span className="text-gray-600">Percentage</span>
                          <span className="font-semibold text-gray-900">{percentage}%</span>
                        </div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-gradient-to-r ${getCategoryColor(category.name)} transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            category.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mr-2 ${
                              category.isActive ? 'bg-green-500' : 'bg-gray-500'
                            }`}
                          ></span>
                          {category.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Insights */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Category Insights</h2>
              
              <div className="space-y-4">
                {categories.length > 0 && (
                  <>
                    <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="font-semibold text-gray-900">Most Common Category</p>
                        <p className="text-sm text-gray-600">
                          Category with highest complaints
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-blue-600">
                          {categories.sort((a, b) => b.complaintCount - a.complaintCount)[0].name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {categories.sort((a, b) => b.complaintCount - a.complaintCount)[0].complaintCount} complaints
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                      <div>
                        <p className="font-semibold text-gray-900">Least Common Category</p>
                        <p className="text-sm text-gray-600">
                          Category with lowest complaints
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold text-green-600">
                          {categories.sort((a, b) => a.complaintCount - b.complaintCount)[0].name}
                        </p>
                        <p className="text-sm text-gray-600">
                          {categories.sort((a, b) => a.complaintCount - b.complaintCount)[0].complaintCount} complaints
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Categories;