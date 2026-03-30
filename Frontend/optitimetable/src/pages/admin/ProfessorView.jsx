import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { FaChalkboardTeacher, FaPrint, FaSync, FaExclamationCircle } from "react-icons/fa";
import logo from "../../assets/logo.png";

const TimetableGrid = ({ data }) => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const timeSlots = [
        "10:00 - 11:00", "11:00 - 12:00", "12:00 - 12:40", 
        "12:40 - 01:40", "01:40 - 02:40", "02:40 - 03:00", 
        "3:00 - 4:00", "4:00 - 5:00"
    ];

    const getCell = (day, time) => {
        if (time === "12:00 - 12:40") return { type: "BREAK", label: "LUNCH BREAK" };
        if (time === "02:40 - 03:00") return { type: "BREAK", label: "SHORT BREAK" };

        let targetHour = parseInt(time.split(":")[0]);
        if (targetHour < 9) targetHour += 12;

        const slotData = data.find(item => {
            const itemDay = String(item.Day || "").trim();
            const dayMatch = itemDay.substring(0,3).toUpperCase() === day.substring(0,3).toUpperCase();
            const itemStartTime = String(item.Start_Time || "");
            const itemHour = parseInt(itemStartTime.split(":")[0]);
            return dayMatch && itemHour === targetHour;
        });

        if (!slotData) return null;
        return {
            type: "CLASS",
            course: slotData.Course_Name || slotData.Title || slotData.Course_ID,
            room: slotData.Room_No,
            batch: slotData.Batch_ID,
            courseType: slotData.Course_Type
        };
    };

    return (
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-2xl overflow-x-auto print:p-0 print:shadow-none print:border-none">
            <div className="border-[1.5px] border-black p-4 mb-0 flex border-b-0 min-w-[1000px]">
                <div className="w-1/4 flex flex-col items-center justify-center border-r-[1.5px] border-black pr-4">
                    <img src={logo} alt="University Logo" className="h-20 object-contain" />
                </div>
                <div className="w-2/4 flex flex-col items-center justify-center text-center px-4">
                    <h2 className="text-xl font-black text-black uppercase tracking-tight">Ajeenkya DY Patil School of Engineering</h2>
                    <p className="text-sm font-black mt-1 uppercase border-t-[1.5px] border-black pt-1 w-full text-center tracking-tight">Faculty Individual Timetable</p>
                </div>
                <div className="w-1/4 flex flex-col border-l-[1.5px] border-black p-4 items-center justify-center">
                    <div className="text-[10px] font-black uppercase">AY: 2024-25</div>
                </div>
            </div>

            <table className="w-full border-[1.5px] border-black table-fixed min-w-[1000px]">
                <thead>
                    <tr className="bg-gray-50 border-b-[1.5px] border-black text-[10px] font-black uppercase h-12">
                        <th className="border-r-[1.5px] border-black p-2 w-24">Time</th>
                        {days.map(day => <th key={day} className="border-r-[1.5px] border-black p-2 last:border-0">{day}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {timeSlots.map((time, tIdx) => (
                        <tr key={time} className="border-b-[1.5px] border-black last:border-0 h-24">
                            <td className="border-r-[1.5px] border-black p-2 text-center font-black bg-gray-50/20 text-[9px]">{time}</td>
                            {days.map(day => {
                                const content = getCell(day, time);
                                if (content?.type === "BREAK") {
                                    if (day !== "Monday") return null;
                                    return <td key={day} colSpan={5} className="bg-gray-50/10 text-center font-black uppercase text-[10px]">{content.label}</td>;
                                }
                                if (content?.type === "CLASS") {
                                    return (
                                        <td key={day} className="border-r-[1.5px] border-black p-2 text-center bg-blue-50/30">
                                            <div className="space-y-1">
                                                <div className="text-[#1e3a8a] font-black text-[10px] uppercase leading-tight">{content.course}</div>
                                                <div className="text-gray-500 text-[9px]">Room: {content.room}</div>
                                                {String(content.courseType || "").toLowerCase().includes("lab") && (
                                                    <div className="text-[9px] font-black text-[#cba25d]">Div: {content.batch}</div>
                                                )}
                                            </div>
                                        </td>
                                    );
                                }
                                return <td key={day} className="border-r-[1.5px] border-black p-2"></td>;
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default function ProfessorView() {
    const [activeTimetable, setActiveTimetable] = useState(null);
    const [instructors, setInstructors] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchActive();
    }, []);

    const fetchActive = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('generated_solutions')
            .select('*')
            .eq('is_active', true)
            .single();

        if (data) {
            setActiveTimetable(data.timetable_json);
            
            // Build a list of unique instructor objects for the dropdown mapping
            const uniqueMap = new Map();
            data.timetable_json.forEach(i => {
                if (i.Instructor_ID) {
                    uniqueMap.set(i.Instructor_ID, {
                        id: i.Instructor_ID,
                        name: i.Name || i.Instructor_Name || i.Instructor_ID
                    });
                }
            });
            const uniqueInstructors = Array.from(uniqueMap.values()).sort((a,b) => a.name.localeCompare(b.name));
            setInstructors(uniqueInstructors);
        }
        setLoading(false);
    };

    const filteredData = activeTimetable?.filter(item => item.Instructor_ID === selectedId) || [];

    if (loading) return <div className="p-20 text-center font-black animate-pulse">Loading Active Schedule...</div>;
    if (!activeTimetable) return (
        <div className="p-20 text-center space-y-4">
            <FaExclamationCircle className="text-4xl text-gray-300 mx-auto" />
            <h2 className="text-2xl font-black text-gray-400">No Active Timetable Found</h2>
            <p className="text-sm font-bold text-gray-300 uppercase">Go to Generate Timetable and activate a solution first.</p>
        </div>
    );

    return (
        <div className="space-y-12 pb-20">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                <div>
                    <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">Professor Dashboard</h1>
                    <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2">Individual Faculty Schedules</p>
                </div>

                <div className="flex gap-4 w-full md:w-auto">
                    <select 
                        value={selectedId} 
                        onChange={(e) => setSelectedId(e.target.value)}
                        className="flex-1 md:w-64 px-6 py-4 bg-white border-2 border-gray-50 rounded-2xl font-black text-xs uppercase tracking-widest text-[#1e3a8a] outline-none focus:border-[#1e3a8a] transition-all"
                    >
                        <option value="">Select Professor</option>
                        {instructors.map(inst => <option key={inst.id} value={inst.id}>{inst.name} ({inst.id})</option>)}
                    </select>
                    <button onClick={() => window.print()} className="px-8 py-4 bg-[#1e3a8a] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/20 hover:scale-105 transition-all">
                        <FaPrint className="inline mr-2" /> Print
                    </button>
                </div>
            </div>

            {selectedId ? (
                <TimetableGrid data={filteredData} />
            ) : (
                <div className="bg-white p-20 rounded-[3.5rem] border-2 border-dashed border-gray-100 text-center space-y-6">
                    <FaChalkboardTeacher className="text-6xl text-gray-100 mx-auto" />
                    <h2 className="text-xl font-black text-gray-300 uppercase tracking-tighter">Please select a Professor ID to view their schedule</h2>
                </div>
            )}
        </div>
    );
}
