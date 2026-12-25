import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { WorkspaceProvider } from '@/src/context/WorkspaceContext';
import { AppLayout } from '@/src/components/layout/AppLayout';
import Dashboard from '@/src/pages/Dashboard';
import Candidates from '@/src/pages/Candidates';
import GenerateOffer from '@/src/pages/GenerateOffer';
import OfferLetters from '@/src/pages/OfferLetters';
import LetterTemplates from '@/src/pages/LetterTemplates';
import EmailTemplates from '@/src/pages/EmailTemplates';
import IncentivePolicies from '@/src/pages/IncentivePolicies';
import CompanySettings from '@/src/pages/CompanySettings';

export default function App() {
  return (
    <WorkspaceProvider>
      <BrowserRouter>
        <AppLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/candidates" element={<Candidates />} />
            <Route path="/generate-offer" element={<GenerateOffer />} />
            <Route path="/offer-letters" element={<OfferLetters />} />
            <Route path="/letter-templates" element={<LetterTemplates />} />
            <Route path="/email-templates" element={<EmailTemplates />} />
            <Route path="/incentive-policies" element={<IncentivePolicies />} />
            <Route path="/settings" element={<CompanySettings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
        <Toaster position="bottom-right" richColors closeButton />
      </BrowserRouter>
    </WorkspaceProvider>
  );
}
