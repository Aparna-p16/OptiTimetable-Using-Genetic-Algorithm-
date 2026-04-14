import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';

const TimetableContext = createContext({});

export const TimetableProvider = ({ children }) => {
    const [jobId, setJobId] = useState(null);
    const [jobStatus, setJobStatus] = useState(null);
    const [solutions, setSolutions] = useState([]);
    const [selectedSolution, setSelectedSolution] = useState(null);
    const [generating, setGenerating] = useState(false);
    const pollInterval = useRef(null);

    // Persist state in memory while the app is running
    // This allows navigating between different admin views without losing data.

    const handleGenerate = useCallback(async (year, semester) => {
        setGenerating(true);
        setJobId(null);
        setSolutions([]);
        setJobStatus(null);
        setSelectedSolution(null);
        
        try {
            const response = await fetch("http://localhost:8000/api/generate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                    pop_size: 100, 
                    generations: 150,
                    year,
                    semester
                })
            });
            const data = await response.json();
            if (data.job_id) {
                setJobId(data.job_id);
                toast.success("Generation started in background!");
            } else {
                throw new Error(data.error || "Failed to start generation");
            }
        } catch (error) {
            toast.error(`Error: ${error.message}`);
            setGenerating(false);
        }
    }, []);

    useEffect(() => {
        if (jobId && generating) {
            // Clear existing interval if any
            if (pollInterval.current) clearInterval(pollInterval.current);

            pollInterval.current = setInterval(async () => {
                try {
                    const res = await fetch(`http://localhost:8000/api/jobs/${jobId}/status`);
                    if (!res.ok) throw new Error("Failed to fetch job status");
                    
                    const status = await res.json();
                    
                    // Only update state if it actually changed to reduce re-renders
                    setJobStatus(prev => {
                        if (JSON.stringify(prev) === JSON.stringify(status)) return prev;
                        return status;
                    });

                    if (status.status === "complete") {
                        clearInterval(pollInterval.current);
                        setGenerating(false);
                        setSolutions(status.results || []);
                        toast.success("Optimal Solutions Generated!");
                    } else if (status.status === "failed") {
                        clearInterval(pollInterval.current);
                        setGenerating(false);
                        toast.error(`Generation Failed: ${status.error}`);
                    }
                } catch (err) {
                    console.error("Polling error:", err);
                    // Don't stop polling on single network error, wait for next cycle
                }
            }, 2000);
        }
        return () => {
            if (pollInterval.current) clearInterval(pollInterval.current);
        };
    }, [jobId, generating]);

    const activateSolution = useCallback(async (solution) => {
        try {
            const response = await fetch(`http://localhost:8000/api/solutions/${solution.id}/activate`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ run_id: solution.run_id })
            });
            if (response.ok) {
                toast.success("Solution Activated Successfully!");
            } else {
                throw new Error("Failed to activate");
            }
        } catch (error) {
            toast.error("Failed to activate solution.");
        }
    }, []);

    const resetGeneration = useCallback(() => {
        setJobId(null);
        setJobStatus(null);
        setSolutions([]);
        setGenerating(false);
        setSelectedSolution(null);
    }, []);

    const value = useMemo(() => ({
        jobId,
        jobStatus,
        solutions,
        selectedSolution,
        setSelectedSolution,
        generating,
        handleGenerate,
        activateSolution,
        resetGeneration
    }), [jobId, jobStatus, solutions, selectedSolution, generating, handleGenerate, activateSolution, resetGeneration]);

    return (
        <TimetableContext.Provider value={value}>
            {children}
        </TimetableContext.Provider>
    );
};


export const useTimetable = () => useContext(TimetableContext);
