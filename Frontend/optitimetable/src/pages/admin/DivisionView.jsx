import { useState, useEffect, useRef } from "react";
import { useOutletContext } from "react-router-dom";
import {
    FaPlay, FaTrophy, FaCogs, FaPrint,
    FaCheckCircle, FaExclamationCircle, FaRegCalendarAlt,
    FaFlask, FaSpinner, FaLock, FaUnlock,
} from "react-icons/fa";
import logo from "../../assets/logo.png";
import toast from "react-hot-toast";

const DIVISIONS = ["A", "B", "C"];
const DIV_COLORS = {
    A: { bg: "bg-blue-600",    light: "bg-blue-50",    text: "text-blue-700",   border: "border-blue-300",   ring: "ring-blue-200" },
    B: { bg: "bg-emerald-600", light: "bg-emerald-50", text: "text-emerald-700",border: "border-emerald-300",ring: "ring-emerald-200" },
    C: { bg: "bg-violet-600",  light: "bg-violet-50",  text: "text-violet-700", border: "border-violet-300", ring: "ring-violet-200" },
};
const FIXED_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const API = "http://localhost:8000";

// ─── Timetable Grid ───────────────────────────────────────────────────────────
function ClassTimetableGrid({ data, division, allTimeslots = [] }) {
    if (!data || data.length === 0) return (
        <div className="text-center py-20 text-gray-300 font-black text-lg">
            No timetable data available for Division {division}
        </div>
    );

    const colors = DIV_COLORS[division] || DIV_COLORS.A;

    // Build sorted unique time slots
    const timeSlotsMap = new Map();

    // 1. Build fixed grid from allTimeslots if provided
    if (allTimeslots && allTimeslots.length > 0) {
        allTimeslots.forEach(s => {
            const start = String(s.Start_Time || "").trim();
            const end = String(s.End_Time || "").trim();
            const key = end ? `${start} - ${end}` : start;
            if (!timeSlotsMap.has(key)) {
                timeSlotsMap.set(key, {
                    label: key,
                    start: start,
                    isBreak: s.Is_Break === true || String(s.Is_Break).toLowerCase() === "true"
                });
            }
        });
    } else {
        // Fallback to data-driven if allTimeslots is empty
        data.forEach(item => {
            const start = String(item.Start_Time || "").trim();
            if (!start) return;
            const end = String(item.End_Time || "").trim();
            const key = end ? `${start} - ${end}` : start;
            if (!timeSlotsMap.has(key)) {
                timeSlotsMap.set(key, {
                    label:   key,
                    start:   start,
                    isBreak: item.Is_Break === true || String(item.Is_Break).toLowerCase() === "true",
                });
            }
        });
    }

    const parseTime = t => {
        const s = String(t || "").trim();
        const isPM = s.toLowerCase().includes("pm");
        const parts = s.replace(/[a-z\s]/gi, "").split(":");
        let h = parseInt(parts[0]) || 0;
        const m = parseInt(parts[1]) || 0;
        if (isPM && h < 12) h += 12;
        if (!isPM && h >= 1 && h <= 7) h += 12;
        return h * 60 + m;
    };

    const timeSlots = Array.from(timeSlotsMap.values())
        .sort((a, b) => parseTime(a.start) - parseTime(b.start));

    // Only take real (non-break) slots for rendering — breaks become a separator row
    const nonPartTwo = data.filter(d => !d.Is_Lab_Part2);

    const getCell = (day, slotObj) => {
        if (slotObj.isBreak) return { type: "BREAK" };
        const match = nonPartTwo.find(item => {
            const dayMatch  = String(item.Day || "").trim().substring(0, 3).toUpperCase()
                           === day.substring(0, 3).toUpperCase();
            const start     = String(item.Start_Time || "").trim();
            const end       = String(item.End_Time || "").trim();
            const keyMatch  = (end ? `${start} - ${end}` : start) === slotObj.label;
            return dayMatch && keyMatch;
        });
        if (!match) return null;
        const isLab = String(match.Course_Type || "").toLowerCase().includes("lab");
        return {
            type:       "CLASS",
            course:     match.Course_Name || match.Course_ID,
            room:       match.Room_No,
            instructor: match.Instructor_Name || match.Instructor_ID,
            batch:      isLab ? match.Batch_ID : null,
            isLab,
        };
    };

    return (
        <div className="bg-white rounded-[1.5rem] border border-gray-100 shadow-xl overflow-x-auto print:shadow-none print:border-none print:rounded-none">
            {/* ── Formal University Header ── */}
            <div className="min-w-[900px]">
                <div className="border-[1.5px] border-black flex border-b-0">
                    <div className="w-1/4 flex items-center justify-center border-r-[1.5px] border-black p-3">
                        <img src={logo} alt="Logo" className="h-16 object-contain" />
                    </div>
                    <div className="w-2/4 flex flex-col items-center justify-center text-center px-3 py-2 border-r-[1.5px] border-black">
                        <p className="text-[9px] italic font-serif">"Empowerment through quality technical education"</p>
                        <h2 className="text-sm font-black text-black uppercase leading-tight mt-1 tracking-tight">
                            Ajeenkya DY Patil School of Engineering
                        </h2>
                        <p className="text-[8px] font-bold text-gray-700">
                            Dr. D. Y. Patil Knowledge City, Charoli (Bk), Lohegaon, Pune – 412 105
                        </p>
                        <p className="text-[10px] font-black mt-1 uppercase border-t-[1.5px] border-black pt-1 w-full text-center tracking-tight">
                            Department of Computer Engineering
                        </p>
                    </div>
                    <div className="w-1/4 flex flex-col">
                        <div className="flex-1 border-b-[1.5px] border-black p-2 text-[9px] font-black uppercase flex items-center">Form No.: FE/01</div>
                        <div className="flex-1 p-2 text-[9px] font-black uppercase flex items-center">Revision: 01</div>
                    </div>
                </div>

                <div className="border-[1.5px] border-black p-2 flex justify-between items-center text-[10px] font-extrabold uppercase tracking-tight divide-x-[1.5px] divide-black bg-white">
                    <span className="flex-1 text-center">A.Y 2024-25</span>
                    <span className="flex-[2] text-center">Class Time Table — Division {division}</span>
                    <span className="flex-1 text-center">Sem – I</span>
                    <span className="flex-1 text-center font-serif normal-case italic px-2">w.e.f. 01/07/2024</span>
                </div>

                {/* ── Grid ── */}
                <table className="w-full border-[1.5px] border-black border-t-0 table-fixed bg-white">
                    <thead>
                        <tr className="bg-gray-50 border-b-[1.5px] border-black text-[9px] font-black uppercase tracking-wider h-11">
                            <th className="border-r-[1.5px] border-black p-2 w-[13%]">Time</th>
                            {FIXED_DAYS.map(d => (
                                <th key={d} className="border-r-[1.5px] border-black p-2 last:border-r-0">{d}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="text-[10px] text-gray-700">
                        {timeSlots.map(slotObj => (
                            <tr key={slotObj.label} className={`border-b-[1.5px] border-black last:border-0 ${slotObj.isBreak ? "h-10" : "h-[88px]"}`}>
                                <td className="border-r-[1.5px] border-black p-1 text-center font-black bg-gray-50 text-[8px] leading-tight align-middle w-[13%]">
                                    {slotObj.label}
                                </td>
                                {FIXED_DAYS.map(day => {
                                    const cell = getCell(day, slotObj);

                                    if (cell?.type === "BREAK") {
                                        if (day !== FIXED_DAYS[0]) return null;
                                        return (
                                            <td key={day} colSpan={FIXED_DAYS.length}
                                                className="bg-gray-50 text-center font-black uppercase tracking-[0.4em] text-gray-400 text-[9px] align-middle">
                                                ── LUNCH BREAK ──
                                            </td>
                                        );
                                    }

                                    if (cell?.type === "CLASS") {
                                        const cellBg = cell.isLab ? "bg-amber-50/60" : "bg-blue-50/30";
                                        const nameColor = cell.isLab ? "text-amber-800" : "text-[#1e3a8a]";
                                        return (
                                            <td key={day} className={`border-r-[1.5px] border-black last:border-r-0 p-1.5 text-center align-middle ${cellBg}`}>
                                                <div className="flex flex-col items-center gap-0.5">
                                                    {cell.isLab && <FaFlask className="text-amber-500 text-[8px]" />}
                                                    <div className={`font-black text-[9px] leading-tight ${nameColor}`}>
                                                        {cell.course}
                                                    </div>
                                                    <div className="text-gray-500 text-[8px]">{cell.instructor}</div>
                                                    <div className="text-gray-400 text-[8px] uppercase">
                                                        {cell.room}
                                                    </div>
                                                    {cell.isLab && cell.batch && (
                                                        <div className="text-[7px] font-black text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full mt-0.5">
                                                            Batch: {cell.batch}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                        );
                                    }

                                    return (
                                        <td key={day} className="border-r-[1.5px] border-black last:border-r-0 p-1 bg-white" />
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Legend */}
                <div className="px-4 py-2 flex gap-6 text-[9px] font-bold text-gray-400 border-t border-gray-100 print:hidden">
                    <span className="flex items-center gap-1.5">
                        <span className="w-3 h-3 rounded bg-blue-50/60 border border-blue-100 inline-block" />
                        Lecture
                    </span>
                    <span className="flex items-center gap-1.5">
                        <FaFlask className="text-amber-500" />
                        Lab (2-hr block · batch-specific)
                    </span>
                </div>
            </div>
        </div>
    );
}

// ─── Division Stat Card ───────────────────────────────────────────────────────
function DivisionCard({ division, result, onActivate, isActivating }) {
    const colors   = DIV_COLORS[division];
    const hc       = result?.hc_violations ?? "-";
    const ok       = hc === 0;
    const accuracy = typeof hc === "number"
        ? (ok ? 100 : Math.round(100 / (1 + hc)))
        : 0;

    return (
        <div className={`bg-white border-2 rounded-[2rem] p-6 shadow-lg transition-all
            ${ok ? "border-green-200 shadow-green-50" : "border-amber-200 shadow-amber-50"}`}>
            <div className="flex items-center gap-3 mb-4">
                <div className={`w-11 h-11 ${colors.bg} rounded-xl flex items-center justify-center text-white font-black text-xl shadow-md`}>
                    {division}
                </div>
                <div className="flex-1">
                    <p className="font-black text-sm text-gray-800">Division {division}</p>
                    <p className={`text-[10px] font-bold uppercase tracking-widest ${ok ? "text-green-500" : "text-amber-500"}`}>
                        {ok ? "✓ Zero Violations" : `⚠ ${hc} Violation${hc !== 1 ? "s" : ""}`}
                    </p>
                </div>
                {ok
                    ? <FaCheckCircle className="text-xl text-green-400" />
                    : <FaExclamationCircle className="text-xl text-amber-400" />
                }
            </div>

            {/* Accuracy ring */}
            <div className="flex justify-center my-3">
                <div className="relative w-24 h-24">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r="38" fill="none" stroke="#f3f4f6" strokeWidth="10" />
                        <circle cx="50" cy="50" r="38" fill="none"
                            stroke={ok ? "#22c55e" : accuracy >= 70 ? "#f59e0b" : "#ef4444"}
                            strokeWidth="10"
                            strokeDasharray={`${accuracy * 2.39} 239`}
                            strokeLinecap="round"
                            className="transition-all duration-1000" />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`text-xl font-black ${ok ? "text-green-500" : "text-amber-500"}`}>{accuracy}%</span>
                        <span className="text-[8px] font-black text-gray-400 uppercase">accuracy</span>
                    </div>
                </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-black uppercase mb-4">
                <div className="bg-gray-50 rounded-xl p-2">
                    <p className="text-gray-400 text-[8px]">HC Violations</p>
                    <p className={ok ? "text-green-500 text-base" : "text-red-500 text-base"}>{hc}</p>
                </div>
                <div className="bg-gray-50 rounded-xl p-2">
                    <p className="text-gray-400 text-[8px]">SC Score</p>
                    <p className="text-blue-500 text-base">{result?.sc_score ?? "-"}</p>
                </div>
            </div>

            {/* Activate button */}
            {result?.id && (
                <button
                    id={`activate-div-${division}`}
                    onClick={() => onActivate(result)}
                    disabled={!ok || isActivating}
                    className={`w-full py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-2
                        ${ok
                            ? `${colors.bg} text-white hover:opacity-90 shadow-lg`
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"}`}
                >
                    {ok
                        ? <><FaUnlock className="text-[10px]" /> Activate Division {division}</>
                        : <><FaLock className="text-[10px]" /> Fix Violations First</>
                    }
                </button>
            )}
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DivisionView() {
    const { uploadedFiles } = useOutletContext() || {};
    const uploadedCount     = Object.keys(uploadedFiles || {}).length;

    const [activeDiv,       setActiveDiv]       = useState("A");
    const [jobId,           setJobId]           = useState(null);
    const [jobStatus,       setJobStatus]       = useState(null);
    const [divResults,      setDivResults]      = useState({});
    const [allTimeslots,    setAllTimeslots]    = useState([]);
    const [generating,      setGenerating]      = useState(false);
    const [isReady,         setIsReady]         = useState(false);
    const [checking,        setChecking]        = useState(true);
    const [activating,      setActivating]      = useState(false);
    const pollRef = useRef(null);
    const [bestSets,        setBestSets]        = useState({});
    const [selectedAlt,     setSelectedAlt]     = useState({ A: 0, B: 0, C: 0 });

    /* ── Initial Load ── */
    useEffect(() => {
        const loadInitial = async () => {
            try {
                const rHealth = await fetch(`${API}/api/health`);
                const dHealth = await rHealth.json();
                const req = ["instructors","courses","rooms","timeslots","batches"];
                setIsReady(dHealth.counts && req.every(t => (dHealth.counts[t] || 0) > 0));

                // Fetch all timeslots once for the grid reference
                const tsR = await fetch(`${API}/api/validate`);
                const tsD = await tsR.json();
                if (tsD.all_timeslots) setAllTimeslots(tsD.all_timeslots);

                const rBest = await fetch(`${API}/api/best-division-timetables`);
                const dBest = await rBest.json();
                setBestSets(dBest || {});
            } catch (err) {
                console.error("Initial load error:", err);
            } finally {
                setChecking(false);
            }
        };
        loadInitial();
    }, []);

    const resultsRef = useRef(null);

    /* ── Poll job ── */
    useEffect(() => {
        if (!jobId || !generating) return;
        pollRef.current = setInterval(async () => {
            try {
                const r = await fetch(`${API}/api/division-jobs/${jobId}/status`);
                const d = await r.json();
                setJobStatus(d);
                if (d.division_results) setDivResults(d.division_results);
                if (d.all_timeslots) setAllTimeslots(d.all_timeslots);

                if (d.status === "complete" || d.status === "partial" || d.status === "failed") {
                    clearInterval(pollRef.current);
                    setGenerating(false);
                    const allOk = DIVISIONS.every(div => d.division_results?.[div]?.hc_violations === 0);
                    if (d.status === "failed") {
                        toast.error(`Generation failed: ${d.error}`);
                    } else {
                        if (allOk) {
                            toast.success("All 3 divisions generated with ZERO violations! 🎉");
                        } else {
                            toast("Generation complete. Some violations remain — review below.", { icon: "⚠️" });
                        }
                        // Smooth scroll to results after a short delay to let the UI update
                        setTimeout(() => {
                            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 100);
                    }
                }
            } catch (err) {
                console.error("Poll error:", err);
            }
        }, 2500);
        return () => clearInterval(pollRef.current);
    }, [jobId, generating]);

    /* ── Generate ── */
    const handleGenerate = async () => {
        setGenerating(true);
        setJobId(null);
        setJobStatus(null);
        // We no longer clear divResults, allTimeslots, or bestSets here
        // to keep the UI stable while the new run is starting.
        // They will be updated incrementally as the job progresses.
        setSelectedAlt({ A: 0, B: 0, C: 0 });
        try {
            // First run migration to classify courses/rooms
            await fetch(`${API}/api/migrate`, { method: "POST" });
            
            const r = await fetch(`${API}/api/generate-divisions`, {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({ pop_size: 100, generations: 200 }),
            });
            const d = await r.json();
            setJobId(d.job_id);
            toast.success("Genetic Algorithm started for Division A -> B -> C");
        } catch {
            setGenerating(false);
            toast.error("Cannot connect to backend. Is it running on port 8000?");
        }
    };

    /* ── Activate ── */
    const handleActivate = async (result) => {
        setActivating(true);
        try {
            await fetch(`${API}/api/division-solutions/${result.id}/activate`, {
                method:  "PATCH",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify({ run_id: result.run_id }),
            });
            toast.success(`Division ${result.division} activated successfully!`);
        } catch {
            toast.error("Activation failed.");
        } finally {
            setActivating(false);
        }
    };

    const loadBestFromGenerate = async () => {
        try {
            const r = await fetch(`${API}/api/best-division-timetables`);
            const d = await r.json();
            setBestSets(d || {});
            const next = {};
            ["A","B","C"].forEach(div => {
                const arr = (d && d[div]) || [];
                if (arr.length > 0) next[div] = arr[0];
            });
            setDivResults(next);
            setSelectedAlt({ A: 0, B: 0, C: 0 });
            toast.success("Loaded top 3 timetables per division from Generate Timetable");
        } catch {
            toast.error("Failed to load best timetables from Generate Timetable");
        }
    };

    const hasResults    = DIVISIONS.some(d => divResults[d]);
    const activeResult  = divResults[activeDiv];
    const progress      = generating ? Math.min(jobStatus?.progress || 0, 100) : 0;

    // Per-division progress while generating
    const divState = (div) => {
        const r = divResults[div];
        if (!r && !generating) return "idle";
        if (!r && generating)  return "pending";
        if (r.hc_violations === 0) return "valid";
        return "violations";
    };

    return (
        <div className="space-y-10 pb-20">

            {/* ── Page Header ── */}
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                <div>
                    <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">Class View</h1>
                    <p className="text-sm text-gray-400 font-bold uppercase tracking-widest mt-1">
                        Division A · B · C — Independent Conflict-Free Timetables
                    </p>
                </div>
                <div className="flex gap-3 flex-wrap print:hidden">
                    {hasResults && (
                        <button onClick={() => window.print()}
                            className="flex items-center gap-2 px-5 py-3 bg-white border border-gray-100 rounded-xl font-black text-xs uppercase tracking-widest text-[#1e3a8a] shadow-sm hover:shadow-md transition-all">
                            <FaPrint /> Print PDF
                        </button>
                    )}

                    {checking ? (
                        <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 text-gray-400 rounded-xl font-black text-xs uppercase">
                            <FaSpinner className="animate-spin" /> Checking…
                        </div>
                    ) : (isReady && uploadedCount >= 5) ? (
                        <button
                            id="generate-divisions-btn"
                            onClick={handleGenerate}
                            disabled={generating}
                            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all
                                ${generating
                                    ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                                    : "bg-[#1e3a8a] text-white hover:scale-105 shadow-xl shadow-blue-900/20"}`}>
                            {generating ? <FaSpinner className="animate-spin" /> : <FaPlay />}
                            {generating ? "Generating…" : hasResults ? "Re-Generate All" : "Generate All Divisions"}
                        </button>
                    ) : (
                        <div className="text-xs font-bold text-red-400 bg-red-50 px-5 py-3 rounded-xl border border-red-100 uppercase tracking-wider">
                            Upload all 5 data files first
                        </div>
                    )}
                    {!generating && (
                        <button
                            onClick={loadBestFromGenerate}
                            className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-100 rounded-xl font-black text-xs uppercase tracking-widest text-[#1e3a8a] shadow-sm hover:shadow-md transition-all">
                            <FaTrophy /> Load Top 3 From Generate
                        </button>
                    )}
                </div>
            </div>

            {/* ── Hard Constraint Rules ── */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-5 print:hidden">
                <p className="text-[10px] font-black text-blue-700 uppercase tracking-widest mb-3">
                    Hard Constraints Enforced (Zero Violations Required to Activate)
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                        "No professor double-booking (global, cross-division)",
                        "No room double-booking (global, cross-division)",
                        "No division slot overlap (one lecture per slot)",
                        "Room type must match course type",
                        "Labs = 2-hour consecutive block",
                        "Batch assigned to labs only",
                        "Room capacity ≥ student count",
                        "Valid subject–professor mappings only",
                    ].map(rule => (
                        <div key={rule} className="flex items-center gap-2 text-xs font-bold text-blue-700">
                            <span className="text-[8px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded-full flex-shrink-0">HC</span>
                            {rule}
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Content Area ── */}
            <div className="space-y-10 min-h-[600px] transition-all duration-500">
                
                {/* ── Idle State (Only if no results yet and not generating) ── */}
                {!generating && !hasResults && (
                    <div className="bg-white p-20 rounded-[3rem] border border-gray-100 shadow-sm text-center space-y-8 animate-in fade-in duration-700">
                        <div className="w-24 h-24 bg-blue-50 rounded-[2rem] flex items-center justify-center text-[#1e3a8a] text-4xl mx-auto shadow-inner">
                            <FaCogs />
                        </div>
                        <div className="space-y-3">
                            <h2 className="text-2xl font-black tracking-tight">Generate Division Timetables</h2>
                            <p className="text-sm text-gray-400 font-bold max-w-md mx-auto">
                                Click <span className="text-[#1e3a8a] font-black">"Generate All Divisions"</span> above to run the
                                Genetic Algorithm independently for Division A, B, and C.
                            </p>
                        </div>
                        <div className="flex justify-center gap-6">
                            {DIVISIONS.map(d => {
                                const c = DIV_COLORS[d];
                                return (
                                    <div key={d} className={`w-16 h-16 rounded-2xl ${c.light} ${c.text} flex items-center justify-center text-2xl font-black shadow-inner border ${c.border}`}>
                                        {d}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ── Progress Panel (Sticky or Compact when results exist) ── */}
                {generating && (
                    <div className={`bg-white rounded-[2.5rem] border border-gray-100 shadow-xl space-y-6 print:hidden animate-in slide-in-from-top duration-500 overflow-hidden ${hasResults ? "p-6" : "p-10"}`}>
                        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-6">
                                <div className="relative w-20 h-20 flex-shrink-0">
                                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                                        <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f4f6" strokeWidth="10" />
                                        <circle cx="50" cy="50" r="40" fill="none" stroke="#1e3a8a"
                                            strokeWidth="10"
                                            strokeDasharray={`${progress * 2.51} 251`}
                                            strokeLinecap="round"
                                            className="transition-all duration-700" />
                                    </svg>
                                    <div className="absolute inset-0 flex items-center justify-center font-black text-sm text-[#1e3a8a]">
                                        {progress}%
                                    </div>
                                </div>
                                <div>
                                    <h3 className="text-lg font-black leading-tight flex items-center gap-2">
                                        {hasResults ? "Updating Timetables..." : "Optimizing Divisions..."}
                                        <FaSpinner className="animate-spin text-blue-500 text-sm" />
                                    </h3>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">
                                        GA Search: Div A → B → C · Conflict Elimination
                                    </p>
                                </div>
                            </div>

                            {/* Per-division small status indicators */}
                            <div className="flex gap-3">
                                {DIVISIONS.map(div => {
                                    const state = divState(div);
                                    const r = divResults[div];
                                    const cfg = {
                                        idle:       { bg: "bg-gray-100",   tx: "text-gray-400",   label: "Wait" },
                                        pending:    { bg: "bg-blue-50",    tx: "text-blue-500",   label: "Run" },
                                        valid:      { bg: "bg-green-100",  tx: "text-green-600",  label: "OK" },
                                        violations: { bg: "bg-amber-100",  tx: "text-amber-600",  label: `${r?.hc_violations} HC` },
                                    }[state];
                                    return (
                                        <div key={div} className={`${cfg.bg} ${cfg.tx} rounded-xl px-4 py-2 text-center min-w-[70px] border border-transparent transition-all`}>
                                            <div className="text-lg font-black">{div}</div>
                                            <div className="text-[8px] font-black uppercase">{cfg.label}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Log (Only if full view or small expandable) */}
                        {jobStatus?.log?.length > 0 && (
                            <div className="max-h-24 overflow-y-auto bg-gray-50/50 rounded-xl p-3 font-mono text-[8px] space-y-0.5 border border-gray-100/50">
                                {jobStatus.log.slice(-8).map((entry, i) => (
                                    <div key={i} className="flex justify-between text-gray-400">
                                        {entry.msg
                                            ? <span className="text-blue-500 font-black">{entry.msg}</span>
                                            : <span>Div {entry.div}  Gen {entry.gen}: HC <span className={entry.hc === 0 ? "text-green-500" : "text-red-400"}>{entry.hc}</span> SC {entry.sc}</span>
                                        }
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* ── Results ── */}
                {hasResults && jobStatus?.status !== "failed" && (
                    <div ref={resultsRef} className={`space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 ${generating ? "opacity-60 grayscale-[0.2] pointer-events-none blur-[0.5px]" : ""}`}>
                        {/* All-valid banner */}
                        {DIVISIONS.every(d => divResults[d]?.hc_violations === 0) && (
                            <div className="flex items-center gap-4 bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-[2rem] px-8 py-5 shadow-lg shadow-green-50 print:hidden">
                                <FaTrophy className="text-3xl text-green-500 flex-shrink-0" />
                                <div>
                                    <p className="text-sm font-black text-green-700 uppercase tracking-widest leading-none">
                                        Conflict-Free Timetables Found! 🎉
                                    </p>
                                    <p className="text-xs font-bold text-green-500 mt-1">
                                        All divisions are 100% valid. Select a tab below to review and activate.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Stat cards row */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
                            {DIVISIONS.map(d => (
                                divResults[d] ? (
                                    <DivisionCard
                                        key={d}
                                        division={d}
                                        result={divResults[d]}
                                        onActivate={handleActivate}
                                        isActivating={activating}
                                    />
                                ) : (
                                    <div key={d} className="bg-gray-50 rounded-[2rem] p-6 border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-300 font-black text-sm">
                                        Division {d} — Not generated
                                    </div>
                                )
                            ))}
                        </div>

                        {/* Division tabs */}
                        <div className="print:hidden">
                            <div className="flex gap-2 flex-wrap mb-6">
                                {DIVISIONS.map(div => {
                                    const r = divResults[div];
                                    const ok = r?.hc_violations === 0;
                                    const c  = DIV_COLORS[div];
                                    return (
                                        <button
                                            key={div}
                                            id={`division-tab-${div}`}
                                            onClick={() => setActiveDiv(div)}
                                            className={`flex items-center gap-2 px-6 py-3 rounded-xl font-black text-sm uppercase tracking-wider transition-all
                                                ${activeDiv === div
                                                    ? `${c.bg} text-white shadow-lg scale-105`
                                                    : "bg-white border border-gray-100 text-gray-500 hover:border-blue-100"}`}
                                        >
                                            Division {div}
                                            {r && ok  && <FaCheckCircle className="text-xs text-green-300" />}
                                            {r && !ok && <FaExclamationCircle className="text-xs text-amber-300" />}
                                        </button>
                                    );
                                })}
                            </div>
                            
                            {bestSets[activeDiv]?.length > 1 && (
                                <div className="flex items-center gap-2 mb-4 bg-white/50 p-2 rounded-xl border border-gray-100 w-fit">
                                    <span className="text-[8px] font-black text-gray-400 uppercase ml-2 mr-2">Top Sets:</span>
                                    {bestSets[activeDiv].map((opt, idx) => (
                                        <button
                                            key={`${activeDiv}-alt-${idx}`}
                                            onClick={() => {
                                                setSelectedAlt(prev => ({ ...prev, [activeDiv]: idx }));
                                                setDivResults(prev => ({ ...prev, [activeDiv]: bestSets[activeDiv][idx] }));
                                            }}
                                            className={`px-3 py-1 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all
                                                ${selectedAlt[activeDiv] === idx
                                                    ? "bg-[#1e3a8a] text-white shadow-md"
                                                    : "bg-white border border-gray-100 text-gray-500 hover:bg-gray-50"}`}
                                        >
                                            Alt {idx + 1}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Error log for current tab */}
                            {activeResult && activeResult.error && (
                                <div className="mb-4 flex items-center gap-3 bg-red-50 border border-red-200 rounded-2xl px-6 py-4 animate-in slide-in-from-left">
                                    <FaExclamationCircle className="text-red-500 text-xl flex-shrink-0" />
                                    <div>
                                        <p className="text-sm font-black text-red-700 uppercase tracking-widest">Database Save Error</p>
                                        <p className="text-xs font-bold text-red-500 mt-0.5">{activeResult.error}</p>
                                    </div>
                                </div>
                            )}

                            {activeResult && activeResult.hc_violations > 0 && (
                                <div className="mb-4 flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-6 py-4 animate-in slide-in-from-left">
                                    <FaExclamationCircle className="text-amber-500 text-xl flex-shrink-0" />
                                    <div>
                                        <p className="text-sm font-black text-amber-700 leading-none">
                                            {activeResult.hc_violations} Conflict{activeResult.hc_violations !== 1 ? "s" : ""} Found
                                        </p>
                                        <p className="text-xs font-bold text-amber-500 mt-1">
                                            Reviewing best possible attempt. You can activate once zero violations are reached.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeResult
                                ? <ClassTimetableGrid 
                                    data={activeResult.timetable_json || []} 
                                    division={activeDiv} 
                                    allTimeslots={allTimeslots}
                                  />
                                : (
                                    <div className="text-center text-gray-300 p-20 border-2 border-dashed border-gray-100 rounded-2xl font-black">
                                        Division {activeDiv} timetable not available in this run.
                                    </div>
                                )
                            }
                        </div>

                        {/* Print layout: all 3 divisions */}
                        <div className="hidden print:block space-y-12">
                            {DIVISIONS.map(div => {
                                const r = divResults[div];
                                if (!r?.timetable_json?.length) return null;
                                return (
                                    <div key={div} className="break-after-page">
                                        <ClassTimetableGrid 
                                            data={r.timetable_json} 
                                            division={div} 
                                            allTimeslots={allTimeslots}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ── Error State ── */}
                {jobStatus?.status === "failed" && !hasResults && (
                    <div className="bg-red-50 border border-red-200 rounded-[2rem] p-10 text-center animate-in zoom-in">
                        <FaExclamationCircle className="text-red-500 text-5xl mx-auto mb-4" />
                        <h2 className="text-xl font-black text-red-700 uppercase">Search Failed</h2>
                        <p className="text-sm font-bold text-red-500 mt-2 max-w-md mx-auto">
                            Constraints are too restrictive. Please check your course loads and room availability.
                        </p>
                    </div>
                )}
            </div>

        </div>
    );
}
