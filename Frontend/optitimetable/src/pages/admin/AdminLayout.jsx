import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { FaFileUpload, FaFileExport, FaRegCalendarAlt, FaSignOutAlt, FaChartPie, FaChalkboardTeacher, FaFileAlt, FaShieldAlt } from "react-icons/fa";

const adminLinks = [
    { name: "Dashboard", path: "/admin/dashboard", icon: <FaChartPie className="text-blue-500" /> },
    { name: "File Management", path: "/admin/files", icon: <FaFileUpload className="text-green-500" /> },
    { name: "Generate Timetable", path: "/admin/generate", icon: <FaRegCalendarAlt className="text-purple-500" /> },
    { name: "Professor View", path: "/admin/professor", icon: <FaChalkboardTeacher className="text-orange-500" /> },
    { name: "Class View", path: "/admin/division", icon: <FaFileAlt className="text-red-500" /> },
    { name: "Lab Utilization", path: "/admin/labs", icon: <FaShieldAlt className="text-indigo-500" /> },
];

export default function AdminLayout() {
    const location = useLocation();
    const [uploadedFiles, setUploadedFiles] = useState({});

    return (
        <div className="flex min-h-screen bg-gray-50/50 print:bg-white print:min-h-0">
            {/* Sidebar - Hidden on Print */}
            <aside className="w-72 bg-white border-r border-gray-100 hidden md:block print:hidden">
                <div className="p-8">
                    <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-8">Admin Panel</p>
                    <nav className="space-y-4">
                        {adminLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`flex items-center gap-4 px-6 py-4 rounded-2xl font-bold transition-all uppercase tracking-widest text-xs ${location.pathname === link.path
                                    ? "bg-[#1e3a8a] text-white shadow-xl shadow-[#1e3a8a]/20"
                                    : "text-gray-400 hover:bg-gray-50 hover:text-[#1e3a8a]"
                                    }`}
                            >
                                <span className="text-lg">{link.icon}</span>
                                {link.name}
                            </Link>
                        ))}
                    </nav>
                </div>

                <div className="mt-20 p-8 border-t border-gray-50">
                    <Link
                        to="/login"
                        className="flex items-center gap-4 px-6 py-4 rounded-2xl font-bold text-red-400 hover:bg-red-50 transition-all uppercase tracking-widest text-xs"
                    >
                        <FaSignOutAlt className="text-lg" /> Logout
                    </Link>
                </div>
            </aside>

            {/* Main Content - Expanded on Print */}
            <main className="flex-1 p-8 md:p-12 overflow-y-auto print:p-0 print:overflow-visible print:bg-white">
                <div className="max-w-6xl mx-auto print:max-w-none">
                    <Outlet context={{ uploadedFiles, setUploadedFiles }} />
                </div>
            </main>
        </div>
    );
}
