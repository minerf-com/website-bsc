import { getUser } from './auth';

const me = () => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  if (!token) {
    throw new Error('No authentication token found');
  }
  return getUser(token);
};

export default {
  me,
}; 