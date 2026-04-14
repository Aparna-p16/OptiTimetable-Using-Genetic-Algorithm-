import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import TimetableUI from "../../components/TimetableUI";
import { useTimetable } from "../../context/TimetableContext";

export default function TimetableGenerator() {
    const { uploadedFiles } = useOutletContext();
    const uploadedCount = Object.keys(uploadedFiles || {}).length;

    const { 
        jobStatus, 
        solutions, 
        selectedSolution, 
        setSelectedSolution, 
        generating, 
        handleGenerate, 
        activateSolution 
    } = useTimetable();

    const [isReady, setIsReady] = useState(false);
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const checkHealth = async () => {
            try {
                const res = await fetch("http://localhost:8000/api/health");
                if (!res.ok) throw new Error("Health check failed");
                const data = await res.json();
                
                const required = ['instructors', 'courses', 'rooms', 'timeslots', 'batches'];
                let allReady = true;
                if (data.counts) {
                    required.forEach(table => {
                        if (!data.counts[table] || data.counts[table] === 0) {
                            allReady = false;
                        }
                    });
                } else {
                    allReady = false;
                }
                setIsReady(allReady);
            } catch (err) {
                console.error("Health check failed:", err);
            } finally {
                setChecking(false);
            }
        };
        checkHealth();
    }, []);

    return (
        <div className="space-y-12 pb-20 print:space-y-0 print:pb-0">
            <div className="print:hidden">
                <h1 className="text-4xl font-black text-[#1e3a8a] tracking-tight text-center md:text-left">Timetable Optimizer</h1>
                <p className="text-lg text-gray-400 font-bold uppercase tracking-widest mt-2 text-center md:text-left">Turbo NSGA-II Multi-Objective Engine</p>
            </div>

            <TimetableUI 
                onGenerate={handleGenerate}
                isReady={isReady && uploadedCount >= 5}
                isLoading={checking}
                solutions={solutions}
                selectedSolution={selectedSolution}
                setSelectedSolution={setSelectedSolution}
                jobStatus={jobStatus}
                generating={generating}
                onActivate={activateSolution}
            />
        </div>
    );
}

