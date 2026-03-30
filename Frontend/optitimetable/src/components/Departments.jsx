import { HiCommandLine, HiCpuChip, HiSignal, HiBolt, HiCog, HiGlobeAlt } from "react-icons/hi2";

const departments = [
    {
        name: "Computer Science",
        desc: "Software Engineering, Algorithms",
        icon: <HiCommandLine className="text-4xl text-white/90" />,
    },
    {
        name: "Electronics & Telecommunication",
        desc: "Machine Learning, Big Data Analytics",
        icon: <HiSignal className="text-4xl text-white/90" />,
    },
    {
        name: "AI & Data Science",
        desc: "Machine Learning, Big Data Analytics",
        icon: <HiCpuChip className="text-4xl text-white/90" />,
    },
    {
        name: "Electrical Engineering",
        desc: "Power Systems, Control Theory, Electronics",
        icon: <HiBolt className="text-4xl text-white/90" />,
    },
    {
        name: "Mechanical Engineering",
        desc: "Thermal Power, Design & Manufacturing",
        icon: <HiCog className="text-4xl text-white/90" />,
    },
    {
        name: "Civil Engineering",
        desc: "Structural Design, Urban Planning",
        icon: <HiGlobeAlt className="text-4xl text-white/90" />,
    },
];

export default function Departments() {
    return (
        <section className="w-full py-16 md:py-24 bg-[#f8fafc]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4">
                        Our Departments
                    </h2>
                    <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                        Explore our specialized engineering branches equipped with modern labs and expert faculty.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
                    {departments.map((dept, i) => (
                        <div
                            key={i}
                            className="relative group overflow-hidden bg-gradient-to-br from-[#475569] to-[#1e293b] p-8 rounded-[2.5rem] shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer border border-white/10"
                        >
                            <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-colors duration-500"></div>

                            <div className="relative flex flex-col items-start text-left">
                                <div className="p-4 bg-white/10 backdrop-blur-md rounded-2xl mb-6 group-hover:bg-white/20 transition-colors duration-500">
                                    {dept.icon}
                                </div>

                                <h3 className="text-2xl font-bold text-white mb-2 group-hover:text-amber-200 transition-colors duration-300">
                                    {dept.name}
                                </h3>

                                <p className="text-white/70 font-medium leading-relaxed">
                                    {dept.desc}
                                </p>

                                <div className="mt-8 flex items-center text-white/40 text-sm font-semibold group-hover:text-white/80 transition-colors duration-300">
                                    <span>Explore Department</span>
                                    <svg className="w-5 h-5 ml-2 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
