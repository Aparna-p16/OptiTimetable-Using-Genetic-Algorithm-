import { FaCalendarAlt, FaUserGraduate, FaClipboardList, FaChartLine } from "react-icons/fa";

const features = [
  {
    title: "Automated Timetable",
    icon: <FaCalendarAlt className="text-[#1e3a8a]" />,
    desc: "Smart scheduling for students and faculty."
  },
  {
    title: "Faculty Management",
    icon: <FaUserGraduate className="text-[#1e3a8a]" />,
    desc: "Complete database of academic staff."
  },
  {
    title: "Student Scheduling",
    icon: <FaClipboardList className="text-[#1e3a8a]" />,
    desc: "Individual tracks and goal monitoring."
  },
  {
    title: "Real-Time Analytics",
    icon: <FaChartLine className="text-[#1e3a8a]" />,
    desc: "Live reports on institutional performance."
  },
];

export default function Features() {
  return (
    <section className="w-full py-16 md:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-10">
          {features.map((item, i) => (
            <div
              key={i}
              className="group bg-white p-8 md:p-10 border border-gray-100 rounded-3xl text-left shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col items-center md:items-start text-center md:text-left hover:-translate-y-2"
            >
              <div className="text-4xl md:text-5xl mb-8 bg-gray-50/80 p-6 rounded-2xl group-hover:bg-[#1e3a8a]/5 transition-colors duration-300">
                {item.icon}
              </div>
              <h3 className="font-extrabold text-xl text-gray-800 mb-4 tracking-tight">{item.title}</h3>
              <p className="text-gray-400 font-medium leading-relaxed mb-6">{item.desc}</p>
              <div className="w-16 h-1 bg-gray-100 group-hover:bg-[#cba25d] transition-colors duration-300 rounded-full"></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}