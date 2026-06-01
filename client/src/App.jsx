import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import AdminHistory from './pages/AdminHistory';
import EmployeeDashboard from './pages/EmployeeDashboard';
import Issues from './pages/Issues';
import PendingProjects from './pages/PendingProjects';
import CompletedProjects from './pages/CompletedProjects';
import TotalProjects from './pages/TotalProjects';
import ProjectDetails from './pages/ProjectDetails';
import ProtectedRoute from './components/ProtectedRoute';

const App = () => {
  return (
    <Routes>
      <Route path='/' element={<Landing />} />
      <Route path='/login' element={<Login />} />
      <Route path='/register' element={<Register />} />
      <Route path='/admin-dashboard' element={
        <ProtectedRoute allowedRoles={['admin', 'manager']}>
          <AdminDashboard />
        </ProtectedRoute>
      } />
      <Route path='/admin-history' element={
        <ProtectedRoute allowedRoles={['admin', 'manager']}>
          <AdminHistory />
        </ProtectedRoute>
      } />
      <Route path='/employee-dashboard' element={
        <ProtectedRoute allowedRoles={['employee']}>
          <EmployeeDashboard />
        </ProtectedRoute>
      } />
      <Route path='/issues' element={
        <ProtectedRoute allowedRoles={['admin', 'manager', 'employee']}>
          <Issues />
        </ProtectedRoute>
      } />
      <Route path='/pending' element={
        <ProtectedRoute allowedRoles={['admin', 'manager']}>
          <PendingProjects />
        </ProtectedRoute>
      } />
      <Route path='/total-projects' element={
        <ProtectedRoute allowedRoles={['admin', 'manager']}>
          <TotalProjects />
        </ProtectedRoute>
      } />
      <Route path='/completed' element={
        <ProtectedRoute allowedRoles={['admin', 'manager']}>
          <CompletedProjects />
        </ProtectedRoute>
      } />
      <Route path='/project/:id' element={
        <ProtectedRoute>
          <ProjectDetails />
        </ProtectedRoute>
      } />
    </Routes>
  );
}

export default App;