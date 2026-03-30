import pandas as pd
import numpy as np
import random
import os
import uuid as uuid_mod
import time as time_mod
from supabase import create_client, Client

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

courses_df = None
instructors_df = None
rooms_df = None
timeslots_df = None
batches_df = None
usable_slots_df = None
slot_order = None

# Global caches for O(1) lookups
dict_courses = {}
dict_instructors = {}
dict_rooms = {}
dict_timeslots = {}
dict_batches = {}

def load_data():
    global courses_df, instructors_df, rooms_df, timeslots_df, batches_df, usable_slots_df, slot_order
    global dict_courses, dict_instructors, dict_rooms, dict_timeslots, dict_batches

    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("SUPABASE_URL or SUPABASE_KEY is missing in your environment.")

    supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

    courses_res = supabase.table('courses').select('*').execute()
    courses_df = pd.DataFrame(courses_res.data)

    instructors_res = supabase.table('instructors').select('*').execute()
    instructors_df = pd.DataFrame(instructors_res.data)

    rooms_res = supabase.table('rooms').select('*').execute()
    rooms_df = pd.DataFrame(rooms_res.data)

    timeslots_res = supabase.table('timeslots').select('*').execute()
    timeslots_df = pd.DataFrame(timeslots_res.data)

    batches_res = supabase.table('batches').select('*').execute()
    batches_df = pd.DataFrame(batches_res.data)

    # Pre-calculate dictionary lookups (CRITICAL FOR PERFORMANCE)
    dict_courses    = {str(row["Course_ID"]).strip(): row.to_dict() for _, row in courses_df.iterrows()}
    dict_instructors= {str(row["Instructor_ID"]).strip(): row.to_dict() for _, row in instructors_df.iterrows()}
    dict_rooms      = {str(row["Room_No"]).strip(): row.to_dict() for _, row in rooms_df.iterrows()}
    dict_timeslots  = {str(row["Slot_ID"]).strip(): row.to_dict() for _, row in timeslots_df.iterrows()}
    dict_batches    = {str(row["Batch_ID"]).strip(): row.to_dict() for _, row in batches_df.iterrows()}

    courses_df["Required_Slots"] = courses_df["Credits_Hrs"].astype(int)
    usable_slots_df = timeslots_df.copy()

    timeslots_df = timeslots_df.sort_values(["Day", "Start_Time"]).reset_index(drop=True)
    slot_order = {
        str(row["Slot_ID"]).strip(): idx
        for idx, row in timeslots_df.iterrows()
    }


class Individual:
    def __init__(self, chromosome=None):
        self.chromosome = chromosome if chromosome else generate_chromosome()
        self.objectives = None


def generate_chromosome():
    chromosome = []
    room_list = rooms_df.to_dict(orient="records")
    instr_ids = instructors_df["Instructor_ID"].tolist()
    batch_ids = batches_df["Batch_ID"].tolist()
    slots = timeslots_df["Slot_ID"].tolist()

    for cid, course in dict_courses.items():
        req = int(course.get("Credits_Hrs", 3))
        valid_rooms = [r["Room_No"] for r in room_list if r["Room_Type"] == course.get("Required_Room_Type", "")]
        if not valid_rooms:
            valid_rooms = [r["Room_No"] for r in room_list]

        instr = str(random.choice(instr_ids)).strip()
        batch = str(random.choice(batch_ids)).strip()

        for _ in range(req):
            room = str(random.choice(valid_rooms)).strip()
            slot = str(random.choice(slots)).strip()
            chromosome.append((cid, instr, room, slot, batch))
    return chromosome


def hard_constraints(chromosome):
    penalty = 0
    instructor_time = set()
    room_time = set()
    batch_time = set()

    for course_id, instr, room, slot, batch in chromosome:
        if (instr, slot) in instructor_time: penalty += 1
        instructor_time.add((instr, slot))

        if (room, slot) in room_time: penalty += 1
        room_time.add((room, slot))

        if (batch, slot) in batch_time: penalty += 1
        batch_time.add((batch, slot))

        c_meta = dict_courses.get(str(course_id).strip())
        r_meta = dict_rooms.get(str(room).strip())
        b_meta = dict_batches.get(str(batch).strip())

        if c_meta is None or r_meta is None or b_meta is None:
            penalty += 1
            continue

        if c_meta.get("Required_Room_Type") != r_meta.get("Room_Type"):
            penalty += 1

        total_students = int(b_meta.get("Total_Students", 0)) if b_meta.get("Total_Students") else 0
        capacity = int(r_meta.get("Capacity", 0)) if r_meta.get("Capacity") else 0
        if total_students > capacity:
            penalty += 1

    return penalty


def soft_constraints(chromosome):
    return 0


def objectives(chromosome):
    return (hard_constraints(chromosome), soft_constraints(chromosome))


def crossover(a, b):
    cut = random.randint(1, len(a) - 1)
    return a[:cut] + b[cut:]


def mutate(chrom, rate=0.1):
    new = chrom[:]
    for i in range(len(new)):
        if random.random() < rate:
            c, instr, room, slot, batch = new[i]
            slot = random.choice(usable_slots_df["Slot_ID"].tolist())
            new[i] = (c, instr, room, slot, batch)
    return new


def dominates(a, b):
    return (
        a.objectives[0] <= b.objectives[0]
        and a.objectives[1] <= b.objectives[1]
        and (a.objectives[0] < b.objectives[0] or a.objectives[1] < b.objectives[1])
    )


