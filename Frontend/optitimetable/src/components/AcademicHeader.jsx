import React, { useMemo } from 'react';
import { FaCalendarAlt, FaClock, FaUniversity } from 'react-icons/fa';
import { getAcademicStatus } from '../lib/academicCalendar';

/**
 * AcademicHeader Component
 * 
 * Prominently displays the current Academic Year, Semester Type,
 * and Today's Date at the top of timetable interfaces.
 */
const AcademicHeader = ({ className = "" }) => {
  const status = useMemo(() => getAcademicStatus(), []);

  if (status.error) {
    return (
      <div className="bg-red-50 border border-red-200 p-4 rounded-2xl flex items-center gap-3 text-red-600 mb-8">
        <FaCalendarAlt />
        <span className="text-xs font-bold uppercase tracking-widest">Calendar Error: {status.error}</span>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 print:mb-6 ${className}`}>
      {/* Today's Date */}
      <div className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-sm flex items-center gap-5 group hover:shadow-md transition-all">
        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
          <FaCalendarAlt size={20} />
        </div>
        <div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Today's Date</p>
          <p className="text-sm font-black text-gray-800 uppercase">{status.currentDate}</p>
        </div>
      </div>

      {/* Academic Year */}
      <div className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-sm flex items-center gap-5 group hover:shadow-md transition-all">
        <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all">
          <FaUniversity size={20} />
        </div>
        <div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Academic Year</p>
          <p className="text-sm font-black text-gray-800">{status.ay}</p>
        </div>
      </div>

      {/* Semester Type */}
      <div className="bg-white rounded-[2rem] p-6 border border-gray-100 shadow-sm flex items-center gap-5 group hover:shadow-md transition-all">
        <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
          <FaClock size={20} />
        </div>
        <div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Semester Cycle</p>
          <p className="text-sm font-black text-gray-800 uppercase tracking-tight">{status.semesterLabel}</p>
        </div>
      </div>
    </div>
  );
};

export default AcademicHeader;
