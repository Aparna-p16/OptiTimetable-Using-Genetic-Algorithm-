import { useState, useEffect } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { FaCloudUploadAlt, FaFileExcel, FaFileCsv, FaCheckCircle, FaCalendarAlt, FaChalkboardTeacher, FaDoorOpen, FaShieldAlt, FaFile, FaSync, FaArrowRight, FaTimesCircle } from "react-icons/fa";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { supabase } from "../../lib/supabaseClient";

const ACCEPTED = ".xlsx,.xls,.csv";

const fileTypes = [
  { id: 'instructors', name: "Faculty / Instructors",  accept: ACCEPTED, icon: <FaChalkboardTeacher className="text-green-500" /> },
  { id: 'courses',     name: "Courses & Subjects",     accept: ACCEPTED, icon: <FaFile className="text-blue-500" /> },
  { id: 'rooms',       name: "Classrooms / Labs",      accept: ACCEPTED, icon: <FaDoorOpen className="text-purple-500" /> },
  { id: 'timeslots',   name: "Daily Timeslots",        accept: ACCEPTED, icon: <FaCalendarAlt className="text-orange-500" /> },
  { id: 'batches',     name: "Student Batches",        accept: ACCEPTED, icon: <FaShieldAlt className="text-red-500" /> },
];

const normalizeHeader = (header) => {
  const h = String(header).toLowerCase().trim().replace(/[\s\-\/]/g, '_');
  const mapping = {
    course_id: "Course_ID", courseid: "Course_ID", course: "Course_ID",
    course_name: "Course_Name", subject: "Course_Name", name_of_the_subject: "Course_Name",
    title_of_the_course: "Course_Name", course_title: "Course_Name",
    credits_hrs: "Credits_Hrs", credit_hours: "Credits_Hrs", credits: "Credits_Hrs", hours: "Credits_Hrs",
    course_type: "Course_Type", session_type: "Course_Type",
    required_room_type: "Required_Room_Type",
    instructor_id: "Instructor_ID", instructorid: "Instructor_ID", instructor: "Instructor_ID",
    notation: "Instructor_ID", faculty_id: "Instructor_ID",
    instructor_name: "Instructor_Name", faculty: "Instructor_Name", faculty_name: "Instructor_Name",
    name: "Instructor_Name",
    room_no: "Room_No", roomno: "Room_No", room: "Room_No", room_number: "Room_No",
    room_type: "Room_Type", capacity: "Capacity",
    batch_id: "Batch_ID", batchid: "Batch_ID", batch: "Batch_ID", year: "Batch_ID", division: "Batch_ID",
    batch_name: "Batch_Name",
    total_students: "Total_Students", student_count: "Total_Students", students: "Total_Students",
    slot_id: "Slot_ID", slotid: "Slot_ID", slot: "Slot_ID",
    day: "Day", start_time: "Start_Time", end_time: "End_Time", is_break: "Is_Break",
  };
  return mapping[h] || header;
};

const tableSchemas = {
  instructors: ['Instructor_ID', 'Instructor_Name'],
  courses:     ['Course_ID', 'Course_Name', 'Credits_Hrs', 'Course_Type', 'Required_Room_Type'],
  rooms:       ['Room_No', 'Room_Type', 'Capacity'],
  timeslots:   ['Slot_ID', 'Day', 'Start_Time', 'End_Time', 'Is_Break'],
  batches:     ['Batch_ID', 'Batch_Name', 'Total_Students'],
};

const pkMap = {
  instructors: 'Instructor_ID', courses: 'Course_ID',
  rooms: 'Room_No', timeslots: 'Slot_ID', batches: 'Batch_ID',
};

