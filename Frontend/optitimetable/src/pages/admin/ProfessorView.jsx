import { useState, useEffect, useRef, useMemo } from "react";
import AcademicHeader from "../../components/AcademicHeader";
import { supabase } from "../../lib/supabaseClient";

import { FaChalkboardTeacher, FaPrint, FaDownload, FaSync, FaExclamationCircle, FaUserTie, FaSearch, FaCalendarAlt, FaUniversity, FaClock } from "react-icons/fa";
import logo from "../../assets/logo.png";

const ProfessorIdentity = ({ professorName, professorId }) => {
    const status = useMemo(() => getAcademicStatus(), []);
    return (
        <div className="bg-white border border-gray-100 rounded-[2.5rem] p-10 shadow-xl shadow-gray-200/30 flex flex-col md:flex-row items-center justify-between gap-8 print:hidden">
            <div className="flex items-center gap-8">
                <div className="w-24 h-24 bg-[#1e3a8a] rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-blue-900/20">
                    <FaUserTie size={40} />
                </div>
                <div>
                    <h2 className="text-4xl font-black text-[#1e3a8a] tracking-tighter leading-none mb-2">
                        {professorName || professorId}
                    </h2>
                    <div className="flex flex-wrap gap-4">
                        <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 text-[#1e3a8a] rounded-full text-[10px] font-black uppercase tracking-widest">
                            <FaUniversity /> Computer Engineering
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-gray-50 text-gray-500 rounded-full text-[10px] font-black uppercase tracking-widest">
                            <FaCalendarAlt /> {status.ay} ({status.semesterLabel})
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-[10px] font-black uppercase tracking-widest">
                            <FaClock /> w.e.f. {status.dates.formatted.semesterStart}
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex gap-4">
                <button 
                    onClick={() => window.print()}
                    className="p-4 bg-gray-50 text-gray-400 hover:text-blue-600 rounded-2xl transition-all hover:bg-blue-50"
                >
                    <FaPrint size={20} />
                </button>
            </div>
        </div>
    );
};

const TimetableGrid = ({ data, professorName, professorId }) => {
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    const timeSlots = [
        { label: "10:00 - 11:00", start: 10 },
        { label: "11:00 - 12:00", start: 11 },
        { label: "12:00 - 12:40", start: 12, isBreak: true, type: "LUNCH BREAK" },
        { label: "12:40 - 01:40", start: 12.66 }, 
        { label: "01:40 - 02:40", start: 13.66 },
        { label: "02:40 - 03:00", start: 14.66, isBreak: true, type: "SHORT BREAK" },
        { label: "03:00 - 04:00", start: 15 },
        { label: "04:00 - 05:00", start: 16 }
    ];

    // Helper to track merged cells for Labs
    const mergedCells = new Set();

    const getCell = (day, slot, slotIdx) => {
        const cellKey = `${day}-${slotIdx}`;
        if (mergedCells.has(cellKey)) return { type: "MERGED" };

        if (slot.isBreak) return { type: "BREAK", label: slot.type };

        // Find matches for this professor, day and slot
        const dayMatch = day.substring(0, 3).toUpperCase();
        const slotMatches = data.filter(item => {
            const itemDay = String(item.Day || "").trim().substring(0, 3).toUpperCase();
            const itemStart = String(item.Start_Time || "").trim();
            return itemDay === dayMatch && itemStart.startsWith(slot.label.split(" ")[0]);
        });

        if (slotMatches.length === 0) return { type: "FREE" };

        const match = slotMatches[0];
        const isLab = String(match.Course_Type || "").toLowerCase().includes("lab");

        if (isLab && !match.Is_Lab_Part2) {
            // Mark the next slot as merged if it's not a break
            const nextSlotIdx = slotIdx + 1;
            if (nextSlotIdx < timeSlots.length && !timeSlots[nextSlotIdx].isBreak) {
                mergedCells.add(`${day}-${nextSlotIdx}`);
                return { type: "LAB", data: match, rowSpan: 2 };
            }
        }

        return { type: "LECTURE", data: match };
    };

    const downloadCSV = () => {
        const headers = ["Day", ...timeSlots.map(s => s.label)];
        const rows = days.map(day => {
            const rowData = [day];
            timeSlots.forEach((slot, idx) => {
                const cell = getCell(day, slot, idx);
                if (cell.type === "LECTURE" || cell.type === "LAB") {
                    rowData.push(`${cell.data.Course_Name} (${cell.data.Division})`);
                } else if (cell.type === "BREAK") {
                    rowData.push(cell.label);
                } else {
                    rowData.push("");
                }
            });
            return rowData.join(",");
        });
        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Timetable_${professorId}.csv`);
        document.body.appendChild(link);
        link.click();
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <ProfessorIdentity professorName={professorName} professorId={professorId} />

            {/* Official Document View */}
            <div className="bg-white p-8 md:p-12 rounded-[2.5rem] border border-gray-100 shadow-2xl overflow-x-auto print:p-0 print:shadow-none print:border-none print:rounded-none">
                <div className="min-w-[1000px]">
                    {/* Official Image Format Header */}
                    <div className="border-[1.5px] border-black flex flex-col md:flex-row">
                        <div className="md:w-1/5 flex items-center justify-center border-b-[1.5px] md:border-b-0 md:border-r-[1.5px] border-black p-4">
                            <img src={logo} alt="Logo" className="h-20 object-contain" />
                        </div>
                        <div className="md:w-3/5 flex flex-col items-center justify-center text-center px-4 py-4 md:py-0">
                            <p className="text-[10px] font-black italic mb-1 uppercase tracking-tighter">"Empowerment through quality technical education"</p>
                            <h2 className="text-xl font-black text-black uppercase tracking-tight leading-none mb-1">AJEENKYA DY Patil School of Engineering</h2>
                            <p className="text-[9px] font-bold text-black mb-1">Dr. D. Y. Patil Knowledge City, Charholi (Bk), Lohgaon, Pune - 412 105</p>
                            <p className="text-[10px] font-black uppercase border-t-[1.5px] border-black pt-1 w-full text-center">Department of Computer Engineering</p>
                        </div>
                        <div className="md:w-1/5 flex flex-col border-t-[1.5px] md:border-t-0 md:border-l-[1.5px] border-black">
                            <div className="flex-1 flex items-center justify-center p-2 border-b-[1.5px] border-black text-[9px] font-black uppercase">Form No.: IQAC/8</div>
                            <div className="flex-1 flex items-center justify-center p-2 text-[9px] font-black uppercase">Revision: 1</div>
                        </div>
                    </div>

                    {/* Meta Bar */}
                    <div className="border-x-[1.5px] border-b-[1.5px] border-black flex items-center h-10 bg-gray-50/20">
                        <div className="w-1/4 px-4 text-[11px] font-black uppercase border-r-[1.5px] border-black h-full flex items-center">A.Y 2024-25</div>
                        <div className="w-2/4 text-center text-sm font-black uppercase tracking-widest h-full flex items-center justify-center">Individual Time Table</div>
                        <div className="w-1/4 px-4 text-right text-[11px] font-black uppercase border-l-[1.5px] border-black h-full flex items-center justify-end">Sem - I</div>
                    </div>

                    {/* Faculty Info Bar */}
                    <div className="border-x-[1.5px] border-b-[1.5px] border-black p-3 bg-white flex justify-between items-center">
                        <div className="flex items-center gap-3">
                            <span className="text-[11px] font-black uppercase text-gray-500">Name of the Faculty:</span>
                            <span className="text-sm font-black text-black uppercase tracking-wide border-b-2 border-black/10 pb-0.5">{professorName || professorId}</span>
                        </div>
                        <div className="text-[10px] font-black uppercase text-gray-400">w. e. f. 18/6/2024</div>
                    </div>

                    {/* Grid Table */}
                    <table className="w-full border-x-[1.5px] border-b-[1.5px] border-black table-fixed">
                        <thead>
                            <tr className="bg-white border-b-[1.5px] border-black text-[10px] font-black uppercase h-12">
                                <th className="border-r-[1.5px] border-black p-2 w-20">Day</th>
                                <th className="border-r-[1.5px] border-black p-2 w-20">Class/Div</th>
                                {timeSlots.map((slot, idx) => (
                                    <th key={idx} className="border-r-[1.5px] border-black p-2 last:border-0 text-center">{slot.label}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {days.map((day, dIdx) => (
                                <tr key={day} className="border-b-[1.5px] border-black last:border-0 min-h-[100px]">
                                    <td className="border-r-[1.5px] border-black p-2 text-center font-black bg-gray-50/30 text-[10px] uppercase">{day.substring(0, 3)}</td>
                                    <td className="border-r-[1.5px] border-black p-2 text-center font-black bg-gray-50/10 text-[9px] uppercase">
                                        {data.find(i => String(i.Day).toUpperCase().startsWith(day.substring(0,3).toUpperCase()))?.Division || "TE A"}
                                    </td>
                                    {timeSlots.map((slot, sIdx) => {
                                        const cell = getCell(day, slot, sIdx);
                                        if (cell.type === "MERGED") return null;

                                        if (cell.type === "BREAK") {
                                            if (dIdx !== 0) return null;
                                            return (
                                                <td key={sIdx} rowSpan={5} className="bg-gray-100/50 border-r-[1.5px] border-black p-2 text-center align-middle">
                                                    <div className="rotate-180 [writing-mode:vertical-lr] font-black uppercase text-[10px] tracking-[0.5em] text-gray-400">
                                                        {cell.label}
                                                    </div>
                                                </td>
                                            );
                                        }

                                        if (cell.type === "LAB") {
                                            return (
                                                <td key={sIdx} rowSpan={cell.rowSpan} className="border-r-[1.5px] border-black p-3 text-center align-middle bg-amber-50/40 relative">
                                                    <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-400"></div>
                                                    <div className="space-y-1">
                                                        <div className="text-[10px] font-black text-amber-900 leading-tight uppercase">
                                                            {cell.data.Batch_ID || "A1"} - {cell.data.Course_Name || cell.data.Course_ID}
                                                        </div>
                                                        <div className="inline-block px-1.5 py-0.5 bg-amber-200/50 rounded text-[8px] font-black text-amber-800 uppercase tracking-tighter">
                                                            Lab ({cell.data.Room_No || "333"})
                                                        </div>
                                                    </div>
                                                </td>
                                            );
                                        }

                                        if (cell.type === "LECTURE") {
                                            return (
                                                <td key={sIdx} className="border-r-[1.5px] border-black p-3 text-center align-middle bg-blue-50/20 hover:bg-blue-50/40 transition-colors">
                                                    <div className="space-y-1">
                                                        <div className="text-[10px] font-black text-[#1e3a8a] leading-tight uppercase">
                                                            {cell.data.Course_Name || cell.data.Course_ID}
                                                        </div>
                                                        <div className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter">
                                                            {cell.data.Course_Type} ({cell.data.Room_No})
                                                        </div>
                                                    </div>
                                                </td>
                                            );
                                        }

                                        return <td key={sIdx} className="border-r-[1.5px] border-black p-2 bg-white"></td>;
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Footer Info */}
                    <div className="mt-8 flex flex-col md:flex-row items-end justify-between border-t-[1.5px] border-black pt-4 px-2 italic font-bold text-[10px]">
                        <div>A.Y 2024-25 ________________________________ Sem - I ________________________________ w.e. f: ____________________</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default function ProfessorView() {
    const [activeTimetable, setActiveTimetable] = useState(null);
    const [instructors, setInstructors] = useState([]);
    const [selectedId, setSelectedId] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchActive();
    }, []);

    const fetchActive = async () => {
        setLoading(true);
        try {
            const { data } = await supabase
                .from('generated_solutions')
                .select('*')
                .eq('is_active', true)
                .order('created_at', { ascending: false });

            if (data && data.length > 0) {
                const allData = data.reduce((acc, curr) => [...acc, ...curr.timetable_json], []);
                setActiveTimetable(allData);
                
                const uniqueMap = new Map();
                allData.forEach(i => {
                    if (i.Instructor_ID) {
                        uniqueMap.set(i.Instructor_ID, {
                            id: i.Instructor_ID,
                            name: i.Instructor_Name || i.Name || i.Instructor_ID
                        });
                    }
                });
                setInstructors(Array.from(uniqueMap.values()).sort((a,b) => a.name.localeCompare(b.name)));
            }
        } catch (err) {
            console.error("Fetch error:", err);
        } finally {
            setLoading(false);
        }
    };

    const filteredInstructors = useMemo(() => {
        return instructors.filter(inst => 
            inst.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
            inst.id.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [instructors, searchTerm]);

    const filteredData = activeTimetable?.filter(item => item.Instructor_ID === selectedId) || [];
    const selectedProf = instructors.find(i => i.id === selectedId);

    if (loading) return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
            <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-xs font-black text-blue-900/40 uppercase tracking-[0.2em]">Synchronizing Faculty Portal...</p>
        </div>
    );

    const hasActiveSchedules = activeTimetable && activeTimetable.length > 0;

    return (
        <div className="max-w-[1400px] mx-auto space-y-12 pb-20 px-4">
            <AcademicHeader className="print:hidden" />
            {/* Header Section */}

            <div className="pt-10 flex flex-col md:flex-row items-start justify-between gap-12 print:hidden">
                <div className="space-y-2">
                    <div className="flex items-center gap-3 text-blue-600 mb-4">
                        <div className="p-3 bg-blue-50 rounded-2xl">
                            <FaUserTie className="text-2xl" />
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-[0.4em]">Faculty Dashboard v2.0</span>
                    </div>
                    <h1 className="text-6xl font-black text-[#1e3a8a] tracking-tighter leading-[0.8] mb-2">Professor View</h1>
                    <p className="text-[11px] text-gray-400 font-bold uppercase tracking-[0.2em] pt-2">Comprehensive Weekly Academic Planning & Management</p>
                </div>

                {/* Search & Selection UX (Only if schedules exist) */}
                {hasActiveSchedules && (
                    <div className="w-full md:w-96 space-y-4">
                        <div className="relative group">
                            <FaSearch className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-blue-600 transition-colors" />
                            <input 
                                type="text" 
                                placeholder="Search Professor Name or ID..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-14 pr-8 py-5 bg-white border-2 border-gray-100 rounded-[1.5rem] font-bold text-xs uppercase tracking-widest text-gray-700 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition-all shadow-xl shadow-gray-200/40"
                            />
                        </div>
                        
                        <div className="relative group">
                            <select 
                                value={selectedId} 
                                onChange={(e) => setSelectedId(e.target.value)}
                                className="w-full appearance-none px-8 py-5 bg-white border-2 border-gray-100 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest text-[#1e3a8a] outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-50 transition-all cursor-pointer shadow-xl shadow-gray-200/40"
                            >
                                <option value="">{searchTerm ? `Results for "${searchTerm}"` : "Choose Professor"}</option>
                                {filteredInstructors.map(inst => (
                                    <option key={inst.id} value={inst.id}>
                                        {inst.name} ({inst.id})
                                    </option>
                                ))}
                            </select>
                            <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none text-blue-600/30 group-hover:text-blue-600 transition-colors">
                                <FaSync className="animate-spin-slow" />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Main Content Area */}
            {!hasActiveSchedules ? (
                <div className="min-h-[40vh] flex flex-col items-center justify-center space-y-6 text-center animate-in fade-in zoom-in-95 duration-700">
                    <div className="w-24 h-24 bg-red-50 rounded-[2.5rem] flex items-center justify-center text-red-400 shadow-inner border border-red-100">
                        <FaExclamationCircle size={40} />
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-gray-800 tracking-tight">No Active Schedules Found</h2>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest max-w-xs mx-auto leading-relaxed">
                            Admin must activate a timetable in <span className="text-blue-600">Division View</span> to populate this dashboard.
                        </p>
                    </div>
                </div>
            ) : selectedId ? (
                <TimetableGrid 
                    data={filteredData} 
                    professorName={selectedProf?.name} 
                    professorId={selectedId} 
                />
            ) : (
                <div className="bg-white p-24 rounded-[4rem] border border-gray-100 shadow-2xl shadow-gray-200/40 text-center space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000 print:hidden">
                    <div className="w-32 h-32 bg-gray-50 rounded-[3rem] flex items-center justify-center mx-auto text-gray-200 shadow-inner group hover:scale-110 transition-all duration-500">
                        <FaChalkboardTeacher size={64} className="group-hover:text-blue-600/20 transition-colors" />
                    </div>
                    <div className="space-y-4">
                        <h2 className="text-3xl font-black text-gray-800 uppercase tracking-tighter">Ready to Start?</h2>
                        <p className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.3em] max-w-sm mx-auto leading-relaxed">
                            Use the <span className="text-blue-600 font-black">Search Bar</span> or <span className="text-blue-600 font-black">Dropdown</span> above to select a faculty member and view their personalized timetable.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

