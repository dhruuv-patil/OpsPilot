import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success('Signed in to OpsPilot');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ops-grid-bg flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="w-full max-w-[380px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandMark size={38} />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-white">
            Sign in to OpsPilot
          </h1>
          <p className="mt-1.5 text-sm text-neutral-400">
            Your cloud operations command center.
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.1] bg-[#0A0A0A] p-6">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="ops-label">
                Work email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="ops-input"
              />
            </div>

            <div>
              <label htmlFor="password" className="ops-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="ops-input"
              />
            </div>

            <Button type="submit" loading={submitting} className="w-full" size="lg">
              Sign in
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-neutral-500">
          Need an account?{' '}
          <Link to="/register" className="font-medium text-white hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
