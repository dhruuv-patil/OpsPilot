import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { BrandMark } from '../components/common/BrandMark';
import { Button } from '../components/common/Button';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    title: '',
    team: 'Platform Operations',
    role: 'Engineer',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      toast.success('Account created');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ops-grid-bg flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#0A0A0A] p-7">
        <div className="mb-6 flex items-center gap-2.5">
          <BrandMark size={30} />
          <div>
            <p className="text-sm font-semibold text-white">OpsPilot</p>
            <p className="text-[11px] text-neutral-500">Your Cloud Operations Command Center</p>
          </div>
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-white">Create your account</h1>
        <p className="mt-1 text-xs text-neutral-400">
          Public signup supports Engineer and Viewer roles.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-400"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="name" className="ops-label">
              Full name
            </label>
            <input
              id="name"
              required
              minLength={2}
              value={form.name}
              onChange={handleChange('name')}
              placeholder="Alex Rivera"
              className="ops-input"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="ops-label">
              Email address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={form.email}
              onChange={handleChange('email')}
              placeholder="alex@company.com"
              className="ops-input"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="ops-label">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={handleChange('password')}
              placeholder="Min 8 chars, include letter & number"
              className="ops-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="title" className="ops-label">
                Job title
              </label>
              <input
                id="title"
                value={form.title}
                onChange={handleChange('title')}
                placeholder="DevOps Engineer"
                className="ops-input"
              />
            </div>

            <div>
              <label htmlFor="role" className="ops-label">
                Role
              </label>
              <select
                id="role"
                value={form.role}
                onChange={handleChange('role')}
                className="ops-input"
              >
                <option value="Engineer">Engineer</option>
                <option value="Viewer">Viewer (Read-only)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="team" className="ops-label">
              Team
            </label>
            <input
              id="team"
              value={form.team}
              onChange={handleChange('team')}
              placeholder="Platform Operations"
              className="ops-input"
            />
          </div>

          <Button type="submit" loading={submitting} className="w-full" size="lg">
            Create account
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-neutral-500">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-white hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
