import React, { useState, useMemo } from 'react';
import { FaBook, FaCog, FaGraduationCap, FaCheck, FaCalendarAlt, FaClock, FaUser, FaMapMarkerAlt, FaExclamationTriangle, FaArrowLeft, FaDownload, FaTrophy, FaPrint } from 'react-icons/fa';
import logo from "../assets/logo.png";
import AcademicHeader from './AcademicHeader';
import { getAcademicStatus, DEFAULT_CONFIG } from '../lib/academicCalendar';



const TimetableUI = ({ 
  onGenerate, 
  isReady, 
  isLoading, 
  solutions, 
  selectedSolution, 
  setSelectedSolution,
  jobStatus,
  generating,
  onActivate
}) => {
  // 1. Dynamic Academic Analysis
  const academicStatus = useMemo(() => getAcademicStatus(), []);
  
  const [semester, setSemester] = useState(academicStatus.semesterType); // Default to current semester
  const [selectedYear, setSelectedYear] = useState(null); // 'SE', 'TE', 'BE'
  const [viewMode, setViewMode] = useState('weekly'); // 'daily' or 'weekly'
  const [activeDay, setActiveDay] = useState('Monday');

  const years = [
    { id: 'SE', label: 'SE (Second Year)', icon: <FaBook className="text-4xl text-blue-500" /> },
    { id: 'TE', label: 'TE (Third Year)', icon: <FaCog className="text-4xl text-blue-500" /> },
    { id: 'BE', label: 'BE (Final Year)', icon: <FaGraduationCap className="text-4xl text-blue-500" /> },
  ];


  const handleGenerateClick = (yearId) => {
    setSelectedYear(yearId);
    if (onGenerate) onGenerate(yearId, semester);
  };

  const renderSelectionUI = () => (
    <div className="max-w-4xl mx-auto p-6 animate-in fade-in slide-in-from-bottom-4 duration-500 print:hidden">
      <div className="bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-gray-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-blue-100 p-6">
          <h2 className="text-2xl font-bold text-center text-blue-900 tracking-tight uppercase">Generate Timetable</h2>
        </div>

        <div className="p-8 space-y-12">
          {/* Semester Selection */}
          <div className="space-y-6">
            <div className="flex items-center justify-center gap-4">
              <div className="h-px bg-gray-200 flex-grow max-w-[150px]"></div>
              <span className="text-sm font-semibold text-gray-500 uppercase tracking-widest">Semester Selection</span>
              <div className="h-px bg-gray-200 flex-grow max-w-[150px]"></div>
            </div>

            <div className="flex justify-center">
              <div className="inline-flex p-1 bg-gray-100 rounded-full border border-gray-200 shadow-inner">
                <button
                  onClick={() => setSemester('odd')}
                  className={`flex items-center gap-2 px-8 py-3 rounded-full text-sm font-bold transition-all duration-300 ${
                    semester === 'odd'
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${semester === 'odd' ? 'border-white bg-white' : 'border-gray-300'}`}>
                    {semester === 'odd' && <FaCheck className="text-blue-600 text-[8px]" />}
                  </div>
                  Odd Semester
                </button>
                <button
                  onClick={() => setSemester('even')}
                  className={`flex items-center gap-2 px-8 py-3 rounded-full text-sm font-bold transition-all duration-300 ${
                    semester === 'even'
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${semester === 'even' ? 'border-white bg-white' : 'border-gray-300'}`}>
                    {semester === 'even' && <FaCheck className="text-blue-600 text-[8px]" />}
                  </div>
                  Even Semester
                </button>
              </div>
            </div>
          </div>

          {/* Year Selection */}
          <div className="space-y-8">
            <h3 className="text-xl font-bold text-center text-blue-900">Choose Year to Generate Timetable</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {years.map((year) => (
                <div
                  key={year.id}
                  className="group bg-white rounded-2xl border border-gray-200 p-6 flex flex-col items-center gap-6 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:border-blue-200"
                >
                  <div className="w-full text-center py-2 bg-gray-50 rounded-lg border-b border-gray-100 mb-2">
                    <span className="text-sm font-bold text-blue-900 uppercase">{year.label}</span>
                  </div>
                  
                  <div className="p-6 bg-blue-50 rounded-2xl group-hover:bg-blue-100 transition-colors duration-300 relative">
                    {year.icon}
                    <div className="absolute -bottom-2 -right-2 bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-lg">
                      {year.id}
                    </div>
                  </div>

                  <button
                    onClick={() => handleGenerateClick(year.id)}
                    disabled={!isReady || generating}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-lg shadow-blue-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Generate {year.id} Timetable
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Area / Progress */}
        <div className="min-h-[80px] bg-gray-50/50 border-t border-gray-100 flex items-center justify-center p-6">
           {generating && jobStatus ? (
             <div className="w-full max-w-md space-y-4">
               <div className="flex items-center justify-between text-xs font-black text-blue-900 uppercase tracking-widest">
                 <span>Optimizing Schedules...</span>
                 <span>{jobStatus.progress}%</span>
               </div>
               <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden shadow-inner">
                 <div 
                   className="h-full bg-blue-600 rounded-full transition-all duration-500 shadow-[0_0_15px_rgba(37,99,235,0.5)]"
                   style={{ width: `${jobStatus.progress}%` }}
                 ></div>
               </div>
             </div>
           ) : !isReady && (
             <div className="flex items-center gap-3 text-red-500 bg-red-50 px-6 py-3 rounded-2xl border border-red-100 animate-pulse">
               <FaExclamationTriangle />
               <span className="text-xs font-black uppercase tracking-widest">Missing data files. Please upload them first.</span>
             </div>
           )}
        </div>
      </div>
    </div>
  );

  const timetableGrid = useMemo(() => {
    if (!selectedSolution) return null;
    
    const data = selectedSolution.timetable_json || [];
    const dayOrder = { "Monday": 1, "Tuesday": 2, "Wednesday": 3, "Thursday": 4, "Friday": 5, "Saturday": 6, "Sunday": 7 };
    const days = [...new Set(data.map(d => String(d.Day || "").trim()).filter(Boolean))]
        .sort((a, b) => (dayOrder[a] || 99) - (dayOrder[b] || 99));

    if (days.length === 0) days.push("Monday", "Tuesday", "Wednesday", "Thursday", "Friday");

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
        if (!isPM && h >= 1 && h <= 7) h += 12;
        return h * 60 + m;
    };

    const timeSlots = Array.from(timeSlotsMap.values())
        .sort((a, b) => parseTime(a.start) - parseTime(b.start));

    const getCell = (day, slotObj) => {
        if (slotObj.isBreak) return { type: "BREAK", label: "BREAK" };
        const slotData = data.find(item => {
            if (!item) return false;
            const itemDay = String(item.Day || "").trim();
            const dayMatch = itemDay.substring(0,3).toUpperCase() === day.substring(0,3).toUpperCase();
            const start = String(item.Start_Time || "").trim();
            const end   = String(item.End_Time || "").trim();
            const itemKey = end ? `${start} - ${end}` : start;
            return dayMatch && itemKey === slotObj.label;
        });

        if (!slotData) return null;
        return {
            type: "CLASS",
            course: slotData.Course_Name || slotData.Title || slotData.Course_ID,
            room: slotData.Room_No,
            batch: slotData.Batch_ID,
            instructor: slotData.Instructor_Name || slotData.Name || slotData.Instructor_ID,
            category: String(slotData.Course_Type || "").toLowerCase().includes("lab") ? "Lab" : "Core"
        };
    };

    const displayedDays = viewMode === 'daily' ? [activeDay] : days;

    // 2. Dynamic Analysis for Selected Semester
    const selectedStatus = getAcademicStatus(
        semester === 'odd' ? new Date(new Date().getFullYear(), 8, 1) : new Date(new Date().getFullYear(), 1, 1)
    );

    return (
      <div className="max-w-7xl mx-auto p-4 space-y-6 animate-in fade-in duration-500 print:p-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSelectedSolution(null)}
              className="p-3 hover:bg-gray-100 rounded-full transition-colors"
            >
              <FaArrowLeft className="text-gray-500" />
            </button>
            <div>
              <h2 className="text-2xl font-black text-blue-900 tracking-tight uppercase">
                {selectedYear} Timetable Review
              </h2>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded uppercase tracking-widest border border-blue-100">
                  {selectedStatus.ay}
                </span>
                <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-widest border border-emerald-100">
                  {selectedStatus.semesterLabel}
                </span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2 bg-gray-100 p-1 rounded-xl border border-gray-200">
            <button 
              onClick={() => setViewMode('weekly')}
              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'weekly' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-blue-600'}`}
            >
              Weekly
            </button>
            <button 
              onClick={() => setViewMode('daily')}
              className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'daily' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-blue-600'}`}
            >
              Daily
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 px-6 py-3 bg-white border border-gray-200 rounded-xl font-bold text-xs uppercase tracking-widest text-blue-900 shadow-sm hover:shadow-md transition-all"
            >
              <FaPrint /> Export PDF
            </button>
            <button 
              onClick={() => onActivate && onActivate(selectedSolution)}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 rounded-xl font-bold text-xs uppercase tracking-widest text-white shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all"
            >
              <FaCheck /> Activate
            </button>
          </div>
        </div>

        {viewMode === 'daily' && (
          <div className="flex overflow-x-auto gap-2 pb-2 scrollbar-hide print:hidden">
            {days.map(day => (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border ${activeDay === day ? 'bg-blue-600 text-white border-blue-600 shadow-lg' : 'bg-white text-gray-500 border-gray-100 hover:border-blue-200'}`}
              >
                {day}
              </button>
            ))}
          </div>
        )}

        {/* --- OFFICIAL TEMPLATE START --- */}
        <div className="official-template bg-white p-4 md:p-8 rounded-[2rem] border border-gray-100 shadow-2xl overflow-x-auto print:p-0 print:shadow-none print:border-none print:rounded-none">
            {/* Header Block */}
            <div className="border-[1.5px] border-black p-4 mb-0 flex border-b-0 min-w-[1000px]">
                <div className="w-1/4 flex flex-col items-center justify-center border-r-[1.5px] border-black pr-4">
                    <img src={logo} alt="University Logo" className="h-20 object-contain" />
                </div>
                <div className="w-2/4 flex flex-col items-center justify-center text-center px-4">
                    <p className="text-[10px] italic font-serif leading-none">"Empowerment through quality technical education"</p>
                    <h2 className="text-xl font-black text-black uppercase leading-tight mt-1 tracking-tight">Ajeenkya DY Patil School of Engineering</h2>
                    <p className="text-[9px] font-bold text-gray-800">Dr. D. Y. Patil Knowledge City, Charoli (Bk), Lohegaon, Pune - 412 105</p>
                    <p className="text-sm font-black mt-1 uppercase border-t-[1.5px] border-black pt-1 w-full text-center tracking-tight">Department of Computer Engineering</p>
                </div>
                <div className="w-1/4 flex flex-col border-l-[1.5px] border-black">
                    <div className="flex-1 border-b-[1.5px] border-black p-2 text-[10px] font-black uppercase flex items-center">Form No.: FE/01</div>
                    <div className="flex-1 p-2 text-[10px] font-black uppercase flex items-center">Revision: 01</div>
                </div>
            </div>

            {/* Sub-Header Row */}
            <div className="border-[1.5px] border-black p-2 flex justify-between items-center text-sm font-extrabold uppercase tracking-tight divide-x-[1.5px] divide-black bg-white min-w-[1000px]">
                <span className="flex-1 text-center">{selectedStatus.ay}</span>
                <span className="flex-[2] text-center">Class Time Table</span>
                <span className="flex-1 text-center">{selectedStatus.semesterLabel}</span>
                <span className="flex-1 text-center font-serif normal-case italic px-2">w. e. f. {selectedStatus.dates.formatted.semesterStart}</span>
            </div>

            {/* Main Table */}
            <table className="w-full border-[1.5px] border-black border-t-0 table-fixed bg-white min-w-[1000px]">
                <thead>
                    <tr className="bg-gray-50 border-b-[1.5px] border-black text-[10px] font-black uppercase tracking-wider h-14">
                        <th className="border-r-[1.5px] border-black p-2 w-20">Time</th>
                        {displayedDays.map(day => (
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
                            {displayedDays.map(day => {
                                const content = getCell(day, slotObj);
                                if (content?.type === "BREAK") {
                                    if (day !== displayedDays[0]) return null; 
                                    return (
                                        <td key={`${day}-${slotObj.label}`} colSpan={displayedDays.length} className="bg-gray-50/10 p-2 text-center font-black uppercase tracking-[0.5em] text-gray-400 text-[10px] h-12">
                                            {content.label}
                                        </td>
                                    );
                                }
                                if (content?.type === "CLASS") {
                                    return (
                                        <td key={`${day}-${slotObj.label}`} className="border-r-[1.5px] border-black p-2 text-center bg-blue-50/30 group relative">
                                            <div className="space-y-1">
                                                <div className="text-[#1e3a8a] font-black uppercase text-[10px] leading-tight">
                                                    {content.course}
                                                </div>
                                                <div className="text-gray-500 text-[9px] uppercase">Room: {content.room}</div>
                                                {content.batch && (
                                                    <div className="text-[9px] font-black text-[#cba25d]">Batch: {content.batch}</div>
                                                )}
                                                <div className="text-[8px] italic text-gray-400">{content.instructor}</div>
                                            </div>
                                            {/* Tooltip for web view */}
                                            <div className="absolute inset-0 bg-blue-900/90 rounded-none p-4 text-white opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-center gap-1 z-10 pointer-events-none print:hidden">
                                                <p className="text-[10px] font-black uppercase border-b border-blue-700 pb-1">{content.course}</p>
                                                <p className="text-[8px] flex items-center gap-2"><FaUser /> {content.instructor}</p>
                                                <p className="text-[8px] flex items-center gap-2"><FaMapMarkerAlt /> Room {content.room}</p>
                                                {content.batch && <p className="text-[8px] flex items-center gap-2"><FaGraduationCap /> Batch {content.batch}</p>}
                                            </div>
                                        </td>
                                    );
                                }
                                return <td key={`${day}-${slotObj.label}`} className="border-r-[1.5px] border-black p-2 last:border-0"></td>;
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
            
            {/* Dynamic Academic Timeline */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4 border-[1.5px] border-black p-4 bg-gray-50/50 print:border-t-0">
                <div className="space-y-1">
                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Semester Duration</p>
                    <p className="text-xs font-bold text-black">{selectedStatus.dates.formatted.semesterStart} - {selectedStatus.dates.formatted.semesterEnd}</p>
                </div>
                <div className="space-y-1 border-l-[1.5px] border-black pl-4 md:border-l-[1.5px]">
                    <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest">Tentative Exams</p>
                    <p className="text-xs font-bold text-black">{selectedStatus.dates.formatted.examStart}</p>
                </div>
                <div className="space-y-1 border-l-[1.5px] border-black pl-4 md:border-l-[1.5px]">
                    <p className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Result Declaration</p>
                    <p className="text-xs font-bold text-black">{selectedStatus.dates.formatted.results}</p>
                </div>
                <div className="space-y-1 border-l-[1.5px] border-black pl-4 md:border-l-[1.5px]">
                    <p className="text-[9px] font-black text-emerald-500 uppercase tracking-widest">Academic Year</p>
                    <p className="text-xs font-bold text-black">{selectedStatus.ay}</p>
                </div>
            </div>
        </div>

        {/* --- OFFICIAL TEMPLATE END --- */}
      </div>
    );
  }, [selectedSolution, viewMode, activeDay, semester, selectedYear]);

  return (
    <div className="min-h-screen bg-gray-50/50 py-12 print:bg-white print:py-0 print:min-h-0">
      <div className="max-w-7xl mx-auto px-6">
        <AcademicHeader className="print:hidden" />
      </div>
      {!selectedSolution ? (

        <>
          {renderSelectionUI()}
          {solutions.length > 0 && (
            <div className="max-w-7xl mx-auto px-6 mt-16 space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700 print:hidden">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-blue-900 uppercase tracking-tight">Generated Solutions</h2>
                <span className="px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-black uppercase tracking-widest border border-blue-100">
                  {solutions.length} Candidates Found
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {solutions.map((sol, idx) => {
                  const isBest = idx === 0;
                  const accuracy = sol.hc_violations === 0 ? 100 : Math.round(100 / (1 + sol.hc_violations));
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedSolution(sol)}
                      className={`group relative bg-white p-8 rounded-[2.5rem] border-2 transition-all cursor-pointer hover:shadow-2xl hover:-translate-y-2
                        ${isBest ? "border-amber-300 shadow-xl shadow-amber-50" : "border-gray-100 hover:border-blue-200"}`}
                    >
                      {isBest && (
                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-amber-400 to-yellow-400 text-white px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg flex items-center gap-1.5">
                          <FaTrophy /> Best Candidate
                        </div>
                      )}
                      
                      <div className="flex justify-between items-center mb-6">
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest text-white ${isBest ? "bg-amber-400" : "bg-blue-600"}`}>
                          Rank {sol.rank}
                        </span>
                        <div className="text-right">
                          <p className="text-[9px] font-black text-gray-400 uppercase">Conflicts</p>
                          <p className={`text-sm font-black ${sol.hc_violations === 0 ? "text-green-500" : "text-red-500"}`}>
                            {sol.hc_violations}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-center my-6">
                        <div className="relative w-24 h-24">
                          <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="40" fill="none" stroke="#f3f4f6" strokeWidth="8" />
                            <circle
                              cx="50" cy="50" r="40" fill="none"
                              stroke={accuracy === 100 ? "#22c55e" : accuracy >= 80 ? "#f59e0b" : "#ef4444"}
                              strokeWidth="8"
                              strokeDasharray={`${accuracy * 2.513} 251.3`}
                              strokeLinecap="round"
                              className="transition-all duration-1000"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-black text-blue-900">{accuracy}%</span>
                            <span className="text-[8px] font-black text-gray-400 uppercase">Score</span>
                          </div>
                        </div>
                      </div>

                      <button className="w-full py-3 bg-gray-50 text-blue-900 group-hover:bg-blue-600 group-hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                        View Details
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : timetableGrid}
    </div>
  );
};

export default TimetableUI;
