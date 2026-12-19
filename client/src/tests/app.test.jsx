import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import api from '../services/api';
import { AuthProvider } from '../context/AuthContext';
import { EnvironmentProvider } from '../context/EnvironmentContext';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ServiceFormModal } from '../components/services/ServiceFormModal';

vi.mock('../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: { response: { use: vi.fn() } },
  },
  setUnauthorizedHandler: vi.fn(),
}));

const MOCK_USER = {
  _id: '507f1f77bcf86cd799439011',
  name: 'Maya Lin',
  email: 'maya@opspilot.local',
  role: 'Engineer',
};

function renderWithProviders(ui, { initialEntries = ['/'] } = {}) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <EnvironmentProvider>{ui}</EnvironmentProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('OpsPilot Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects unauthenticated users from protected route to login page', async () => {
    api.get.mockRejectedValueOnce(new Error('Authentication required'));

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login Screen</div>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <div>Private Dashboard</div>
            </ProtectedRoute>
          }
        />
      </Routes>,
      { initialEntries: ['/dashboard'] }
    );

    await waitFor(() => {
      expect(screen.getByText('Login Screen')).toBeInTheDocument();
    });
  });

  it('renders login form, submits credentials, and displays error on failure', async () => {
    const user = userEvent.setup();
    api.get.mockRejectedValueOnce(new Error('Not logged in'));
    api.post.mockRejectedValueOnce(new Error('Invalid email or password.'));

    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      { initialEntries: ['/login'] }
    );

    await user.type(screen.getByLabelText(/work email/i), 'wrong@opspilot.local');
    await user.type(screen.getByLabelText(/password/i), 'badpass123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });
    expect(api.post).toHaveBeenCalledWith('/auth/login', {
      email: 'wrong@opspilot.local',
      password: 'badpass123',
    });
  });

  it('renders Dashboard KPIs and explicit simulated telemetry disclaimer from backend data', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { user: MOCK_USER } } });
      }
      if (url === '/dashboard/overview') {
        return Promise.resolve({
          data: {
            data: {
              kpis: {
                totalServices: 5,
                healthyServices: 3,
                degradedServices: 1,
                downServices: 1,
                activeIncidents: 2,
                totalDeployments: 10,
              },
              services: [
                {
                  _id: 'svc1',
                  name: 'auth-gateway',
                  environment: 'Production',
                  status: 'Healthy',
                  owner: { name: 'Maya Lin' },
                },
              ],
              recentDeployments: [],
              recentIncidents: [],
              recentEvents: [],
            },
          },
        });
      }
      if (url === '/dashboard/metrics') {
        return Promise.resolve({
          data: {
            data: {
              series: [
                {
                  label: '10:00',
                  cpuPercent: 45,
                  memoryPercent: 60,
                  responseTimeMs: 140,
                  availabilityPercent: 99.9,
                },
              ],
              isSimulated: true,
              disclaimer: 'Simulated demo telemetry persisted in MongoDB.',
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Maya/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Total services')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Service reliability')).toBeInTheDocument();
    expect(screen.getByText(/Simulated Telemetry/i)).toBeInTheDocument();
  });

  it('displays error banner when dashboard overview request fails', async () => {
    api.get.mockImplementation((url) => {
      if (url === '/auth/me') {
        return Promise.resolve({ data: { data: { user: MOCK_USER } } });
      }
      return Promise.reject(new Error('Database connection unavailable'));
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Database connection unavailable');
    });
  });

  it('submits structured service data from ServiceFormModal', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <ServiceFormModal
        open={true}
        onClose={vi.fn()}
        onSubmit={onSubmit}
        isAdmin={false}
      />
    );

    await user.type(screen.getByLabelText(/service name/i), 'orders-api');
    await user.type(screen.getByLabelText(/description/i), 'Handles order lifecycle');
    await user.type(screen.getByLabelText(/tags/i), 'orders, core');
    await user.click(screen.getByRole('button', { name: /register service/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'orders-api',
        description: 'Handles order lifecycle',
        environment: 'Production',
        status: 'Healthy',
        tags: ['orders', 'core'],
      })
    );
  });
});
