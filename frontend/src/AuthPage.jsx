import React, { useState, useCallback, memo } from 'react';
import { authUtils } from './utils/auth';

// University codes constant (moved outside component for better performance)
const UNIVERSITY_CODES = {
  'ADM001': 'admin', 'ADMIN': 'admin',
  'FAC001': 'faculty', 'FAC002': 'faculty',
  'STU001': 'student', 'STU002': 'student', 'DEMO': 'student'
};

const AuthPage = memo(({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [uniCode, setUniCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const resetForm = useCallback(() => {
    setEmail('');
    setPassword('');
    setUniCode('');
  }, []);

  const getUserTypeFromUniCode = useCallback((code) => {
    const key = (code || '').trim().toUpperCase();
    return UNIVERSITY_CODES[key] || 'student';
  }, []);

  const validateSignup = useCallback(() => {
    if (!email || !password || !uniCode) {
      setError('All fields are required');
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return false;
    }
    return true;
  }, [email, password, uniCode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));

      if (isLogin) {
        // IMPORTANT: await async auth call so errors are caught and you get the resolved user
        const user = await authUtils.signIn(email, password);
        if (!user) throw new Error('Invalid credentials');
        onLogin(user);
      } else {
        if (!validateSignup()) return;
        const userType = getUserTypeFromUniCode(uniCode);
        const user = await authUtils.signUp(email, password, { 
          universityCode: uniCode,
          userType,
          firstName: 'User',
          lastName: 'Demo'
        });
        if (!user) throw new Error('Failed to create account');
        setIsLogin(true);
        resetForm();
        alert('Account created successfully! Please login.');
      }
    } catch (err) {
      setError(err?.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = useCallback((e) => {
    if (e && e.preventDefault) e.preventDefault();
    setIsLogin(prev => !prev);
    setError('');
    resetForm();
  }, [resetForm]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="flex flex-col md:flex-row bg-white rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden">
        {/* Left Side: Auth Form */}
        <div className="w-full md:w-1/2 p-12 flex flex-col justify-center">
          <h1 className="text-3xl font-bold text-gray-800">UniSpider</h1>
          <p className="text-sm text-gray-500 mt-2">
            {isLogin ? (
              <>Don't have an account?{' '}
                <button
                  type="button"
                  onClick={switchMode}
                  className="text-blue-600 hover:underline"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>Already have an account?{' '}
                <button
                  type="button"
                  onClick={switchMode}
                  className="text-blue-600 hover:underline"
                >
                  Sign In
                </button>
              </>
            )}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
            {error && (
              <div role="alert" aria-live="assertive" className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email:
              </label>
              <input
                name="email"
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="enter your email"
                className="mt-1 block w-full rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 bg-gray-100 py-2 px-3"
                required
                aria-required="true"
              />
            </div>

            {!isLogin && (
              <div>
                <label htmlFor="uniCode" className="block text-sm font-medium text-gray-700">
                  University Code:
                </label>
                <input
                  name="uniCode"
                  type="text"
                  id="uniCode"
                  value={uniCode}
                  onChange={(e) => setUniCode(e.target.value)}
                  placeholder="enter your university code"
                  className="mt-1 block w-full rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 bg-gray-100 py-2 px-3"
                  required
                  aria-required={!isLogin}
                />
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password:
              </label>
              <div className="mt-1 relative">
                <input
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="enter your password"
                  className="block w-full rounded-md shadow-sm border-none focus:outline-none focus:ring-1 focus:ring-blue-500 bg-gray-100 py-2 px-3 pr-10"
                  required
                  aria-required="true"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-sm"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 px-4 rounded-full text-white font-medium bg-gradient-to-r from-teal-500 to-blue-600 hover:from-teal-600 hover:to-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Please wait...' : (isLogin ? 'Login' : 'Sign Up')}
            </button>
          </form>

          {/* Demo Credentials Info */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-sm font-medium text-blue-800 mb-2">Demo Credentials:</h3>
            <div className="text-xs text-blue-700 space-y-1">
              <div><strong>Admin:</strong> admin@unispider.com / 123456</div>
              <div><strong>Faculty:</strong> faculty@unispider.com / 123456</div>
              <div><strong>Student:</strong> student@unispider.com / 123456</div>
            </div>
            <div className="mt-3 pt-3 border-t border-blue-200">
              <h4 className="text-sm font-medium text-blue-800 mb-2">Future University Codes:</h4>
              <div className="text-xs text-blue-700 space-y-1">
                <div><strong>Admin Codes:</strong> ADM001, ADMIN</div>
                <div><strong>Faculty Codes:</strong> FAC001, FAC002</div>
                <div><strong>Student Codes:</strong> STU001, STU002, DEMO</div>
                <div className="text-blue-600 italic">*Not active yet - for future implementation</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Welcome Message and Image */}
        <div className="hidden md:flex w-full md:w-1/2 relative">
          <img 
            src="https://thumbs.dreamstime.com/b/cluttered-functional-home-office-desk-stacks-papers-laptop-open-book-pens-plant-captured-under-warm-light-347178509.jpg" 
            alt="A cluttered functional home office desk with stacks of papers, laptop, open book, pens, and plant captured under warm light" 
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent opacity-70"></div>
          <div className="absolute bottom-8 left-8 text-white z-10">
            <h2 className="text-4xl font-bold">Welcome to our Portal</h2>
            <p className="mt-2 text-lg">Empowering you with time, tools and resources at your fingertips.</p>
          </div>
        </div>
      </div>
    </div>
  );
});

export default AuthPage;
