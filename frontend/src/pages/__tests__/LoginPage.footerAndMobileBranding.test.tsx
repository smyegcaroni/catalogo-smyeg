/**
 * /login sits outside AppLayout, so it renders its own site footer, and the
 * desktop brand panel (logo/headline/features) is `hidden` entirely below
 * 880px, so a phone visitor needs the mobile branding to avoid a bare,
 * unbranded password form. The wordmark must not Link to="/", which with
 * landing_first on bounces straight back to /login for a signed-out visitor —
 * a dead click.
 */
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useAuthStore } from '@/stores/auth-store';
import { useBranding } from '@/hooks/use-settings';

vi.mock('sonner', () => ({
  toast: { error: vi.fn(), info: vi.fn(), success: vi.fn(), warning: vi.fn() },
}));

vi.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    login: vi.fn(),
    logout: vi.fn(),
    token: null,
    user: null,
    isAdmin: false,
    isEditor: false,
  }),
}));

const mockGetAuthConfig = vi.fn();
const mockGetOAuthProviders = vi.fn();
vi.mock('@/api/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/api/auth')>();
  return {
    ...actual,
    getAuthConfig: () => mockGetAuthConfig(),
    getOAuthProviders: () => mockGetOAuthProviders(),
  };
});

vi.mock('@/hooks/use-settings', () => ({
  useBranding: vi.fn(),
}));
const mockedUseBranding = vi.mocked(useBranding);

// Import after mocks.
import { LoginPage } from '../LoginPage';

function makeWrapper(homeContent: React.ReactNode = <div>HOME</div>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={children} />
              <Route path="/" element={homeContent} />
            </Routes>
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>
    );
  }
  return { Wrapper };
}

describe('LoginPage footer and mobile branding (#1852)', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, refreshToken: null, expiresAt: null, user: null });
    vi.clearAllMocks();
    mockGetAuthConfig.mockResolvedValue({
      registration_enabled: false,
      password_login_enabled: true,
    });
    mockGetOAuthProviders.mockResolvedValue([]);
    mockedUseBranding.mockReturnValue({
      data: { show_badge: true, privacy_url: null },
    } as ReturnType<typeof useBranding>);
  });

  it('shows the Caroní project link and installed version on the login page', async () => {
    const { Wrapper } = makeWrapper();
    render(<LoginPage />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    });

    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByRole('link', {
      name: 'Catálogo de Datos Geoespaciales | Proyecto Caroní',
    })).toHaveAttribute('href', 'https://caroni.org.ve');
    expect(footer.getByText(`v${__APP_VERSION__}`)).toBeInTheDocument();
  });

  it('adds a compact wordmark + one-line headline for narrow widths (no longer bare below 880px)', async () => {
    const { Wrapper } = makeWrapper();
    render(<LoginPage />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    });

    // The headline now renders twice: once in the desktop-only hero panel,
    // once in the new mobile-only compact block (each hidden at the other
    // width via CSS — jsdom does not evaluate media queries, so both are
    // present in the DOM; a regression that drops the mobile block back to
    // zero occurrences would fail this).
    expect(screen.getAllByText("One catalog for your organization's spatial data.")).toHaveLength(2);
  });

  it('routes the wordmark through the guest-browse escape hatch, not a bare Link to "/"', async () => {
    const { Wrapper } = makeWrapper(<div data-testid="home">HOME</div>);
    render(<LoginPage />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(screen.getByLabelText(/username/i)).toBeInTheDocument();
    });

    const wordmark = screen.getByRole('button', {
      name: 'Ministry of Popular Power for Ecosocialism',
    });
    await userEvent.click(wordmark);

    // A plain Link to="/" would also land on HOME in this test's stub route,
    // so the meaningful assertion is the marker LandingFirstGuard reads in
    // production to avoid bouncing the visitor straight back to /login.
    await waitFor(() => expect(screen.getByTestId('home')).toBeInTheDocument());
    expect(sessionStorage.getItem('gl-guest-browse')).toBe('true');
  });
});
