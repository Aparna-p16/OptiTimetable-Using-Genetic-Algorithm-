import { FaTimes, FaEnvelope, FaGraduationCap, FaBriefcase, FaLightbulb } from "react-icons/fa";

export default function FacultyDetailModal({ member, isOpen, onClose }) {
    if (!isOpen || !member) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative animate-in zoom-in-95 duration-300">
                {/* Header */}
                <div className="flex justify-between items-center p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-800">Faculty Detail</h2>
                    <button
                        onClick={onClose}
                        className="text-gray-400 hover:text-gray-600 transition-colors p-1"
                    >
                        <FaTimes size={24} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-8">
                    <div className="flex flex-col items-center mb-8">
                        <div className="w-48 h-56 overflow-hidden rounded-lg bg-gray-100 mb-6 flex items-center justify-center">
                            {member.image ? (
                                <img
                                    src={member.image}
                                    alt={member.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gray-50 text-gray-300">
                                    <FaGraduationCap size={64} />
                                </div>
                            )}
                        </div>

                        <h3 className="text-2xl font-bold text-gray-900 mb-2">{member.name}</h3>
                        <p className="text-gray-500 text-center max-w-md">
                            {member.designation}
                        </p>
                    </div>

                    <div className="space-y-6 max-w-xl mx-auto">
                        {/* Qualification */}
                        <div className="flex items-start">
                            <div className="w-32 flex-shrink-0 font-bold text-gray-700 flex items-center">
                                Qualification :
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {member.qualifications?.map((q, i) => (
                                    <span key={i} className="text-[#0e5694] font-medium">
                                        {q}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Experience */}
                        <div className="flex items-start">
                            <div className="w-32 flex-shrink-0 font-bold text-gray-700">
                                Experience :
                            </div>
                            <div className="text-gray-600">
                                {member.experience}
                            </div>
                        </div>

                        {/* Email */}
                        <div className="flex items-start">
                            <div className="w-32 flex-shrink-0 font-bold text-gray-700">
                                Email ID :
                            </div>
                            <div className="text-[#0e5694] font-medium break-all">
                                {member.emails?.join(' / ')}
                            </div>
                        </div>

                        {/* Specialization */}
                        <div className="flex items-start">
                            <div className="w-32 flex-shrink-0 font-bold text-gray-700">
                                Specialization :
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {member.specializations?.map((s, i) => (
                                    <span key={i} className="px-3 py-1 bg-blue-50 text-[#0e5694] text-xs font-bold rounded-full border border-blue-100 uppercase tracking-tighter">
                                        {s}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 flex justify-end">
                    <button
                        onClick={onClose}
                        className="bg-[#d32f2f] hover:bg-[#b71c1c] text-white px-8 py-2 rounded-lg font-bold transition-all active:scale-95 shadow-md shadow-red-200"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