def fast_nondominated_sort(population):
    fronts = [[]]
    domination_count = {}
    dominated = {}

    for p in population:
        dominated[p] = []
        domination_count[p] = 0
        for q in population:
            if dominates(p, q):
                dominated[p].append(q)
            elif dominates(q, p):
                domination_count[p] += 1
        if domination_count[p] == 0:
            fronts[0].append(p)

    i = 0
    while fronts[i]:
        next_front = []
        for p in fronts[i]:
            for q in dominated[p]:
                domination_count[q] -= 1
                if domination_count[q] == 0:
                    next_front.append(q)
        i += 1
        fronts.append(next_front)

    return fronts[:-1]


def select(population, size):
    fronts = fast_nondominated_sort(population)
    selected = []
    for front in fronts:
        if len(selected) + len(front) <= size:
            selected.extend(front)
        else:
            front.sort(key=lambda x: x.objectives[0])
            selected.extend(front[: size - len(selected)])
            break
    return selected


def _build_timetable_df(chromosome):
    """Merge chromosome with Supabase data to produce enriched records."""
    df = pd.DataFrame(
        chromosome,
        columns=["Course_ID", "Instructor_ID", "Room_No", "Slot_ID", "Batch_ID"]
    )
    for col in df.columns:
        df[col] = df[col].astype(str).str.upper().str.strip()

    def norm(df_ref, col):
        d = df_ref.copy()
        d[col] = d[col].astype(str).str.upper().str.strip()
        return d

    merged = (
        df
        .merge(norm(courses_df,    "Course_ID"),     on="Course_ID",     how="left")
        .merge(norm(instructors_df,"Instructor_ID"),  on="Instructor_ID", how="left")
        .merge(norm(rooms_df,      "Room_No"),        on="Room_No",       how="left")
        .merge(norm(timeslots_df,  "Slot_ID"),        on="Slot_ID",       how="left")
        .merge(norm(batches_df,    "Batch_ID"),       on="Batch_ID",      how="left")
    )
    return merged.fillna("").to_dict(orient="records")


def run_optimization(job_id=None, jobs=None, pop_size=100, generations=200, top_k=5):
    """
    Main entry point called by FastAPI background task.
    Accepts job_id, jobs dict, and algorithm parameters.
    Updates jobs[job_id] with progress, log, and results.
    """
    def _update(progress=None, log=None, status=None, results=None, error=None):
        if jobs is None or job_id is None:
            return
        if progress  is not None: jobs[job_id]["progress"]  = progress
        if log       is not None: jobs[job_id]["log"]        = log
        if status    is not None: jobs[job_id]["status"]     = status
        if results   is not None: jobs[job_id]["results"]    = results
        if error     is not None: jobs[job_id]["error"]      = error

    try:
        random.seed(42)
        np.random.seed(42)

        _update(status="processing", progress=5)

        print("Loading data from Supabase...")
        load_data()
        _update(progress=10)

        print(f"Running NSGA-II: pop={pop_size}, gens={generations}, top_k={top_k}")

        # ── NSGA-II loop ──────────────────────────────────────────────
        pop = [Individual() for _ in range(pop_size)]
        log = []
        start = time_mod.time()

        for g in range(generations):
            # Evaluate
            for ind in pop:
                ind.objectives = objectives(ind.chromosome)

            # Reproduce
            children = []
            while len(children) < pop_size:
                a, b = random.sample(pop, 2)
                child = crossover(a.chromosome, b.chromosome)
                child = mutate(child)
                children.append(Individual(child))

            pop += children

            for ind in pop:
                if ind.objectives is None:
                    ind.objectives = objectives(ind.chromosome)

            pop = select(pop, pop_size)

            # Log this generation
            best_hc = min(ind.objectives[0] for ind in pop)
            best_sc = min(ind.objectives[1] for ind in pop)
            elapsed = round(time_mod.time() - start, 2)
            log.append({"gen": g + 1, "hc": best_hc, "sc": best_sc, "time": elapsed})

            progress = 10 + int((g / generations) * 85)
            _update(progress=progress, log=log)

        # ── Extract top-k Pareto solutions ────────────────────────────
        fronts = fast_nondominated_sort(pop)
        top_pool = []
        for front in fronts:
            top_pool.extend(front)
            if len(top_pool) >= top_k:
                break
        top_pool = sorted(top_pool[:top_k], key=lambda x: x.objectives)

        # ── Save to Supabase & build results list ─────────────────────
        run_id = str(uuid_mod.uuid4())
        supabase_client: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        results = []

        for rank, sol in enumerate(top_pool, 1):
            timetable_data = _build_timetable_df(sol.chromosome)
            sol_id = str(uuid_mod.uuid4())
            hc = int(sol.objectives[0])
            sc = int(sol.objectives[1])

            try:
                supabase_client.table("generated_solutions").insert({
                    "id":           sol_id,
                    "run_id":       run_id,
                    "rank":         rank,
                    "hc_violations": hc,
                    "sc_score":     sc,
                    "timetable_json": timetable_data,
                    "is_active":    False
                }).execute()
            except Exception as e:
                print(f"Failed to save solution rank {rank} to Supabase: {e}")

            results.append({
                "id":           sol_id,
                "run_id":       run_id,
                "rank":         rank,
                "hc_violations": hc,
                "sc_score":     sc,
                "timetable_json": timetable_data
            })

        print(f"Optimization complete. Best HC violations: {results[0]['hc_violations']}")
        _update(status="complete", progress=100, results=results, log=log)
        return results

    except Exception as e:
        print(f"Optimization failed: {e}")
        _update(status="failed", error=str(e))
        raise
