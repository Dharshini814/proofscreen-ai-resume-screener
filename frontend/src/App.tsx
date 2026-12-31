import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import { NewScreeningPage } from './pages/NewScreeningPage';
import { RankingPage } from './pages/RankingPage';
import { ResultPage } from './pages/ResultPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">
        The page you are looking for does not exist or may have been removed.
      </p>
      <Link
        to="/screen"
        className="brand-gradient-bg mt-6 inline-flex rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
      >
        Go to New Screening
      </Link>
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/screen" element={<NewScreeningPage />} />
            <Route path="/screenings/:id" element={<ResultPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/ranking" element={<RankingPage />} />
            <Route path="/jobs/:jobId/ranking" element={<Navigate to="/ranking" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
