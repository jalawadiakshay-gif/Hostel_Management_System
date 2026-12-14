export const getApiErrorMessage = (error, fallback) => {
  const serverMessage = error.response?.data?.message;
  if (serverMessage) return serverMessage;

  if (!error.response || error.code === 'ERR_NETWORK') {
    return 'Cannot reach the backend API on port 5000. Start the backend and check its Firebase settings.';
  }

  if (error.response.status >= 500) {
    return 'The backend API did not complete this request. Make sure it is running, then check the Firebase and SMTP settings in backend/.env.';
  }

  return fallback;
};
