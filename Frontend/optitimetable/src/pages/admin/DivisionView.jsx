import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { FaFileAlt, FaPrint, FaRegCalendarAlt, FaExclamationCircle } from "react-icons/fa";
import logo from "../../assets/logo.png";

const TimetableGrid = ({ data, selectedBatch }) => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const timeSlots = [
        "09:00 - 10:00", "10:00 - 11:00", "11:00 - 12:00", 
        "12:00 - 01:00", "01:00 - 02:00", "02:00 - 03:00", 
        "03:00 - 04:00", "04:00 - 05:00"
    ];

    const getCell = (day, time) => {
        let targetHour = parseInt(time.split(":")[0]);
        if (targetHour < 8) targetHour += 12;

        const slotData = data.find(item => {
            const itemDay = String(item.Day || "").trim();
            const dayMatch = itemDay.substring(0,3).toUpperCase() === day.toUpperCase();
            const itemStartTime = String(item.Start_Time || "");
            let itemHour = parseInt(itemStartTime.split(":")[0]);
            if (itemStartTime.includes("PM") && itemHour !== 12) itemHour += 12;
            return dayMatch && itemHour === targetHour;
        });

        if (!slotData) return null;
        return {
            type: "CLASS",
            course: slotData.Course_Name || slotData.Title || slotData.Course_ID,
            room: slotData.Room_No,
            instructor: slotData.Instructor_Name || slotData.Name || slotData.Instructor_ID,
            batch: slotData.Batch_ID,
            courseType: slotData.Course_Type
        };
    };

    const Row = ({ day }) => {
        let cellsHTML = [];
        let skip = 0;
        
        for (let i = 0; i < timeSlots.length; i++) {
            if (skip > 0) {
                skip--;
                continue;
            }
            
            const time = timeSlots[i];
            if (time === "12:00 - 01:00") {
                 if (day === "Mon") {
                     cellsHTML.push(
                         <td key="lunch" rowSpan={5} className="border-r-[1.5px] border-b-[1.5px] border-black p-0 text-center align-middle w-12 bg-white">
                            <div style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }} className="font-extrabold text-[10px] uppercase tracking-[0.3em] text-black m-auto h-full flex items-center justify-center py-4">
                                LUNCH BREAK
                            </div>
                         </td>
                     )
                 }
                 continue;
            }
            
            const content1 = getCell(day, timeSlots[i]);
            let colSpan = 1;
            
            while (i + colSpan < timeSlots.length && timeSlots[i + colSpan] !== "12:00 - 01:00") {
                const contentNext = getCell(day, timeSlots[i + colSpan]);
                if (content1 && contentNext && content1.type === "CLASS" && contentNext.type === "CLASS" 
                    && content1.course === contentNext.course && content1.room === contentNext.room && content1.batch === contentNext.batch) {
                    colSpan++;
                } else {
                    break;
                }
            }
            
            if (content1?.type === "CLASS") {
                cellsHTML.push(
                    <td key={time} colSpan={colSpan} className="border-r-[1.5px] border-b-[1.5px] border-black p-2 text-center align-middle bg-white">
                        <div className="flex flex-col items-center justify-center h-full space-y-1.5 min-h-[5rem]">
                            <div className="text-[#1e3a8a] font-black text-[10px] leading-snug px-1 max-w-[12rem] mx-auto">{content1.course}</div>
                            <div className="text-gray-500 font-semibold text-[9px]">{content1.instructor}</div>
                            <div className="flex justify-between w-full px-2 text-[8px] font-black mt-auto pt-1 text-gray-300">
                                <span className="text-gray-800">{content1.room}</span>
                                {String(content1.courseType || "").toLowerCase().includes("lab") && (
                                    <span>{content1.batch}</span>
                                )}
                            </div>
                        </div>
                    </td>
                );
            } else {
                cellsHTML.push(
                    <td key={time} colSpan={colSpan} className="border-r-[1.5px] border-b-[1.5px] border-black p-2 bg-white"></td>
                );
            }
            
            skip = colSpan - 1;
        }
        
        return cellsHTML;
    };

    return (
        <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-2xl overflow-x-auto print:p-0 print:shadow-none print:border-none print:rounded-none">
            <table className="w-full border-collapse border-[1.5px] border-black text-center table-fixed min-w-[1050px] bg-white">
                <thead>
                    <tr className="border-[1.5px] border-black bg-white">
                        <th colSpan="9" className="p-0 border-b-[1.5px] border-black">
                            <div className="flex justify-between items-stretch">
                                <div className="w-1/4 flex justify-center items-center border-r-[1.5px] border-black p-4">
                                    <img src={logo} alt="Logo" className="h-16 object-contain" />
                                </div>
                                <div className="w-2/4 flex flex-col items-center justify-center py-3">
                                    <h1 className="text-lg font-black uppercase tracking-wide text-black">Ajeenkya DY Patil School of Engineering</h1>
                                    <p className="text-[10px] font-black uppercase mt-1 text-black">Department of Computer Engineering</p>
                                    <div className="border-t-[1.5px] border-black mt-2 mx-auto w-3/4"></div>
                                    <p className="text-sm font-black uppercase mt-2 text-black">MASTER TIMETABLE {selectedBatch ? `- ${selectedBatch}` : ''}</p>
                                </div>
                                <div className="w-1/4 flex flex-col justify-center text-left p-4 border-l-[1.5px] border-black text-[10px] font-black uppercase tracking-wider text-black">
                                    <p className="border-b-[1.5px] border-black pb-2 mb-2 w-full">FORM NO.: IT-01</p>
                                    <p>REVISION: 2</p>
                                </div>
                            </div>
                        </th>
                    </tr>
                    <tr className="text-[10px] font-black uppercase border-[1.5px] border-black bg-white text-black">
                        <th className="border-r-[1.5px] border-black p-3 w-16 align-middle">DAY</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">09:00 -<br/>10:00</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">10:00 -<br/>11:00</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">11:00 -<br/>12:00</th>
                        <th className="border-r-[1.5px] border-black p-1 w-12 text-[9px] leading-tight align-middle">12:00 -<br/>01:00</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">01:00 -<br/>02:00</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">02:00 -<br/>03:00</th>
                        <th className="border-r-[1.5px] border-black p-2 w-[12%]">03:00 -<br/>04:00</th>
                        <th className="border-b-0 p-2 w-[12%]">04:00 -<br/>05:00</th>
                    </tr>
                </thead>
                <tbody>
                    {days.map((day) => (
                        <tr key={day} className="border-b-[1.5px] border-black last:border-0 h-[100px]">
                            <td className="border-r-[1.5px] border-b-[1.5px] border-black p-2 font-black text-xs uppercase bg-white">{day}</td>
                            <Row day={day} />
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default function DivisionView() {
    const [activeTimetable, setActiveTimetable] = useState(null);
    const [batches, setBatches] = useState([]);
    const [selectedBatch, setSelectedBatch] = useState("");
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
            const uniqueBatches = Array.from(new Set(data.timetable_json.map(i => i.Batch_ID))).sort();
            setBatches(uniqueBatches);
        }
        setLoading(false);
    };

    const filteredData = activeTimetable?.filter(item => item.Batch_ID === selectedBatch) || [];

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
                    <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">Class View</h1>
                    <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2">Division Student Schedules</p>
                </div>

                <div className="flex gap-4 w-full md:w-auto">
                    <select 
                        value={selectedBatch} 
                        onChange={(e) => setSelectedBatch(e.target.value)}
                        className="flex-1 md:w-64 px-6 py-4 bg-white border-2 border-gray-50 rounded-2xl font-black text-xs uppercase tracking-widest text-[#1e3a8a] outline-none focus:border-[#1e3a8a] transition-all"
                    >
                        <option value="">Select Division / Batch</option>
                        {batches.map(id => <option key={id} value={id}>{id}</option>)}
                    </select>
                    <button onClick={() => window.print()} className="px-8 py-4 bg-[#1e3a8a] text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-blue-900/20 hover:scale-105 transition-all">
                        <FaPrint className="inline mr-2" /> Print PDF
                    </button>
                </div>
            </div>

            {selectedBatch ? (
                <TimetableGrid data={filteredData} selectedBatch={selectedBatch} />
            ) : (
                <div className="bg-white p-20 rounded-[3.5rem] border-2 border-dashed border-gray-100 text-center space-y-6">
                    <FaRegCalendarAlt className="text-6xl text-gray-100 mx-auto" />
                    <h2 className="text-xl font-black text-gray-300 uppercase tracking-tighter">Please select a Division to view the class schedule</h2>
                </div>
            )}
        </div>
    );
}
