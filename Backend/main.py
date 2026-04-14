import os
import uuid
import logging
from typing import Dict, Any
from fastapi import FastAPI, HTTPException, BackgroundTasks, Body
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from supabase import create_client, Client
from algorithm import load_data as algo_load_data
from algorithm import count_hard_violations, soft_score

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)

load_dotenv()

app = FastAPI(title="OptiTimetable API")

# Configure CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://optitimetable.vercel.app", # Example prod domain
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supabase Client
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Job Status Tracker (In-memory for now)
jobs: Dict[str, Any] = {}
div_jobs: Dict[str, Any] = {}   # separate tracker for division jobs

@app.get("/api/health")
async def health_check():
    try:
        counts = {
            "courses": supabase.table('courses').select('count', count='exact').execute().count,
            "instructors": supabase.table('instructors').select('count', count='exact').execute().count,
            "rooms": supabase.table('rooms').select('count', count='exact').execute().count,
            "timeslots": supabase.table('timeslots').select('count', count='exact').execute().count,
            "batches": supabase.table('batches').select('count', count='exact').execute().count,
        }
        return {"status": "online", "database": "connected", "counts": counts}
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Database connection failed")

@app.get("/api/validate")
async def validate_data():
    try:
        errors, warnings = [], []
        
        # 1. Courses validation
        courses = supabase.table('courses').select('*').execute().data
        lab_courses_count = 0
        lecture_courses_count = 0
        
        for c in courses:
            c_type = c.get('Course_Type')
            r_req = c.get('Required_Room_Type')
            cid = c.get('Course_ID')
            
            if not c_type: 
                errors.append(f"Course {cid} is missing Course_Type")
            elif c_type == "Lab":
                lab_courses_count += 1
            elif c_type == "Lecture":
                lecture_courses_count += 1
            else:
                warnings.append(f"Course {cid} has unknown Course_Type: {c_type}")
                
            if not r_req:
                errors.append(f"Course {cid} is missing Required_Room_Type")

        # 2. Rooms validation
        rooms = supabase.table('rooms').select('*').execute().data
        lab_rooms_count = sum(1 for r in rooms if r.get('Room_Type') == 'Lab Room')
        classroom_count = sum(1 for r in rooms if r.get('Room_Type') == 'Classroom')
        
        if lab_courses_count > 0 and lab_rooms_count == 0:
            errors.append("Lab courses exist but no Lab Rooms are available. Cannot generate timetable.")
        
        # 3. Time Slots validation
        slots = supabase.table('timeslots').select('*').execute().data
        valid_slots_count = 0
        break_slots_count = 0
        for s in slots:
            if str(s.get('Is_Break', '')).lower() in ['true', '1', 't', 'yes']:
                break_slots_count += 1
            else:
                valid_slots_count += 1
        
        if valid_slots_count == 0:
            errors.append("No valid time slots found. All slots are marked as breaks.")

        return {
            "valid": len(errors) == 0,
            "lab_courses_count": lab_courses_count,
            "lecture_courses_count": lecture_courses_count,
            "lab_rooms_count": lab_rooms_count,
            "classroom_count": classroom_count,
            "valid_slots_count": valid_slots_count,
            "break_slots_count": break_slots_count,
            "errors": errors,
            "warnings": warnings,
            "counts": {"courses": len(courses), "rooms": len(rooms), "slots": len(slots)},
            "all_timeslots": slots
        }
    except Exception as e:
        logger.error(f"Validation failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/migrate")
async def migrate_data():
    """Bulk-classify courses, rooms, and timeslots using heuristics (3 upserts total)."""
    try:
        # --- 1. Courses ----------------------------------------------------------
        courses = supabase.table('courses').select('*').execute().data
        course_updates = []
        for c in courses:
            cid = str(c.get('Course_ID', ''))
            c_type = "Lab" if cid.strip().endswith('L') else "Lecture"
            r_req  = "Lab Room" if c_type == "Lab" else "Classroom"
            row = {**c, "Course_Type": c_type, "Required_Room_Type": r_req}
            course_updates.append(row)

        if course_updates:
            supabase.table('courses').upsert(course_updates).execute()

        # --- 2. Rooms ------------------------------------------------------------
        rooms = supabase.table('rooms').select('*').execute().data
        room_updates = []
        for r in rooms:
            rno = str(r.get('Room_No', '')).strip()
            if not rno:
                continue

            current_type = str(r.get('Room_Type', '')).lower()
            if "lab" in current_type:
                is_lab = True          # already explicitly a lab
            else:
                try:
                    is_lab = int(rno) > 500
                except ValueError:
                    is_lab = "lab" in rno.lower() or rno.upper().startswith("CL")

            row = {**r, "Room_Type": "Lab Room" if is_lab else "Classroom"}
            room_updates.append(row)

        if room_updates:
            supabase.table('rooms').upsert(room_updates).execute()

        # --- 3. Timeslots --------------------------------------------------------
        slots = supabase.table('timeslots').select('*').execute().data
        slot_updates = []
        for s in slots:
            sid = s.get('Slot_ID')
            if not sid:
                continue
            st = str(s.get('Start_Time', '')).strip()
            is_break = st.startswith("12") or st.startswith("14") or "02:" in st
            slot_updates.append({**s, "Is_Break": is_break})

        if slot_updates:
            supabase.table('timeslots').upsert(slot_updates).execute()

        return {"status": "success", "message": "Data migration complete"}
    except Exception as e:
        logger.error(f"Migration failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/generate")
