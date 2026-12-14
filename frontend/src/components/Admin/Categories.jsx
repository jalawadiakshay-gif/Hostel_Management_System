import { useState, useEffect } from 'react';
import { getCategories, initializeCategories } from '../../services/api';
import Navbar from '../Shared/Navbar';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);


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

  useEffect(() => {
    fetchCategories();
  }, []);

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
      Plumbing: 'bg-blue-100 text-blue-600',
      Electrical: 'bg-yellow-100 text-yellow-600',
      Carpentry: 'bg-amber-100 text-amber-600',
      Cleaning: 'bg-green-100 text-green-600',
      Other: 'bg-gray-100 text-gray-600',
    };
    return colors[name] || 'bg-gray-100 text-gray-600';
  };

  const getCategoryIcon = (name) => {
    switch (name) {
      case 'Plumbing':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
        );
      case 'Electrical':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case 'Carpentry':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        );
      case 'Cleaning':
        return (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
        ); // Using similar icon for now, can be replaced
      default:
        return (
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        );
    }
  };

  const totalComplaints = categories.reduce((sum, cat) => sum + cat.complaintCount, 0);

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
              className="px-6 py-3 bg-kle-red text-white rounded-md font-semibold hover:bg-red-700 transition-all disabled:opacity-50 shadow-sm"
            >
              Initialize Categories
            </button>
          )}
        </div>

        {categories.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-300 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Categories Found</h3>
            <p className="text-gray-600 mb-6">
              Initialize default categories to start tracking complaints
            </p>
          </div>
        ) : (
          <>
            {/* Summary Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-8 mb-8">
              <div className="grid md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-gray-100">
                <div className="text-center md:text-left px-4">
                  <p className="text-sm font-medium text-gray-500 mb-1">Total Categories</p>
                  <p className="text-3xl font-bold text-gray-900">{categories.length}</p>
                </div>
                <div className="text-center md:text-left px-4">
                  <p className="text-sm font-medium text-gray-500 mb-1">Total Complaints</p>
                  <p className="text-3xl font-bold text-gray-900">{totalComplaints}</p>
                </div>
                <div className="text-center md:text-left px-4">
                  <p className="text-sm font-medium text-gray-500 mb-1">Avg per Category</p>
                  <p className="text-3xl font-bold text-gray-900">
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
                      className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div
                          className={`w-14 h-14 ${getCategoryColor(
                            category.name
                          )} rounded-lg flex items-center justify-center`}
                        >
                          {getCategoryIcon(category.name)}
                        </div>
                        <span className="px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full text-xs font-bold border border-gray-200">
                          {category.complaintCount}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 mb-2">{category.name}</h3>

                      {category.description && (
                        <p className="text-sm text-gray-600 mb-4 h-10 overflow-hidden text-ellipsis">{category.description}</p>
                      )}

                      {/* Progress Bar */}
                      <div className="mb-2">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className="text-gray-500 font-medium">Distribution</span>
                          <span className="font-semibold text-gray-900">{percentage}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-kle-red transition-all duration-500`}
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className="mt-4 pt-4 border-t border-gray-50 flex justify-between items-center">
                        <span className="text-xs text-gray-400 font-mono">ID: {category._id.slice(-6)}</span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${category.isActive
                              ? 'bg-green-50 text-green-700 border border-green-200'
                              : 'bg-gray-50 text-gray-600 border border-gray-200'
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full mr-1.5 ${category.isActive ? 'bg-green-500' : 'bg-gray-400'
                              }`}
                          ></span>
                          {category.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Categories;