import { FaUser } from "react-icons/fa";

export default function FacultyMemberCard({ member, onMoreClick }) {
    return (
        <div className="bg-white rounded-xl shadow-md p-6 flex flex-col items-center text-center transition-all hover:shadow-lg border border-gray-100 h-full w-full max-w-sm mx-auto">
            <div className="w-48 h-56 mb-6 overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center">
                {member.image ? (
                    <img
                        src={member.image}
                        alt={member.name}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <FaUser className="text-gray-300 text-6xl" />
                )}
            </div>

            <div className="text-left w-full flex flex-col flex-grow">
                <h3 className="text-xl font-bold text-gray-900 mb-2">{member.name}</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                    {member.designation}
                </p>

                <button
                    onClick={() => onMoreClick(member)}
                    className="mt-auto bg-[#1e74fd] hover:bg-[#1656c8] text-white px-6 py-2 rounded-lg flex items-center transition-colors text-sm font-semibold active:scale-95 w-fit"
                >
                    <FaUser className="mr-2" />
                    More
                </button>
            </div>
        </div>
    );
}
