import { FaUsers, FaBook, FaCalendarCheck, FaClock } from "react-icons/fa";

const stats = [
    { label: "Total Students", value: "1,280", icon: <FaUsers />, color: "bg-blue-500" },
    { label: "Active Faculty", value: "84", icon: <FaUsers />, color: "bg-purple-500" },
    { label: "Departments", value: "6", icon: <FaBook />, color: "bg-green-500" },
    { label: "Courses", value: "142", icon: <FaCalendarCheck />, color: "bg-orange-500" },
];

export default function AdminDashboard() {
    return (
        <div className="space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">System Overview</h1>
                    <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2">Welcome back, Admin</p>
                </div>
                <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-gray-100 shadow-sm">
                    <FaClock className="text-[#cba25d]" />
                    <span className="text-sm font-black text-gray-500 uppercase tracking-widest">
                        Last update: 2 mins ago
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {stats.map((stat, i) => (
                    <div key={i} className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl transition-all group overflow-hidden relative">
                        <div className={`absolute top-0 right-0 w-32 h-32 ${stat.color} opacity-5 -translate-y-16 translate-x-16 rounded-full group-hover:scale-150 transition-transform duration-700`}></div>
                        <div className={`${stat.color} w-14 h-14 rounded-2xl flex items-center justify-center text-white text-2xl mb-6 shadow-lg shadow-current/20`}>
                            {stat.icon}
                        </div>
                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1">{stat.label}</p>
                        <h3 className="text-3xl font-black text-gray-800 tracking-tight">{stat.value}</h3>
                    </div>
                ))}
            </div>

            <div className="bg-[#1e3a8a] rounded-[3rem] p-10 md:p-16 text-white overflow-hidden relative shadow-2xl shadow-[#1e3a8a]/20">
                <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48"></div>
                <div className="relative z-10 max-w-2xl space-y-8">
                    <h2 className="text-4xl md:text-5xl font-black leading-tight tracking-tight">Optimized Scheduling for Higher Education.</h2>
                    <p className="text-lg opacity-80 font-medium leading-relaxed">Our advanced algorithm recently processed 24 optimized timetable variants for the upcoming semester. You can review and generate the final schedule in the generator section.</p>
                    <div className="flex gap-4">
                        <div className="h-1 w-20 bg-[#cba25d] rounded-full"></div>
                    </div>
                </div>
            </div>
        </div>
    );
}
