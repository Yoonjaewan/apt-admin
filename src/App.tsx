import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import ProtectedRoute from './components/auth/ProtectedRoute'
import AdminLayout from './components/layout/AdminLayout'
import LoginPage from './pages/LoginPage'
import UnauthorizedPage from './pages/UnauthorizedPage'
import DashboardPage from './pages/DashboardPage'
import ComplaintListPage from './pages/ComplaintListPage'
import ComplaintFormPage from './pages/ComplaintFormPage'
import ComplaintDetailPage from './pages/ComplaintDetailPage'
import ComplaintEditPage from './pages/ComplaintEditPage'
import MeetingListPage from './pages/MeetingListPage'
import MeetingFormPage from './pages/MeetingFormPage'
import MeetingDetailPage from './pages/MeetingDetailPage'
import MeetingEditPage from './pages/MeetingEditPage'
import DecisionListPage from './pages/DecisionListPage'
import DecisionFormPage from './pages/DecisionFormPage'
import DecisionDetailPage from './pages/DecisionDetailPage'
import DecisionEditPage from './pages/DecisionEditPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />

            <Route path="/complaints" element={<ComplaintListPage />} />
            <Route path="/complaints/new" element={<ComplaintFormPage />} />
            <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
            <Route path="/complaints/:id/edit" element={<ComplaintEditPage />} />

            <Route path="/meetings" element={<MeetingListPage />} />
            <Route path="/meetings/new" element={<MeetingFormPage />} />
            <Route path="/meetings/:id" element={<MeetingDetailPage />} />
            <Route path="/meetings/:id/edit" element={<MeetingEditPage />} />

            <Route path="/decisions" element={<DecisionListPage />} />
            <Route path="/decisions/new" element={<DecisionFormPage />} />
            <Route path="/decisions/:id" element={<DecisionDetailPage />} />
            <Route path="/decisions/:id/edit" element={<DecisionEditPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App