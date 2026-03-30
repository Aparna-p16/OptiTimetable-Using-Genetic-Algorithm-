import { useState, useEffect, useRef } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { FaPlay, FaSync, FaTrophy, FaCogs, FaFileAlt, FaPrint, FaChalkboardTeacher, FaCheckCircle, FaChartLine } from "react-icons/fa";
import logo from "../../assets/logo.png";
import toast from "react-hot-toast";

const TimetableGrid = ({ data, instructorFilter }) => {
    // ── Dynamic Days ──
    const dayOrder = { "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6, "Sunday": 7 };
    const days = [...new Set(data.map(d => String(d.Day || "").trim()).filter(Boolean))]
        .sort((a, b) => (dayOrder[a] || 99) - (dayOrder[b] || 99));

    if (days.length === 0) days.push("Monday", "Tuesday", "Wednesday", "Thursday", "Friday"); // Fallback

    // ── Dynamic Timeslots ──
    const timeSlotsMap = new Map();
    data.forEach(item => {
        if (!item.Start_Time) return;
        const start = String(item.Start_Time).trim();
        const end   = String(item.End_Time || "").trim();
        const key   = end ? `${start} - ${end}` : start;
        
        if (!timeSlotsMap.has(key)) {
            timeSlotsMap.set(key, {
                label: key,
                start: start,
                isBreak: item.Is_Break === true || String(item.Is_Break).toLowerCase() === "true"
            });
        }
    });

    const parseTime = (tString) => {
        let timeStr = tString.trim();
        let isPM = timeStr.toLowerCase().includes("pm");
        let [hh, mm] = timeStr.replace(/[a-z\s]/gi, '').split(":");
        let h = parseInt(hh) || 0;
        let m = parseInt(mm) || 0;
        if (isPM && h < 12) h += 12;
        if (!isPM && h >= 1 && h <= 7) h += 12; // heuristic for 1-7 PM without explicit PM label
        return h * 60 + m;
    };

    const timeSlots = Array.from(timeSlotsMap.values())
        .sort((a, b) => parseTime(a.start) - parseTime(b.start));

    // ── Cell Matching ──
    const getCell = (day, slotObj) => {
        if (slotObj.isBreak) return { type: "BREAK", label: "BREAK" };

        const slotData = data.find(item => {
            if (!item) return false;
            const itemDay = String(item.Day || "").trim();
            const dayMatch = itemDay.substring(0,3).toUpperCase() === day.substring(0,3).toUpperCase();
            
            const start = String(item.Start_Time || "").trim();
            const end   = String(item.End_Time || "").trim();
            const itemKey = end ? `${start} - ${end}` : start;
            
            const timeMatch = itemKey === slotObj.label;
            const instrMatch = !instructorFilter || item.Instructor_Name === instructorFilter;
            
            return dayMatch && timeMatch && instrMatch;
        });

        if (!slotData) return null;
        return {
            type: "CLASS",
            course: slotData.Course_Name || slotData.Title || slotData.Course_ID,
            room: slotData.Room_No,
            batch: slotData.Batch_ID,
            instructor: slotData.Instructor_Name || slotData.Name || slotData.Instructor_ID,
            instructorId: slotData.Instructor_ID,
            courseType: slotData.Course_Type
        };
    };

    return (
        <div className="bg-white p-4 md:p-8 rounded-[2rem] border border-gray-100 shadow-2xl overflow-x-auto print:p-0 print:shadow-none print:border-none">
            <div className="border-[1.5px] border-black p-4 mb-0 flex border-b-0 min-w-[1000px]">
                <div className="w-1/4 flex flex-col items-center justify-center border-r-[1.5px] border-black pr-4">
                    <img src={logo} alt="University Logo" className="h-20 object-contain" />
                </div>
                <div className="w-2/4 flex flex-col items-center justify-center text-center px-4">
                    <p className="text-[10px] italic font-serif leading-none italic">"Empowerment through quality technical education"</p>
                    <h2 className="text-xl font-black text-black uppercase leading-tight mt-1 tracking-tight">Ajeenkya DY Patil School of Engineering</h2>
                    <p className="text-[9px] font-bold text-gray-800">Dr. D. Y. Patil Knowledge City, Charoli (Bk), Lohegaon, Pune - 412 105</p>
                    <p className="text-sm font-black mt-1 uppercase border-t-[1.5px] border-black pt-1 w-full text-center tracking-tight">Department of Computer Engineering</p>
                </div>
                <div className="w-1/4 flex flex-col border-l-[1.5px] border-black">
                    <div className="flex-1 border-b-[1.5px] border-black p-2 text-[10px] font-black uppercase flex items-center">Form No.: FE/01</div>
                    <div className="flex-1 p-2 text-[10px] font-black uppercase flex items-center">Revision: 01</div>
                </div>
            </div>

            <div className="border-[1.5px] border-black p-2 flex justify-between items-center text-sm font-extrabold uppercase tracking-tight divide-x-[1.5px] divide-black bg-white min-w-[1000px]">
                <span className="flex-1 text-center">A.Y 2024-25</span>
                <span className="flex-[2] text-center">Class Time Table</span>
                <span className="flex-1 text-center">Sem - I</span>
                <span className="flex-1 text-center font-serif normal-case italic px-2">w. e. f. 01/07/2024</span>
            </div>

            <table className="w-full border-[1.5px] border-black border-t-0 table-fixed bg-white min-w-[1000px]">
                <thead>
                    <tr className="bg-gray-50 border-b-[1.5px] border-black text-[10px] font-black uppercase tracking-wider h-14">
                        <th className="border-r-[1.5px] border-black p-2 w-20">Time</th>
                        {days.map(day => (
                            <th key={day} className="border-r-[1.5px] border-black p-2 last:border-0">{day}</th>
                        ))}
                    </tr>
                </thead>
                <tbody className="text-[11px] font-bold text-gray-700">
                    {timeSlots.map((slotObj) => (
                        <tr key={slotObj.label} className="border-b-[1.5px] border-black last:border-0 h-24">
                            <td className="border-r-[1.5px] border-black p-2 text-center font-black bg-gray-50/20 text-[9px] leading-tight flex items-center justify-center h-full">
                                {slotObj.label}
                            </td>
                            {days.map(day => {
                                const content = getCell(day, slotObj);
                                if (content?.type === "BREAK") {
                                    if (day !== days[0]) return null; 
                                    return (
                                        <td key={`${day}-${slotObj.label}`} colSpan={days.length} className="bg-gray-50/10 p-2 text-center font-black uppercase tracking-[0.5em] text-gray-400 text-[10px] h-12">
                                            {content.label}
                                        </td>
                                    );
                                }
                                if (content?.type === "CLASS") {
                                    return (
                                        <td key={`${day}-${slotObj.label}`} className="border-r-[1.5px] border-black p-2 text-center bg-blue-50/30">
                                            <div className="space-y-1">
                                                <div className="text-[#1e3a8a] font-black uppercase text-[10px] leading-tight">
                                                    {content.course}
                                                </div>
                                                <div className="text-gray-500 text-[9px] uppercase">Room: {content.room}</div>
                                                {String(content.courseType || "").toLowerCase().includes("lab") && (
                                                    <div className="text-[9px] font-black text-[#cba25d]">Batch: {content.batch}</div>
                                                )}
                                                <div className="text-[8px] italic text-gray-400">{content.instructor || content.instructorId}</div>
                                            </div>
                                        </td>
                                    );
                                }
                                return <td key={`${day}-${slotObj.label}`} className="border-r-[1.5px] border-black p-2"></td>;
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default function TimetableGenerator() {
    const { uploadedFiles } = useOutletContext();
    const uploadedCount = Object.keys(uploadedFiles || {}).length;

    const [jobId, setJobId] = useState(null);
    const [jobStatus, setJobStatus] = useState(null);
    const [solutions, setSolutions] = useState([]);
    const [selectedSolution, setSelectedSolution] = useState(null);
    const [generating, setGenerating] = useState(false);
    const [isReady, setIsReady]       = useState(false);
    const [checking, setChecking]     = useState(true);
    const pollInterval = useRef(null);

    useEffect(() => {
        const checkHealth = async () => {
            try {
                const res = await fetch("http://localhost:8000/api/health");
                const data = await res.json();
                
                const required = ['instructors', 'courses', 'rooms', 'timeslots', 'batches'];
                let allReady = true;
                if (data.counts) {
                    required.forEach(table => {
                        if (!data.counts[table] || data.counts[table] === 0) {
                            allReady = false;
                        }
                    });
                } else {
                    allReady = false;
                }
                setIsReady(allReady);
            } catch (err) {
                console.error("Health check failed:", err);
            } finally {
                setChecking(false);
            }
        };
        checkHealth();
    }, []);

    const handleGenerate = async () => {
        setGenerating(true);
        setJobId(null);
        setSolutions([]);
        try {
            const response = await fetch("http://localhost:8000/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ pop_size: 100, generations: 150 })
            });
            const data = await response.json();
            setJobId(data.job_id);
            toast.success("Generation started in background!");
        } catch (error) {
            toast.error("Failed to start generation.");
        }
    };

    useEffect(() => {
        if (jobId && generating) {
            pollInterval.current = setInterval(async () => {
                const res = await fetch(`http://localhost:8000/api/jobs/${jobId}/status`);
                const status = await res.json();
                setJobStatus(status);
                if (status.status === "complete") {
                    clearInterval(pollInterval.current);
                    setGenerating(false);
                    setSolutions(status.results);
                    toast.success("Optimal Solutions Generated!");
                } else if (status.status === "failed") {
                    clearInterval(pollInterval.current);
                    setGenerating(false);
                    toast.error(`Generation Failed: ${status.error}`);
                }
            }, 2000);
        }
        return () => clearInterval(pollInterval.current);
    }, [jobId, generating]);

    const activateSolution = async (solution) => {
        try {
            await fetch(`http://localhost:8000/api/solutions/${solution.id}/activate`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ run_id: solution.run_id })
            });
            toast.success("Solution Activated Successfully!");
        } catch (error) {
            toast.error("Failed to activate solution.");
        }
    };

    return (
        <div className="space-y-12 pb-20">
            <div>
                <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight text-center md:text-left">Timetable Optimizer</h1>
                <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2 text-center md:text-left">Turbo NSGA-II Multi-Objective Engine</p>
            </div>

            {!jobId && !solutions.length && (
                <div className="bg-white p-20 rounded-[3rem] border border-gray-100 shadow-sm text-center space-y-8">
                    <div className="w-24 h-24 bg-blue-50 rounded-[2rem] flex items-center justify-center text-[#1e3a8a] text-4xl mx-auto shadow-inner">
                        <FaCogs />
                    </div>
                    <div className="space-y-4">
                        <h2 className="text-3xl font-black tracking-tight">Ready to Optimize?</h2>
                        {checking ? (
                            <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Verifying data availability...</p>
                        ) : (isReady && uploadedCount >= 5) ? (
                            <button onClick={handleGenerate} className="px-12 py-5 bg-[#1e3a8a] text-white rounded-2xl font-black uppercase tracking-widest hover:scale-105 transition-all shadow-xl shadow-blue-900/10">
                                Start AI Generation
                            </button>
                        ) : (
                            <div className="space-y-4 flex flex-col items-center">
                                <p className="text-sm font-bold text-red-500 bg-red-50 py-3 px-6 rounded-xl border border-red-100 uppercase tracking-widest">
                                    Missing Data: Please upload all 5 files 
                                </p>
                                <Link to="/admin/files" className="px-8 py-4 bg-gray-50 text-gray-400 hover:text-[#1e3a8a] rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-50 transition-all border border-gray-100 inline-block">
                                    Go to File Management
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {generating && jobStatus && (
                <div className="bg-white p-12 rounded-[3.5rem] border border-gray-100 shadow-2xl space-y-10 animate-in fade-in duration-500">
                    <div className="flex flex-col items-center gap-6">
                        <div className="relative w-32 h-32">
                            <svg className="w-full h-full" viewBox="0 0 100 100">
                                <circle className="text-gray-100 stroke-current" strokeWidth="8" fill="transparent" r="40" cx="50" cy="50" />
                                <circle className="text-[#1e3a8a] stroke-current" strokeWidth="8" strokeDasharray={`${jobStatus.progress * 2.51} 251`} strokeLinecap="round" fill="transparent" r="40" cx="50" cy="50" />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center font-black text-2xl text-[#1e3a8a]">
                                {jobStatus.progress}%
                            </div>
                        </div>
                        <div className="text-center space-y-2">
                            <h3 className="text-2xl font-black tracking-tight">Evolving Population...</h3>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Applying Pareto Rank Selection</p>
                        </div>
                    </div>

                    <div className="max-h-48 overflow-y-auto bg-gray-50 rounded-2xl p-6 space-y-2 border border-gray-100 font-mono text-[10px]">
                        {jobStatus.log.map((entry, idx) => (
                            <div key={idx} className="flex justify-between text-gray-500">
                                <span>GEN {entry.gen}: HC Violations: <span className="text-red-500">{entry.hc}</span>, SC Score: {entry.sc}</span>
                                <span className="text-gray-400">{entry.time}s</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {solutions.length > 0 && (
                <div className="space-y-12">

                    {/* Best solution banner */}
                    {solutions[0]?.hc_violations === 0 && (
                        <div className="flex items-center gap-4 bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-200 rounded-[2rem] px-8 py-5 shadow-lg shadow-amber-100">
                            <FaTrophy className="text-3xl text-amber-500 flex-shrink-0" />
                            <div>
                                <p className="text-sm font-black text-amber-700 uppercase tracking-widest">Optimal Solutions Found</p>
                                <p className="text-xs font-bold text-amber-500 mt-0.5">All top-ranked solutions have zero hard constraint violations — 100% accuracy achieved!</p>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {solutions.map((sol, idx) => {
                            const isBest   = idx === 0;
                            const accuracy = sol.hc_violations === 0
                                ? 100
                                : Math.round(100 / (1 + sol.hc_violations));
                            const isSelected = selectedSolution?.id === sol.id;

                            return (
                                <div
                                    key={idx}
                                    onClick={() => setSelectedSolution(sol)}
                                    className={`relative bg-white p-8 rounded-[2.5rem] border-2 transition-all cursor-pointer
                                        ${isBest
                                            ? "border-amber-300 shadow-2xl shadow-amber-100 ring-2 ring-amber-200"
                                            : isSelected
                                                ? "border-[#1e3a8a] shadow-2xl"
                                                : "border-gray-100 hover:border-blue-100 hover:shadow-xl"
                                        }`}
                                >
                                    {/* Best badge */}
                                    {isBest && (
                                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-yellow-400 text-white px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5 whitespace-nowrap">
                                            <FaTrophy className="text-[11px]" /> Best Solution
                                        </div>
                                    )}

                                    {/* Header row */}
                                    <div className="flex justify-between items-center mb-6 mt-2">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white ${isBest ? "bg-amber-400" : "bg-[#1e3a8a]"}`}>
                                            Rank {sol.rank}
                                        </span>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black text-gray-400 uppercase">HC Violations</p>
                                            <p className={`text-lg font-black ${sol.hc_violations === 0 ? "text-green-500" : "text-red-500"}`}>
                                                {sol.hc_violations}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Accuracy ring */}
                                    <div className="flex flex-col items-center my-6">
                                        <div className="relative w-28 h-28">
                                            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                                <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f4f6" strokeWidth="10" />
                                                <circle
                                                    cx="50" cy="50" r="40" fill="none"
                                                    stroke={accuracy === 100 ? "#22c55e" : accuracy >= 80 ? "#f59e0b" : "#ef4444"}
                                                    strokeWidth="10"
                                                    strokeDasharray={`${accuracy * 2.513} 251.3`}
                                                    strokeLinecap="round"
                                                    className="transition-all duration-1000"
                                                />
                                            </svg>
                                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                                <span className={`text-2xl font-black ${accuracy === 100 ? "text-green-500" : accuracy >= 80 ? "text-amber-500" : "text-red-500"}`}>
                                                    {accuracy}%
                                                </span>
                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Accuracy</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Soft penalty bar */}
                                    <div className="space-y-2 mb-6">
                                        <div className="flex justify-between text-[10px] font-black uppercase text-gray-400">
                                            <span>Soft Penalty</span>
                                            <span className="text-[#1e3a8a]">{sol.sc_score}</span>
                                        </div>
                                        <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-400 rounded-full transition-all duration-700"
                                                style={{ width: `${Math.max(100 - sol.sc_score, 5)}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Activate button */}
                                    <button
                                        onClick={(e) => { e.stopPropagation(); activateSolution(sol); }}
                                        className={`w-full py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all
                                            ${isBest
                                                ? "bg-amber-400 text-white hover:bg-amber-500 shadow-lg shadow-amber-200"
                                                : "bg-gray-50 text-[#1e3a8a] hover:bg-green-500 hover:text-white"
                                            }`}
                                    >
                                        {isBest ? "✓ Activate Best" : "Activate"}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {selectedSolution && (
                        <div className="animate-in slide-in-from-bottom-10 duration-700">
                            <div className="flex items-center justify-between mb-8 px-4">
                                <h2 className="text-2xl font-black text-gray-800">
                                    Reviewing Rank {selectedSolution.rank}
                                    {solutions[0]?.id === selectedSolution.id && (
                                        <span className="ml-3 text-sm text-amber-500 font-black">⭐ Best Solution</span>
                                    )}
                                </h2>
                                <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-100 rounded-xl font-black text-xs uppercase tracking-widest text-[#1e3a8a] shadow-sm hover:shadow-md transition-all">
                                    <FaPrint /> Export PDF
                                </button>
                            </div>
                            <TimetableGrid data={selectedSolution.timetable_json} />
                        </div>
                    )}
                </div>
            )}

        </div>
    );
}