async def start_generation(
    background_tasks: BackgroundTasks, 
    pop_size: int = Body(100, embed=True), 
    generations: int = Body(200, embed=True),
    top_k: int = Body(5, embed=True)
):
    job_id = str(uuid.uuid4())
    jobs[job_id] = {"status": "processing", "progress": 0, "log": [], "results": []}
    
    from algorithm import run_optimization
    background_tasks.add_task(run_optimization, job_id, jobs, pop_size, generations, top_k)
    
    return {"job_id": job_id, "status": "queued"}

@app.get("/api/jobs/{job_id}/status")
async def get_job_status(job_id: str):
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    return jobs[job_id]

@app.patch("/api/solutions/{id}/activate")
async def activate_solution(id: str, run_id: str = Body(..., embed=True)):
    try:
        # Deactivate all for same run
        supabase.table('generated_solutions').update({"is_active": False}).eq("run_id", run_id).execute()
        # Activate target
        supabase.table('generated_solutions').update({"is_active": True}).eq("id", id).execute()
        return {"status": "activated", "id": id}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# --- Division Generation Endpoints --------------------------------------------

@app.post("/api/generate-divisions")
async def start_division_generation(
    background_tasks: BackgroundTasks,
    pop_size: int = Body(80, embed=True),
    generations: int = Body(300, embed=True),
):
    """Start a GA run that generates independent timetables for Division A, B, C."""
    job_id = str(uuid.uuid4())
    div_jobs[job_id] = {
        "status": "processing",
        "progress": 0,
        "log": [],
        "division_results": {},
    }
    from algorithm import run_division_optimization
    background_tasks.add_task(
        run_division_optimization, job_id, div_jobs, pop_size, generations
    )
    return {"job_id": job_id, "status": "queued"}


@app.get("/api/division-jobs/{job_id}/status")
async def get_division_job_status(job_id: str):
    if job_id not in div_jobs:
        raise HTTPException(status_code=404, detail="Division job not found")
    
    # Check for table missing error in log
    job = div_jobs[job_id]
    if job.get("status") == "processing":
        # Maybe check if we are stuck for too long or if there's an error in stdout
        pass
    return job


@app.patch("/api/division-solutions/{id}/activate")
async def activate_division_solution(id: str, run_id: str = Body(..., embed=True)):
    try:
        supabase.table('generated_solutions').update({"is_active": False}).eq("run_id", run_id).execute()
        supabase.table('generated_solutions').update({"is_active": True}).eq("id", id).execute()
        return {"status": "activated", "id": id}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/api/active-division-timetables")
async def get_active_division_timetables():
    """Return all active timetable solutions grouped by division."""
    try:
        data = supabase.table('generated_solutions').select('*').eq('is_active', True).execute().data
        result = {}
        for row in data:
            tj = row.get('timetable_json', [])
            if isinstance(tj, list) and tj:
                div = tj[0].get('Division', 'Unknown')
                result[div] = row
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/best-division-timetables")
async def best_division_timetables(top_k: int = 3):
    try:
        algo_load_data()
        rows = supabase.table('generated_solutions') \
            .select('*') \
            .order('hc_violations', desc=False) \
            .order('sc_score', desc=False) \
            .limit(30) \
            .execute().data
        out = {"A": [], "B": [], "C": []}
        for row in rows:
            tj = row.get('timetable_json') or []
            if not isinstance(tj, list) or not tj:
                continue
            for div in ["A", "B", "C"]:
                sub = [i for i in tj if str(i.get("Division", "")).upper() == div]
                if not sub:
                    continue
                chrom = [[(str(i.get("Course_ID","")).strip(),
                           str(i.get("Instructor_ID","")).strip(),
                           str(i.get("Room_No","")).strip(),
                           str(i.get("Slot_ID","")).strip(),
                           str(i.get("Batch_ID","")).strip())] for i in sub]
                hc = count_hard_violations(chrom, div, set(), set())
                sc = soft_score(chrom)
                out[div].append({
                    "source_id": row.get("id"),
                    "division": div,
                    "hc_violations": int(hc),
                    "sc_score": int(sc),
                    "timetable_json": sub,
                })
        for div in out:
            out[div] = sorted(out[div], key=lambda r: (r["hc_violations"], r["sc_score"]))[:max(0, top_k)]
        return out
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
