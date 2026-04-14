import { BrowserRouter as Router, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { TimetableProvider } from "./context/TimetableContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Login from "./pages/Login";
import DepartmentsPage from "./pages/DepartmentsPage";
import FacultyPage from "./pages/FacultyPage";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import FileManagement from "./pages/admin/FileManagement";
import TimetableGenerator from "./pages/admin/TimetableGenerator";
import ProfessorView from "./pages/admin/ProfessorView";
import DivisionView from "./pages/admin/DivisionView";
import LabUtilization from "./pages/admin/LabUtilization";

const PublicLayout = () => (
    <>
        <Navbar />
        <main className="flex-grow">
            <Outlet />
        </main>
        <Footer />
    </>
);

import { Toaster } from "react-hot-toast";

export default function App() {
    return (
        <Router>
            <AuthProvider>
                <TimetableProvider>
                    <div className="w-full flex-col bg-white overflow-x-hidden min-h-screen font-sans">
                        <Toaster position="top-right" />
                        <Routes>
                            {/* Public Routes */}
                            <Route element={<PublicLayout />}>
                                <Route path="/" element={<Home />} />
                                <Route path="/login" element={<Login />} />
                                <Route path="/departments" element={<DepartmentsPage />} />
                                <Route path="/faculty" element={<FacultyPage />} />
                            </Route>

                            {/* Admin Protected Routes */}
                            <Route
                                path="/admin"
                                element={
                                    <ProtectedRoute>
                                        <AdminLayout />
                                    </ProtectedRoute>
                                }
                            >
                                <Route index element={<AdminDashboard />} />
                                <Route path="dashboard" element={<AdminDashboard />} />
                                <Route path="files" element={<FileManagement />} />
                                <Route path="generate" element={<TimetableGenerator />} />
                                <Route path="professor" element={<ProfessorView />} />
                                <Route path="division" element={<DivisionView />} />
                                <Route path="labs" element={<LabUtilization />} />
                            </Route>

                            {/* Catch-all redirect to Home */}
                            <Route path="*" element={<Home />} />
                        </Routes>
                    </div>
                </TimetableProvider>
            </AuthProvider>
        </Router>
    );
}
