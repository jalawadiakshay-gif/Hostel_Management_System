import { Component } from 'react';

// Shows a friendly page instead of a blank screen when a page crashes.
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Page error:', error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    // A page file from an older version of the site (replaced by a new deployment).
    const outdated = /dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(error?.message || '');

    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div role="alert" className="max-w-md w-full bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
          <h1 className="text-xl font-bold text-gray-900">
            {outdated ? 'A new version is available' : 'Something went wrong'}
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {outdated
              ? 'The portal was updated while this page was open. Reload to continue.'
              : 'This page could not be shown. Reload to try again; your data is safe.'}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-kle-red text-white rounded-md text-sm font-medium hover:bg-red-700"
            >
              Reload
            </button>
            <a href="/" className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-200">
              Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
