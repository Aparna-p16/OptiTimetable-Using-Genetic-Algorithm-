import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { FaShieldAlt, FaDoorOpen, FaUsers, FaChartLine, FaExclamationCircle } from "react-icons/fa";

export default function LabUtilization() {
    const [stats, setStats] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchStats();
    }, []);

    const fetchStats = async () => {
        setLoading(true);
        // 1. Fetch Active Solution
        const { data: sol } = await supabase
            .from('generated_solutions')
            .select('*')
            .eq('is_active', true)
            .single();

        if (!sol) {
            setLoading(false);
            return;
        }

        // 2. Fetch Lab Rooms
        const { data: labs } = await supabase
            .from('rooms')
            .select('*')
            .eq('Room_Type', 'Lab Room');

        // 3. Calculate Utilization
        const labStats = labs.map(lab => {
            const usage = sol.timetable_json.filter(item => item.Room_No === lab.Room_No);
            const totalSlots = 5 * 6; // 5 days * 6 non-break slots
            const usedSlots = usage.length;
            const pct = Math.round((usedSlots / totalSlots) * 100);

            return {
                ...lab,
                usedSlots,
                totalSlots,
                pct,
                status: pct > 80 ? "High" : pct > 40 ? "Optimal" : "Underused"
            };
        });

        setStats(labStats);
        setLoading(false);
    };

    if (loading) return <div className="p-20 text-center font-black animate-pulse uppercase tracking-widest">Calculating Lab Metrics...</div>;

    if (stats.length === 0) return (
        <div className="p-20 text-center space-y-4">
            <FaExclamationCircle className="text-4xl text-gray-300 mx-auto" />
            <h2 className="text-2xl font-black text-gray-400">No Lab Data Available</h2>
            <p className="text-sm font-bold text-gray-300 uppercase">Ensure rooms are marked as 'Lab Room' and a solution is active.</p>
        </div>
    );

    return (
        <div className="space-y-12 pb-20">
            <div>
                <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">Lab Utilization</h1>
                <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2">Facility Occupancy & Capacity Stats</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {stats.map((lab) => (
                    <div key={lab.Room_No} className="bg-white p-8 rounded-[3rem] border-2 border-gray-50 shadow-xl shadow-gray-900/5 hover:-translate-y-2 transition-all duration-500 group">
                        <div className="flex justify-between items-start mb-8">
                            <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-[#1e3a8a] text-xl group-hover:scale-110 transition-transform">
                                <FaDoorOpen />
                            </div>
                            <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                lab.status === "High" ? "bg-red-50 text-red-600" : 
                                lab.status === "Optimal" ? "bg-green-50 text-green-600" : "bg-blue-50 text-blue-600"
                            }`}>
                                {lab.status}
                            </span>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <h3 className="text-2xl font-black text-gray-800 tracking-tight">Lab {lab.Room_No}</h3>
                                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Capacity: {lab.Capacity} Students</p>
                            </div>

                            <div className="space-y-3">
                                <div className="flex justify-between items-end">
                                    <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Weekly Load</span>
                                    <span className="text-lg font-black text-gray-700">{lab.usedSlots}/{lab.totalSlots} Slots</span>
                                </div>
                                <div className="h-3 w-full bg-gray-50 rounded-full overflow-hidden border border-gray-100/50">
                                    <div 
                                        className={`h-full transition-all duration-1000 ${
                                            lab.pct > 80 ? "bg-red-500" : lab.pct > 40 ? "bg-green-500" : "bg-indigo-500"
                                        }`}
                                        style={{ width: `${lab.pct}%` }}
                                    ></div>
                                </div>
                                <div className="flex justify-between text-[10px] font-black uppercase tracking-tighter">
                                    <span className="text-gray-300">0%</span>
                                    <span className={lab.pct > 80 ? "text-red-500" : "text-[#1e3a8a]"}>{lab.pct}% Utilization</span>
                                    <span className="text-gray-300">100%</span>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-gray-50 flex items-center justify-between text-xs font-bold text-gray-400">
                                <div className="flex items-center gap-2">
                                    <FaUsers /> {lab.Capacity} 
                                </div>
                                <div className="flex items-center gap-2">
                                    <FaChartLine /> {lab.status} Usage
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
