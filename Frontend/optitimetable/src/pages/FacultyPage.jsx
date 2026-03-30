import { useState } from "react";
import FacultyMemberCard from "../components/FacultyMemberCard";
import FacultyDetailModal from "../components/FacultyDetailModal";

const hods = [
    {
        id: 1,
        name: "Dr. Nilesh Mali",
        designation: "Head of Department, Assistant Professor & ME Coordinator",
        image: "", // Add image path if available
        qualifications: ["M.E(IT)", "Ph.D(Computer Science)"],
        experience: "20 Years",
        emails: ["nileshmali@dypic.in", "hod_comp@dypic.in"],
        specializations: ["ML", "IP", "Data Science"],
        department: "Computer Science"
    },
    {
        id: 2,
        name: "Dr. Bhagyashree Dhakulkar",
        designation: "Head of the Department (Assistant Professor)",
        image: "", // Add image path if available
        qualifications: ["PhD(Computer Engineering)"],
        experience: "20.6 Years",
        emails: ["bhagyashree.dhakulkar@dypic.in", "hod_aids@dypic.in"],
        specializations: ["Computer Engineering"], // Using qualification as specialization if not specific
        department: "AI & Data Science"
    },
    {
        id: 3,
        name: "Dr. Kanchan S. Vaidya",
        designation: "Assistant Professor & Head Of Department",
        image: "",
        qualifications: ["PhD"],
        experience: "14 Years (14 Years Teaching)",
        emails: ["kanchanvaidya@dypic.in"],
        specializations: ["Communication", "Image processing", "Microwave"],
        department: "Electronics & Telecommunication"
    },
    {
        id: 4,
        name: "Dr. Jagannath S. Gawande",
        designation: "Professor & HoD",
        image: "",
        qualifications: ["Ph. D. in Mechanical Engineering"],
        experience: "26 Years",
        emails: ["jagannath.gawande@dypic.in"],
        specializations: ["Thermal Engineering", "Renewable Energy"],
        department: "Mechanical Engineering"
    },
    {
        id: 5,
        name: "Dr. Pramod Wadate",
        designation: "Assistant Professor",
        image: "",
        qualifications: ["N/A"],
        experience: "N/A",
        emails: ["pramod.wadate@dypic.in"],
        specializations: ["N/A"],
        department: "Civil Engineering"
    },
    {
        id: 6,
        name: "Dr. Pallavi Kharat",
        designation: "Associate Professor & Head of Department",
        image: "",
        qualifications: ["M. Tech (Civil Engg.)", "PhD in Civil Engg"],
        experience: "20 Years (4 yrs Industry + 16 yrs Teaching)",
        emails: ["hod_civil@dypic.in", "pallavi.kharat@dypic.in"],
        specializations: ["Water Recourses Engineering", "Town Planning"],
        department: "Civil Engineering"
    }
];

export default function FacultyPage() {
    const [selectedMember, setSelectedMember] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleMoreClick = (member) => {
        setSelectedMember(member);
        setIsModalOpen(true);
    };

    return (
        <div className="pt-24 pb-16 bg-[#f8fafc] min-h-screen">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
                        Our Distinguished Faculty
                    </h1>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Meet the experienced leaders and educators driving innovation at our institution.
                    </p>
                </div>

                <section className="mb-20">
                    <div className="flex items-center mb-10">
                        <div className="h-1 w-12 bg-[#1e74fd] rounded-full mr-4"></div>
                        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 uppercase tracking-wide">
                            Head of Departments
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {hods.map((hod) => (
                            <FacultyMemberCard
                                key={hod.id}
                                member={hod}
                                onMoreClick={handleMoreClick}
                            />
                        ))}
                    </div>
                </section>

                {/* Other Faculty sections can go here */}
            </div>

            <FacultyDetailModal
                member={selectedMember}
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </div>
    );
}
