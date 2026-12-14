// A message to show the user for a failed API request.
export const getApiErrorMessage = (error, fallback) => {
  const serverMessage = error.response?.data?.message;
  if (serverMessage) return serverMessage;

  if (!error.response || error.code === 'ERR_NETWORK') {
    return import.meta.env.DEV
      ? 'Cannot reach the backend API on port 5000. Start the backend and check its Firebase settings.'
      : 'Cannot reach the server. Check your internet connection and try again.';
  }

  if (error.response.status >= 500) {
    return import.meta.env.DEV
      ? 'The backend API did not complete this request. Make sure it is running, then check the Firebase and SMTP settings in backend/.env.'
      : 'Something went wrong on the server. Please try again in a few minutes.';
  }

  return fallback;
};
