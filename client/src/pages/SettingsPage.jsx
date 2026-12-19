import { useState } from 'react';
import { ShieldCheck, KeyRound, User as UserIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatDateTime } from '../utils/format';

export function SettingsPage() {
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    title: user?.title || '',
    team: user?.team || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', profile);
      setUser(data.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Settings"
        description="Manage your OpsPilot profile, account password, and review role permissions."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Profile form */}
          <form onSubmit={handleProfileSubmit} className="ops-card space-y-4 p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
              <UserIcon className="h-4 w-4 text-neutral-400" />
              Profile information
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="ops-label">
                  Full name
                </label>
                <input
                  id="set-name"
                  required
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="ops-input"
                />
              </div>
              <div>
                <label htmlFor="set-email" className="ops-label">
                  Email (read-only)
                </label>
                <input id="set-email" disabled value={user?.email || ''} className="ops-input" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-title" className="ops-label">
                  Title
                </label>
                <input
                  id="set-title"
                  value={profile.title}
                  onChange={(e) => setProfile((p) => ({ ...p, title: e.target.value }))}
                  className="ops-input"
                />
              </div>
              <div>
                <label htmlFor="set-team" className="ops-label">
                  Team
                </label>
                <input
                  id="set-team"
                  value={profile.team}
                  onChange={(e) => setProfile((p) => ({ ...p, team: e.target.value }))}
                  className="ops-input"
                />
              </div>
            </div>
            <div className="flex justify-end border-t border-line-subtle pt-4">
              <Button type="submit" size="sm" loading={savingProfile}>
                Save profile
              </Button>
            </div>
          </form>

          {/* Password form */}
          <form onSubmit={handlePasswordSubmit} className="ops-card space-y-4 p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
              <KeyRound className="h-4 w-4 text-neutral-400" />
              Change password
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="cur-pw" className="ops-label">
                  Current password
                </label>
                <input
                  id="cur-pw"
                  type="password"
                  required
                  value={passwords.currentPassword}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  className="ops-input"
                />
              </div>
              <div>
                <label htmlFor="new-pw" className="ops-label">
                  New password
                </label>
                <input
                  id="new-pw"
                  type="password"
                  required
                  minLength={8}
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  placeholder="Min 8 chars, letter & number"
                  className="ops-input"
                />
              </div>
            </div>
            <div className="flex justify-end border-t border-line-subtle pt-4">
              <Button type="submit" size="sm" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </div>

        {/* Security summary */}
        <div className="space-y-4">
          <div className="ops-card space-y-3 p-5 text-xs">
            <div className="flex items-center gap-2 font-semibold text-ink-primary">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Access & session
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Assigned role</span>
              <StatusBadge value={user?.role} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Session storage</span>
              <span className="font-mono text-[11px] text-ink-primary">HttpOnly JWT cookie</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">Last login</span>
              <span className="text-ink-secondary tabular-nums">
                {formatDateTime(user?.lastLoginAt)}
              </span>
            </div>
            <div className="border-t border-line-subtle pt-3 leading-relaxed text-ink-muted">
              {user?.role === 'Admin' &&
                'Admins have full CRUD across services, deployments, incidents, runbooks, audit logs, and ownership assignment.'}
              {user?.role === 'Engineer' &&
                'Engineers can create resources, edit or delete items they own, manage deployments, triage incidents, and ingest events.'}
              {user?.role === 'Viewer' &&
                'Viewers have read-only operational visibility across services, deployments, incidents, events, and runbooks.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