export default function FileManagement() {
  const { uploadedFiles, setUploadedFiles } = useOutletContext();
  const [uploading, setUploading]       = useState(null);
  const [validation, setValidation]     = useState({ valid: false, errors: [], warnings: [] });
  const [isValidating, setIsValidating] = useState(false);

  useEffect(() => { validateData(); }, [uploadedFiles]);



  const validateData = async () => {
    setIsValidating(true);
    try {
      const res  = await fetch("http://localhost:8000/api/validate");
      const data = await res.json();
      setValidation(data);
    } catch (e) { console.error("Validation failed:", e); }
    finally { setIsValidating(false); }
  };

  const parseFile = (file) =>
    new Promise((resolve, reject) => {
      const ext = file.name.split('.').pop().toLowerCase();

      if (ext === 'csv') {
        // CSV → PapaParse
        Papa.parse(file, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => {
            resolve(results.data.map(row => {
              const out = {};
              Object.entries(row).forEach(([k, v]) => { out[normalizeHeader(k)] = v; });
              return out;
            }));
          },
          error: reject,
        });
      } else {
        // Excel (.xlsx / .xls) → SheetJS
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const wb   = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
            const ws   = wb.Sheets[wb.SheetNames[0]];
            const json = XLSX.utils.sheet_to_json(ws, { defval: "" });
            resolve(json.map(row => {
              const out = {};
              Object.entries(row).forEach(([k, v]) => { out[normalizeHeader(k)] = v; });
              return out;
            }));
          } catch (err) { reject(err); }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      }
    });

  const handleFileUpload = async (typeId, file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      alert(`Please upload a CSV or Excel file (.csv, .xlsx, .xls) for "${typeId}".`);
      return;
    }

    setUploading(typeId);
    try {
      const pk   = pkMap[typeId];
      const rows = await parseFile(file);

      // Build clean rows — all normalized columns with non-empty values
      const cleanData = rows
        .filter(row => row[pk] && String(row[pk]).trim() !== "")
        .map(row => {
          const out = {};
          Object.entries(row).forEach(([col, val]) => {
            if (val !== undefined && val !== "") {
              out[col] = col === "Is_Break"
                ? (String(val).toLowerCase() === "true" || val === true || val === 1)
                : val;
            }
          });
          return out;
        });

      if (cleanData.length === 0)
        throw new Error(`No valid rows found. Make sure column "${pk}" exists in your file.`);

      // Deduplicate by primary key — keep last occurrence to avoid
      // "ON CONFLICT DO UPDATE command cannot affect row a second time" error
      const seen = new Map();
      cleanData.forEach(row => seen.set(String(row[pk]).trim(), row));
      const dedupedData = Array.from(seen.values());


      // --- EXCLUSIVE DATA SOURCE ENFORCEMENT ---
      // To ensure we use EXCLUSIVELY the uploaded dataset, we must clear 
      // the existing records in Supabase before inserting the new ones.
      // This prevents historical/cached data from polluting the generation.
      
      // 1. Delete all existing records for this type
      const { error: deleteError } = await supabase.from(typeId).delete().neq(pk, '___non_existent_value___');
      if (deleteError) throw new Error(`Failed to clear existing data: ${deleteError.message}`);

      // 2. Insert new records (using insert instead of upsert for strictness)
      let { error: insertError } = await supabase.from(typeId).insert(dedupedData);

      if (insertError && insertError.message && insertError.message.includes("Could not find the")) {
        // ... same bad column handling ...
        const match = insertError.message.match(/Could not find the '([^']+)' column/g);
        const badCols = new Set(
          (match || []).map(m => m.replace("Could not find the '", "").replace("' column", ""))
        );

        const retryData = dedupedData.map(row => {
          const out = {};
          Object.entries(row).forEach(([k, v]) => { if (!badCols.has(k)) out[k] = v; });
          return out;
        });

        const retry = await supabase.from(typeId).insert(retryData);
        if (retry.error) throw retry.error;
      } else if (insertError) {
        throw insertError;
      }



      setUploadedFiles(prev => ({ ...prev, [typeId]: file.name }));
    } catch (err) {
      console.error(`Upload failed [${typeId}]:`, err);
      alert(`Upload failed for "${typeId}":\n${err.message}`);
    } finally {
      setUploading(null);
    }
  };

  const handleAutoFix = async () => {
    setIsValidating(true);
    try {
      const res  = await fetch("http://localhost:8000/api/migrate", { method: "POST" });
      const data = await res.json();
      if (data.status === "success") await validateData();
    } catch (e) { console.error("Auto-fix failed:", e); }
    finally { setIsValidating(false); }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Are you sure you want to delete ALL institutional data from the database? This cannot be undone.")) return;
    
    setIsValidating(true);
    try {
      for (const type of fileTypes) {
        const pk = pkMap[type.id];
        await supabase.from(type.id).delete().neq(pk, '___non_existent_value___');
      }
      setUploadedFiles({});
      await validateData();
      alert("All institutional data cleared successfully.");
    } catch (e) {
      console.error("Clear all failed:", e);
      alert("Failed to clear some data.");
    } finally {
      setIsValidating(false);
    }
  };


  const fileCount = Object.keys(uploadedFiles).length;
  const isReady   = fileCount >= 5 && validation.valid;

  return (
    <div className="space-y-12 pb-20">

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight">File Management</h1>
          <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2">Import Institutional Data</p>
        </div>
        <div className="flex gap-4 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
          <div className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest ${fileCount >= 5 ? "bg-green-50 text-green-600" : "bg-gray-50 text-gray-400"}`}>
            {fileCount}/5 Files
          </div>
          {validation.errors.length > 0 && (
            <button onClick={handleAutoFix} className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-[#cba25d] text-white hover:bg-[#b88f4a] shadow-lg shadow-[#cba25d]/20 transition-all">
              Auto-Fix Data
            </button>
          )}
          {fileCount > 0 && (
            <button onClick={handleClearAll} className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-red-50 text-red-600 hover:bg-red-100 transition-all">
              Clear All
            </button>
          )}
          <button onClick={validateData} className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 transition-all ${isValidating ? "animate-pulse" : ""}`}>
            {isValidating ? <FaSync className="animate-spin" /> : "Re-Validate"}
          </button>
        </div>
      </div>

      {/* ── Excel notice banner ── */}
      <div className="flex items-center gap-4 bg-blue-50 border border-blue-100 rounded-2xl px-6 py-4">
        <FaFileCsv className="text-3xl text-blue-500 flex-shrink-0" />
        <p className="text-sm font-bold text-blue-700">
          Supports <span className="font-black">.csv</span>, <span className="font-black">.xlsx</span>, and <span className="font-black">.xls</span> files. Column headers are automatically mapped — no special formatting required.
        </p>
      </div>

      {/* ── Validation errors ── */}
      {validation.errors.length > 0 && (
        <div className="bg-red-50 border-2 border-red-100 p-8 rounded-[2rem] space-y-4 shadow-xl shadow-red-900/5">
          <div className="flex items-center gap-4 text-red-600">
            <FaTimesCircle className="text-2xl" />
            <h3 className="text-xl font-black tracking-tight">Data Integrity Errors Detected</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Lab Courses",  val: validation.lab_courses_count  || 0, color: "text-[#1e3a8a]" },
              { label: "Lab Rooms",    val: validation.lab_rooms_count    || 0, color: "text-purple-600" },
              { label: "Valid Slots",  val: validation.valid_slots_count  || 0, color: "text-green-600"  },
              { label: "Break Slots",  val: validation.break_slots_count  || 0, color: "text-orange-400" },
            ].map(({ label, val, color }) => (
              <div key={label} className="bg-white p-4 rounded-xl border border-red-50">
                <p className="text-[10px] font-black text-gray-400 uppercase">{label}</p>
                <p className={`text-xl font-black ${color}`}>{val}</p>
              </div>
            ))}
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 list-disc pl-5">
            {validation.errors.map((err, i) => (
              <li key={i} className="text-sm font-bold text-red-500 uppercase tracking-tight">{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Upload cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {fileTypes.map(type => {
          const isUploaded   = !!uploadedFiles[type.id];
          const isProcessing = uploading === type.id;

          return (
            <div key={type.id} className={`group bg-white p-8 rounded-[2.5rem] border-2 transition-all duration-500 ${isUploaded ? "border-green-100 shadow-xl shadow-green-900/5" : "border-gray-50 hover:border-[#1e3a8a]/20 hover:shadow-2xl hover:shadow-[#1e3a8a]/5"}`}>
              <div className="space-y-6">

                {/* Icon + badge */}
                <div className="flex justify-between items-start">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl transition-all duration-500 ${isUploaded ? "bg-green-50 text-green-600 scale-110" : "bg-gray-50 text-gray-400 group-hover:scale-110 group-hover:bg-blue-50 group-hover:text-[#1e3a8a]"}`}>
                    {isUploaded ? <FaCheckCircle /> : type.icon}
                  </div>
                  {isUploaded && (
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Uploaded</span>
                  )}
                </div>

                {/* Title + filename */}
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-gray-800 tracking-tight">{type.name}</h3>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                    <FaFileCsv className="text-blue-400" />
                    {isUploaded ? uploadedFiles[type.id] : ".csv / .xlsx / .xls"}
                  </p>
                </div>

                {/* Upload button */}
                <label className={`w-full flex items-center justify-center gap-3 py-4 rounded-xl font-black text-xs uppercase tracking-widest transition-all cursor-pointer ${isUploaded ? "bg-gray-50 text-gray-400 hover:bg-red-50 hover:text-red-500" : "bg-[#1e3a8a] text-white hover:bg-[#152a5c] shadow-xl shadow-[#1e3a8a]/20"}`}>
                  {isProcessing ? <FaSync className="animate-spin" />
                    : isUploaded ? "Replace File"
                    : <><FaCloudUploadAlt className="text-lg" /> Upload Excel</>}
                  <input type="file" className="hidden" accept={type.accept} disabled={!!uploading}
                    onChange={e => handleFileUpload(type.id, e.target.files[0])} />
                </label>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Proceed CTA ── */}
      <div className={`p-10 rounded-[3rem] border transition-all duration-700 ${isReady ? "bg-[#1e3a8a] border-[#1e3a8a] text-white shadow-2xl shadow-[#1e3a8a]/40" : "bg-gray-50 border-gray-100 text-gray-300 opacity-50"}`}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2 text-center md:text-left">
            <h2 className="text-2xl font-black tracking-tight">{isReady ? "All Data Validated!" : "Action Required"}</h2>
            <p className={`text-sm font-bold uppercase tracking-widest ${isReady ? "text-blue-200" : "text-gray-400"}`}>
              {isReady ? "Institutional data is consistent and ready for NSGA-II."
                : validation.errors.length > 0 ? "Fix the errors above to enable generation."
                : "Please upload all 5 required Excel files."}
            </p>
          </div>
          <Link to={isReady ? "/admin/generate" : "#"}
            className={`flex items-center gap-4 px-10 py-5 rounded-2xl font-black uppercase tracking-widest transition-all ${isReady ? "bg-white text-[#1e3a8a] hover:scale-105 shadow-xl" : "bg-gray-100 text-gray-300 cursor-not-allowed pointer-events-none"}`}>
            Proceed to Generation <FaArrowRight />
          </Link>
        </div>
      </div>
    </div>
  );
}
