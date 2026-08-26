import { Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import AppLayout from './components/layout/AppLayout';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import GraphExplorer from './pages/GraphExplorer';
import CasesList from './pages/CasesList';
import CaseDetail from './pages/CaseDetail';
import Agents from './pages/Agents';
import Remediation from './pages/Remediation';
import ReviewQueue from './pages/ReviewQueue';
import Appeals from './pages/Appeals';
import Fairness from './pages/Fairness';
import Compliance from './pages/Compliance';
import DataSources from './pages/DataSources';
import Simulation from './pages/Simulation';
import AuditLog from './pages/AuditLog';
import Architecture from './pages/Architecture';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/graph" element={<GraphExplorer />} />
            <Route path="/investigations" element={<CasesList />} />
            <Route path="/investigations/:id" element={<CaseDetail />} />
            <Route path="/investigations/:id/evidence" element={<CaseDetail initialTab="evidence" />} />
            <Route path="/review" element={<ReviewQueue />} />
            <Route path="/appeals" element={<Appeals />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/data" element={<DataSources />} />
            <Route path="/simulation" element={<Simulation />} />
            <Route path="/remediation" element={<Remediation />} />
            <Route path="/fairness" element={<Fairness />} />
            <Route path="/compliance" element={<Compliance />} />
            <Route path="/audit" element={<AuditLog />} />
            <Route path="/architecture" element={<Architecture />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ToastProvider>
    </ThemeProvider>
  );
}
