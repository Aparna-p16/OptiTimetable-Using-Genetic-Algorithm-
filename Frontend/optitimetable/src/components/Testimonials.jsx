export default function Testimonials() {
  return (
    <section className="px-10 py-12 bg-gray-50 grid md:grid-cols-2 gap-6">
      <div className="bg-white p-6 rounded shadow">
        <p>
          “OptiTimetable improved our scheduling efficiency
          dramatically.”
        </p>
        <h4 className="mt-4 font-semibold">– Faculty Head</h4>
      </div>

      <div className="bg-white p-6 rounded shadow">
        <p>
          “A smart and intuitive system for managing
          academic timetables.”
        </p>
        <h4 className="mt-4 font-semibold">– Administrator</h4>
      </div>
    </section>
  );
}