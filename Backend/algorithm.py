"""
OptiTimetable - Division-aware Genetic Algorithm
Gene = (course_id, instructor_id, room_no, slot_id, batch_id)
  - Non-lab courses: batch_id = "DIV_<division>"   (whole class attends)
  - Lab courses    : batch_id = actual Batch_ID    (one batch attends)
Lab sessions produce TWO consecutive genes (same gene except adjacent slots).
"""

import pandas as pd
import numpy as np
import random
import os
import uuid as uuid_mod
import time as time_mod
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")

# --- Globals ------------------------------------------------------------------
courses_df     = None
instructors_df = None
rooms_df       = None
timeslots_df   = None
batches_df     = None
usable_slots_df = None
map_course_to_instructors = {}
division_sizes = {}

dict_courses     = {}
dict_instructors = {}
dict_rooms       = {}
dict_timeslots   = {}
dict_batches     = {}

usable_slots         = []   # Slot_IDs that are not breaks
slot_order           = {}   # Slot_ID -> index (for adjacency)
consecutive_set      = set()  # {(slot_a, slot_b)} pairs on same day, adjacent hour
consecutive_list     = []     # list version of the above

classroom_rooms = []
lab_rooms       = []
all_rooms_list  = []

DIVISIONS = ["A", "B", "C"]


# --- Data Loading -------------------------------------------------------------
def load_data():
    global courses_df, instructors_df, rooms_df, timeslots_df, batches_df
    global dict_courses, dict_instructors, dict_rooms, dict_timeslots, dict_batches
    global usable_slots, slot_order, consecutive_set, consecutive_list
    global classroom_rooms, lab_rooms, all_rooms_list
    global map_course_to_instructors, division_sizes

    if not SUPABASE_URL or not SUPABASE_KEY:
        raise ValueError("SUPABASE_URL or SUPABASE_KEY missing from environment.")

    sb = create_client(SUPABASE_URL, SUPABASE_KEY)

    courses_df     = pd.DataFrame(sb.table('courses').select('*').execute().data)
    instructors_df = pd.DataFrame(sb.table('instructors').select('*').execute().data)
    rooms_df       = pd.DataFrame(sb.table('rooms').select('*').execute().data)
    timeslots_df   = pd.DataFrame(sb.table('timeslots').select('*').execute().data)
    batches_df     = pd.DataFrame(sb.table('batches').select('*').execute().data)
    
    # Filter usable slots to Mon-Fri and non-break
    usable_slots_df = timeslots_df[
        (timeslots_df.get("Is_Break", "false").astype(str).str.lower().isin(["false", "0", "f", "no"])) &
        (~timeslots_df.get("Day", "").astype(str).str.lower().str.strip().isin(["saturday", "sunday", "sat", "sun"]))
    ].copy()

    # Normalise IDs to stripped strings
    courses_df["Course_ID"]         = courses_df["Course_ID"].astype(str).str.strip()
    instructors_df["Instructor_ID"] = instructors_df["Instructor_ID"].astype(str).str.strip()
    rooms_df["Room_No"]             = rooms_df["Room_No"].astype(str).str.strip()
    timeslots_df["Slot_ID"]         = timeslots_df["Slot_ID"].astype(str).str.strip()
    batches_df["Batch_ID"]          = batches_df["Batch_ID"].astype(str).str.strip()

    dict_courses     = {r["Course_ID"]:         r.to_dict() for _, r in courses_df.iterrows()}
    dict_instructors = {r["Instructor_ID"]:      r.to_dict() for _, r in instructors_df.iterrows()}
    dict_rooms       = {r["Room_No"]:            r.to_dict() for _, r in rooms_df.iterrows()}
    dict_timeslots   = {r["Slot_ID"]:            r.to_dict() for _, r in timeslots_df.iterrows()}
    dict_batches     = {r["Batch_ID"]:           r.to_dict() for _, r in batches_df.iterrows()}

    # Sort timeslots for adjacency detection
    timeslots_df = timeslots_df.sort_values(["Day", "Start_Time"]).reset_index(drop=True)
    slot_order   = {r["Slot_ID"]: idx for idx, r in timeslots_df.iterrows()}

    # Usable (non-break) slots
    usable_slots = [
        r["Slot_ID"] for _, r in timeslots_df.iterrows()
        if str(r.get("Is_Break", "false")).lower() not in ("true", "1", "t", "yes")
        and str(r.get("Day", "")).strip().lower() not in ("saturday", "sunday", "sat", "sun")
    ]

    # Consecutive pairs: same day, adjacent in sorted order
    consecutive_set  = set()
    consecutive_list = []
    by_day = {}
    for _, r in timeslots_df.iterrows():
        if str(r.get("Is_Break", "false")).lower() in ("true", "1", "t", "yes"):
            continue
        day = str(r.get("Day", "")).strip().lower()
        if day in ("saturday", "sunday", "sat", "sun"):
            continue
        by_day.setdefault(str(r.get("Day", "")).strip(), []).append(r["Slot_ID"])

    for day_slots in by_day.values():
        for i in range(len(day_slots) - 1):
            a, b = day_slots[i], day_slots[i + 1]
            consecutive_set.add((a, b))
            consecutive_list.append((a, b))

    # Room pools
    classroom_rooms = [r["Room_No"] for _, r in rooms_df.iterrows()
                       if str(r.get("Room_Type", "")).strip() == "Classroom"]
    lab_rooms       = [r["Room_No"] for _, r in rooms_df.iterrows()
                       if str(r.get("Room_Type", "")).strip() == "Lab Room"]
    all_rooms_list  = [r["Room_No"] for _, r in rooms_df.iterrows()]

    print(f"  Loaded: {len(dict_courses)} courses, {len(dict_instructors)} instructors, "
          f"{len(dict_rooms)} rooms, {len(usable_slots)} usable slots, "
          f"{len(consecutive_list)} consecutive pairs")

    map_course_to_instructors = {}
    try:
        ci_df = pd.DataFrame(sb.table('course_instructors').select('*').execute().data)
        if not ci_df.empty:
            ci_df["Course_ID"] = ci_df["Course_ID"].astype(str).str.strip()
            ci_df["Instructor_ID"] = ci_df["Instructor_ID"].astype(str).str.strip()
            for _, r in ci_df.iterrows():
                cid = r["Course_ID"]
                iid = r["Instructor_ID"]
                if cid and iid and iid in dict_instructors:
                    map_course_to_instructors.setdefault(cid, []).append(iid)
    except Exception:
        map_course_to_instructors = {}

    division_sizes = {}
    div_col_exists = "Division" in batches_df.columns
    if div_col_exists:
        for _, r in batches_df.iterrows():
            div = str(r.get("Division", "")).strip().upper()
            try:
                count = int(r.get("Total_Students", 0) or 0)
            except Exception:
                count = 0
            if div:
                division_sizes[div] = division_sizes.get(div, 0) + count


# --- Helpers ------------------------------------------------------------------
def _room_pool(required_type: str) -> list:
    if required_type == "Lab Room":
        return lab_rooms or all_rooms_list
    if required_type == "Classroom":
        return classroom_rooms or all_rooms_list
    return all_rooms_list or ["R1"]


def _instrs_for_course(course_id: str) -> list:
    c = dict_courses.get(course_id, {})
    fixed = str(c.get("Instructor_ID", "")).strip()
    allowed = map_course_to_instructors.get(course_id)
    if isinstance(allowed, list) and allowed:
        return [i for i in allowed if i in dict_instructors]
    if fixed and fixed in dict_instructors:
        return [fixed]
    return list(dict_instructors.keys()) or ["I1"]


def _batches_for_division(division: str) -> list:
    div_col_exists = "Division" in batches_df.columns
    if div_col_exists:
        result = [
            r["Batch_ID"] for _, r in batches_df.iterrows()
            if str(r.get("Division", "")).strip().upper() == division.upper()
        ]
        if result:
            return result
    return list(dict_batches.keys()) or [f"B{division}1"]


def _retry_supabase_insert(client, table_name, data, max_retries=3, delay=1):
    """Tries to insert data into a Supabase table with exponential backoff."""
    for i in range(max_retries):
        try:
            client.table(table_name).insert(data).execute()
            return  # Success
        except Exception as e:
            print(f"Supabase insert failed (attempt {i+1}/{max_retries}): {e}")
            if i < max_retries - 1:
                time_mod.sleep(delay)
                delay *= 2  # Exponential backoff
            else:
                raise  # Re-raise the exception after the last retry


# --- Chromosome Generation ----------------------------------------------------
def _make_gene(course_id, division):
    c = dict_courses.get(course_id, {})
    is_lab    = str(c.get("Course_Type", "")).strip().lower() == "lab"
    req_type  = str(c.get("Required_Room_Type", "")).strip()
    pool      = _room_pool(req_type)
    instrs    = _instrs_for_course(course_id)

    fixed_slot = str(c.get("Fixed_Slot_ID", "")).strip()
    fixed_room = str(c.get("Fixed_Room_No", "")).strip()
    fixed_inst = str(c.get("Fixed_Instructor_ID", "")).strip()

    instr = fixed_inst if fixed_inst in dict_instructors else random.choice(instrs)
    room  = fixed_room if fixed_room in dict_rooms else random.choice(pool)
    if is_lab and consecutive_list:
        if fixed_slot and fixed_slot in usable_slots:
            idx = slot_order[fixed_slot]
            day_slots = [s for s in usable_slots if dict_timeslots.get(s, {}).get("Day") == dict_timeslots.get(fixed_slot, {}).get("Day")]
            adj = []
            for i in range(len(day_slots) - 1):
                a, b = day_slots[i], day_slots[i + 1]
                if a == fixed_slot:
                    adj = [a, b]
                    break
            if adj:
                slot_a, slot_b = adj
            else:
                slot_a, slot_b = random.choice(consecutive_list)
        else:
            slot_a, slot_b = random.choice(consecutive_list)
        batch = random.choice(_batches_for_division(division))
        return [
            (course_id, instr, room, slot_a, batch),
            (course_id, instr, room, slot_b, batch),
        ]
    else:
        slot  = fixed_slot if (fixed_slot and fixed_slot in usable_slots) else (random.choice(usable_slots) if usable_slots else "S1")
        batch = f"DIV_{division}"
        return [(course_id, instr, room, slot, batch)]



def generate_chromosome(division: str) -> list:
    chromosome = []
    for cid, c in dict_courses.items():
        is_lab  = str(c.get("Course_Type", "")).strip().lower() == "lab"
        
        # 1. Every theory subject must appear 3–4 times per week.
        # 2. Laboratory sessions must occur 2–3 times per week (each session is 2 consecutive periods).
        if is_lab:
            sessions = random.randint(2, 3)
        else:
            sessions = random.randint(3, 4)
            
        for _ in range(sessions):
            chromosome.append(_make_gene(cid, division))
    return chromosome


# --- Fitness ------------------------------------------------------------------
def count_hard_violations(chromosome: list, division: str,
                           other_instr_slots: set, other_room_slots: set) -> int:
    penalty = 0

    instr_slot_local  = set()   # (instr, slot) within this division
    room_slot_local   = set()   # (room,  slot) within this division
    div_slot          = set()   # (batch_key, slot) - batch_key = "DIV_X" for lectures or batch_id for labs
    lab_pairs_seen    = {}      # course_id -> list of slot_ids assigned (to check consecutiveness)
    course_counts     = {}      # course_id -> number of slots assigned

    flat_chromosome = [g for session in chromosome for g in session]
    unique_slots_used = set()

    for gene in flat_chromosome:
        cid, instr, room, slot, batch = gene
        cid   = str(cid).strip()
        instr = str(instr).strip()
        room  = str(room).strip()
        slot  = str(slot).strip()
        batch = str(batch).strip()

        unique_slots_used.add(slot)
        course_counts[cid] = course_counts.get(cid, 0) + 1

        c_meta = dict_courses.get(cid)
        r_meta = dict_rooms.get(room)

        # 1. Missing metadata
        if c_meta is None or r_meta is None:
            penalty += 1
            continue

        is_lab = str(c_meta.get("Course_Type", "")).strip().lower() == "lab"

        # 2. Weekday constraint (explicit check)
        t_meta = dict_timeslots.get(slot, {})
        day = str(t_meta.get("Day", "")).strip().lower()
        if day in ("saturday", "sunday", "sat", "sun"):
            penalty += 10 # Heavy penalty for weekend slots

        # 3. Instructor conflict (within this division)
        key_is = (instr, slot)
        if key_is in instr_slot_local:
            penalty += 1
        instr_slot_local.add(key_is)

        # 3. Room conflict (within this division)
        key_rs = (room, slot)
        if key_rs in room_slot_local:
            penalty += 1
        room_slot_local.add(key_rs)

        # 4. Cross-division instructor conflict
        if key_is in other_instr_slots:
            penalty += 1

        # 5. Cross-division room conflict
        if key_rs in other_room_slots:
            penalty += 1

        # 6. Division/batch slot overlap
        key_ds = (batch, slot)
        if key_ds in div_slot:
            # Overlap within same batch/lecture
            penalty += 1
        else:
            # If this is a lecture (DIV_), it overlaps with any labs already in this slot
            if batch.startswith("DIV_"):
                if any(x[1] == slot for x in div_slot):
                    penalty += 1
            # If this is a lab, it overlaps with any lecture already in this slot
            else:
                if any(x[1] == slot and x[0].startswith("DIV_") for x in div_slot):
                    penalty += 1

        div_slot.add(key_ds)

        # 7. Room-type mismatch
        req_type = str(c_meta.get("Required_Room_Type", "")).strip().lower()
        act_type = str(r_meta.get("Room_Type", "")).strip().lower()
        if req_type and act_type and req_type != act_type:
            penalty += 1

        # 8. Capacity check (use division size from batches if available)
        capacity = int(r_meta.get("Capacity", 0) or 0)
        if batch.startswith("DIV_"):
            div_key = division.upper()
            div_count = division_sizes.get(div_key, 0)
            if capacity > 0 and div_count > capacity:
                penalty += 1
        else:
            try:
                batch_size = int(dict_batches.get(batch, {}).get("Total_Students", 0) or 0)
            except Exception:
                batch_size = 0
            if capacity > 0 and batch_size > capacity:
                penalty += 1

        # 9. Track lab slots for consecutive check
        if is_lab:
            lab_pairs_seen.setdefault(cid, []).append(slot)

    # 10. Lab consecutive check: every pair of slots for a lab must be consecutive
    if consecutive_list:  # only check if we have consecutive pair data
        for cid, slots in lab_pairs_seen.items():
            # Group into pairs
            for i in range(0, len(slots) - 1, 2):
                a, b = slots[i], slots[i + 1]
                if (a, b) not in consecutive_set and (b, a) not in consecutive_set:
                    penalty += 1

    # 11. Weekly Frequency Constraint:
    for cid, c_meta in dict_courses.items():
        is_lab  = str(c_meta.get("Course_Type", "")).strip().lower() == "lab"
        actual = course_counts.get(cid, 0)
        
        # Every theory subject must appear 3–4 times per week.
        # Lab subjects must occur 2–3 times (blocks), meaning 4-6 slots.
        if is_lab:
            if actual < 4:
                penalty += (4 - actual)
            elif actual > 6:
                penalty += (actual - 6)
        else:
            if actual < 3:
                penalty += (3 - actual)
            elif actual > 4:
                penalty += (actual - 4)
                
        # No single subject may be restricted to only one appearance.
        if actual == 1:
            penalty += 10 # Heavy penalty for only one appearance

    # 12. Timetable Density Constraint:
    # Max 4 empty slots across the grid for this division
    # Empty slots = total usable slots - slots where this division has something scheduled
    if usable_slots:
        num_empty = len(usable_slots) - len(unique_slots_used)
        if num_empty > 4:
            # Penalty for each empty slot beyond the allowed 4
            penalty += (num_empty - 4)

    return penalty


def soft_score(chromosome: list) -> int:
    instr_slots: dict = {}
    flat_chromosome = [g for session in chromosome for g in session]
    for gene in flat_chromosome:
        _, instr, _, slot, _ = gene
        instr_slots.setdefault(str(instr).strip(), []).append(slot_order.get(str(slot).strip(), 0))
    score = 0
    for positions in instr_slots.values():
        positions.sort()
        for k in range(len(positions) - 1):
            score += positions[k + 1] - positions[k] - 1
    pref_penalty = 0
    for gene in flat_chromosome:
        cid, _, _, slot, _ = gene
        c_meta = dict_courses.get(str(cid).strip(), {})
        pref = str(c_meta.get("Preferred_Slot_ID", "")).strip()
        if pref and pref in slot_order and str(slot).strip() != pref:
            pref_penalty += 1
    workload: dict = {}
    for gene in flat_chromosome:
        _, instr, _, _, _ = gene
        workload[str(instr).strip()] = workload.get(str(instr).strip(), 0) + 1
    if workload:
        counts = list(workload.values())
        avg = sum(counts) / len(counts)
        var = sum((c - avg) ** 2 for c in counts)
        score += int(var)
    score += pref_penalty
    return score

class IndividualNSGA:
    def __init__(self, chromosome=None):
        self.chromosome = chromosome if chromosome else nsga_generate_chromosome()
        self.objectives = None

def nsga_generate_chromosome() -> list:
    chromosome = []
    # For NSGA, we need a flat list of genes, but with lab blocks already formed
    # Note: nsga_generate_chromosome should follow the same frequency rules
    for cid, c in dict_courses.items():
        is_lab  = str(c.get("Course_Type", "")).strip().lower() == "lab"
        
        # 1. Every theory subject must appear 3–4 times per week.
        # 2. Laboratory sessions must occur 2–3 times per week (each session is 2 consecutive periods).
        if is_lab:
            sessions = random.randint(2, 3)
        else:
            sessions = random.randint(3, 4)
            
        # We reuse _make_gene for each session
        # However, _make_gene depends on 'division'. NSGA usually doesn't focus on a single division
        # but let's assume we use 'A' or pick a random one if not specified.
        for _ in range(sessions):
            # Flatten the result of _make_gene
            session_genes = _make_gene(cid, "A") # Defaulting to A for gene structure
            for gene in session_genes:
                chromosome.append(gene)
    return chromosome

def nsga_hard_constraints(chromosome: list) -> int:
    penalty = 0
    instructor_time = set()
    room_time = set()
    batch_time = set()
    course_counts = {}
    unique_slots_used = set()

    for course_id, instr, room, slot, batch in chromosome:
        unique_slots_used.add(slot)
        course_counts[course_id] = course_counts.get(course_id, 0) + 1

        if (instr, slot) in instructor_time:
            penalty += 1
        instructor_time.add((instr, slot))
        if (room, slot) in room_time:
            penalty += 1
        room_time.add((room, slot))
        if (batch, slot) in batch_time:
            penalty += 1
        batch_time.add((batch, slot))
        
        c_meta = dict_courses.get(str(course_id).strip())
        r_meta = dict_rooms.get(str(room).strip())
        b_meta = dict_batches.get(str(batch).strip())

        if c_meta is None or r_meta is None or b_meta is None:
            penalty += 1
            continue
        
        # Weekday check
        t_meta = dict_timeslots.get(slot, {})
        day = str(t_meta.get("Day", "")).strip().lower()
        if day in ("saturday", "sunday", "sat", "sun"):
            penalty += 10

        if str(c_meta.get("Required_Room_Type", "")).strip() != str(r_meta.get("Room_Type", "")).strip():
            penalty += 1
        try:
            total_students = int(b_meta.get("Total_Students", 0) or 0)
        except Exception:
            total_students = 0
        try:
            capacity = int(r_meta.get("Capacity", 0) or 0)
        except Exception:
            capacity = 0
        if capacity > 0 and total_students > capacity:
            penalty += 1

    # Weekly Frequency Constraint
    for cid, c_meta in dict_courses.items():
        is_lab  = str(c_meta.get("Course_Type", "")).strip().lower() == "lab"
        actual = course_counts.get(cid, 0)
        
        # Every theory subject must appear 3–4 times per week.
        # Lab subjects must occur 2–3 times (blocks), meaning 4-6 slots.
        if is_lab:
            if actual < 4:
                penalty += (4 - actual)
            elif actual > 6:
                penalty += (actual - 6)
        else:
            if actual < 3:
                penalty += (3 - actual)
            elif actual > 4:
                penalty += (actual - 4)
                
        # No single subject may be restricted to only one appearance.
        if actual == 1:
            penalty += 10 # Heavy penalty for only one appearance

    # Timetable Density Constraint
    if usable_slots:
        num_empty = len(usable_slots) - len(unique_slots_used)
        if num_empty > 4:
            penalty += (num_empty - 4)

    return penalty

def nsga_soft_constraints(chromosome: list) -> int:
    return 0

def nsga_objectives(chromosome: list) -> tuple:
    return (nsga_hard_constraints(chromosome), nsga_soft_constraints(chromosome))

def nsga_crossover(a: list, b: list) -> list:
    if len(a) < 2:
        return a[:]
    cut = random.randint(1, len(a) - 1)
    return a[:cut] + b[cut:]

def nsga_mutate(chrom: list, rate: float = 0.1) -> list:
    new = chrom[:]
    slots_pool = usable_slots if usable_slots else []
    for i in range(len(new)):
        if random.random() < rate:
            c, instr, room, slot, batch = new[i]
            slot = random.choice(slots_pool) if slots_pool else slot
            new[i] = (c, instr, room, slot, batch)
    return new

def nsga_dominates(a, b) -> bool:
    return (
        a.objectives[0] <= b.objectives[0]
        and a.objectives[1] <= b.objectives[1]
        and (a.objectives[0] < b.objectives[0] or a.objectives[1] < b.objectives[1])
    )

def nsga_fast_nondominated_sort(population: list) -> list:
    fronts = [[]]
    domination_count = {}
    dominated = {}
    for p in population:
        dominated[p] = []
        domination_count[p] = 0
        for q in population:
            if nsga_dominates(p, q):
                dominated[p].append(q)
            elif nsga_dominates(q, p):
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

def nsga_select(population: list, size: int) -> list:
    fronts = nsga_fast_nondominated_sort(population)
    selected = []
    for front in fronts:
        if len(selected) + len(front) <= size:
            selected.extend(front)
        else:
            front.sort(key=lambda x: x.objectives[0])
            selected.extend(front[: size - len(selected)])
            break
    return selected

def nsga_build_timetable_df(chromosome: list) -> list:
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
        .merge(norm(instructors_df,"Instructor_ID"), on="Instructor_ID", how="left")
        .merge(norm(rooms_df,      "Room_No"),       on="Room_No",       how="left")
        .merge(norm(timeslots_df,  "Slot_ID"),       on="Slot_ID",       how="left")
        .merge(norm(batches_df,    "Batch_ID"),      on="Batch_ID",      how="left")
    )
    return merged.fillna("").to_dict(orient="records")


# --- GA Operators -------------------------------------------------------------
def _crossover(a: list, b: list) -> list:
    if len(a) < 2:
        return a[:]
    cut = random.randint(1, len(a) - 1)
    return a[:cut] + b[cut:]


def _mutate(chrom: list, division: str, rate: float = 0.12) -> list:
    new = list(chrom)
    instrs_all = list(dict_instructors.keys()) or ["I1"]

    for i in range(len(new)):
        session = new[i]
        gene = session[0]
        cid  = str(gene[0]).strip()
        c    = dict_courses.get(cid, {})
        is_lab   = str(c.get("Course_Type", "")).strip().lower() == "lab"
        req_type = str(c.get("Required_Room_Type", "")).strip()
        pool     = _room_pool(req_type)
        fixed_slot = str(c.get("Fixed_Slot_ID", "")).strip()
        fixed_room = str(c.get("Fixed_Room_No", "")).strip()

        if is_lab:
            if random.random() < rate and consecutive_list:
                if fixed_slot and fixed_slot in usable_slots:
                    day_slots = [s for s in usable_slots if dict_timeslots.get(s, {}).get("Day") == dict_timeslots.get(fixed_slot, {}).get("Day")]
                    adj = []
                    for j in range(len(day_slots) - 1):
                        a, b = day_slots[j], day_slots[j + 1]
                        if a == fixed_slot:
                            adj = [a, b]
                            break
                    if adj:
                        slot_a, slot_b = adj
                    else:
                        slot_a, slot_b = random.choice(consecutive_list)
                else:
                    slot_a, slot_b = random.choice(consecutive_list)
                instrs = _instrs_for_course(cid)
                instr = random.choice(instrs) if instrs else str(gene[1])
                room  = fixed_room if fixed_room in dict_rooms else random.choice(pool)
                batch = random.choice(_batches_for_division(division))
                new[i] = [
                    (cid, instr, room, slot_a, batch),
                    (cid, instr, room, slot_b, batch),
                ]
        else:
            if random.random() < rate:
                slot  = fixed_slot if (fixed_slot and fixed_slot in usable_slots) else (random.choice(usable_slots) if usable_slots else str(gene[3]))
                instrs = _instrs_for_course(cid)
                instr = random.choice(instrs) if instrs else str(gene[1])
                room  = fixed_room if fixed_room in dict_rooms else random.choice(pool)
                new[i] = [(cid, instr, room, slot, gene[4])]

    return new


def _tournament(pop, scores, k=4):
    idx = random.sample(range(len(pop)), min(k, len(pop)))
    best = min(idx, key=lambda i: (scores[i][0], scores[i][1]))
    return pop[best]


# --- Per-Division GA ----------------------------------------------------------
def run_ga_for_division(division: str,
                        other_chromosomes: list,
                        pop_size: int = 100,
                        generations: int = 400) -> tuple:
    # Pre-build cross-division conflict sets
    other_instr_slots: set = set()
    other_room_slots:  set = set()
    for chrom in other_chromosomes:
        for session in chrom:
            for g in session:
                other_instr_slots.add((str(g[1]).strip(), str(g[3]).strip()))
                other_room_slots.add((str(g[2]).strip(), str(g[3]).strip()))

    # Initialise population
    pop = [generate_chromosome(division) for _ in range(pop_size)]

    best_chrom = pop[0][:]
    best_hc    = float("inf")
    best_sc    = float("inf")
    log        = []

    for gen in range(generations):
        scores = [
            (count_hard_violations(c, division, other_instr_slots, other_room_slots),
             soft_score(c))
            for c in pop
        ]

        # Track global best
        for i, (hc, sc) in enumerate(scores):
            if hc < best_hc or (hc == best_hc and sc < best_sc):
                best_hc    = hc
                best_sc    = sc
                best_chrom = pop[i][:]

        if (gen + 1) % 50 == 0:
            log.append({"gen": gen + 1, "hc": best_hc, "sc": best_sc})

        if best_hc == 0:
            log.append({"gen": gen + 1, "hc": best_hc, "sc": best_sc})
            break   # Perfect solution found

        # Reproduce
        new_pop = []
        # Elitism: keep best 10%
        elite_n = max(1, pop_size // 10)
        sorted_idx = sorted(range(len(pop)), key=lambda i: (scores[i][0], scores[i][1]))
        for i in sorted_idx[:elite_n]:
            new_pop.append(pop[i][:])

        while len(new_pop) < pop_size:
            p1 = _tournament(pop, scores)
            p2 = _tournament(pop, scores)
            child = _crossover(p1, p2)
            # Dynamic mutation rate
            mr = 0.15 if best_hc > 5 else 0.08
            child = _mutate(child, division, mr)
            new_pop.append(child)

        pop = new_pop

    converged = (best_hc == 0)
    return best_chrom, int(best_hc), int(best_sc), log, converged


# --- Timetable Builder --------------------------------------------------------
def _build_timetable(chromosome: list, division: str) -> list:
    records = []
    lab_second_slots = {}  # track paired lab genes by (course_id, batch)
    flat_chromosome = [g for session in chromosome for g in session]

    for idx, gene in enumerate(flat_chromosome):
        cid, instr_id, room_no, slot_id, batch_id = gene

        c_meta = dict_courses.get(str(cid).strip(), {})
        i_meta = dict_instructors.get(str(instr_id).strip(), {})
        r_meta = dict_rooms.get(str(room_no).strip(), {})
        t_meta = dict_timeslots.get(str(slot_id).strip(), {})

        is_lab = str(c_meta.get("Course_Type", "")).strip().lower() == "lab"

        # Detect lab part-2 gene (same course+batch already seen)
        lab_key = (str(cid).strip(), str(batch_id).strip())
        if is_lab:
            if lab_key in lab_second_slots:
                is_part2 = True
            else:
                lab_second_slots[lab_key] = True
                is_part2 = False
        else:
            is_part2 = False

        records.append({
            "Course_ID":       str(cid).strip(),
            "Course_Name":     c_meta.get("Course_Name") or c_meta.get("Title") or str(cid),
            "Course_Type":     c_meta.get("Course_Type", ""),
            "Instructor_ID":   str(instr_id).strip(),
            "Instructor_Name": (i_meta.get("Name") or i_meta.get("Instructor_Name")
                                or str(instr_id).strip()),
            "Room_No":         str(room_no).strip(),
            "Slot_ID":         str(slot_id).strip(),
            "Day":             t_meta.get("Day", ""),
            "Start_Time":      t_meta.get("Start_Time", ""),
            "End_Time":        t_meta.get("End_Time", ""),
            "Is_Break":        bool(t_meta.get("Is_Break", False)),
            "Batch_ID":        str(batch_id).strip(),
            "Division":        division,
            "Is_Lab_Part2":    is_part2,
            "Preferred_Slot_ID": str(c_meta.get("Preferred_Slot_ID", "")).strip(),
            "Fixed_Slot_ID": str(c_meta.get("Fixed_Slot_ID", "")).strip(),
            "Fixed_Room_No": str(c_meta.get("Fixed_Room_No", "")).strip(),
            "Fixed_Instructor_ID": str(c_meta.get("Fixed_Instructor_ID", "")).strip(),
        })
    return records


# --- Main entry points --------------------------------------------------------
def run_division_optimization(job_id=None, jobs=None, pop_size=100, generations=400):
    def _upd(**kw):
        if jobs is None or job_id is None:
            return
        entry = jobs.setdefault(job_id, {})
        for k, v in kw.items():
            entry[k] = v

    try:
        random.seed(int(time_mod.time()) % 100_000)
        np.random.seed(42)

        _upd(status="processing", progress=5, log=[], division_results={})

        print("Loading data from Supabase...")
        load_data()
        _upd(progress=10)

        run_id               = str(uuid_mod.uuid4())
        sb                   = create_client(SUPABASE_URL, SUPABASE_KEY)
        finished_chromosomes = []
        division_results     = {}
        combined_log         = []

        for d_idx, division in enumerate(DIVISIONS):
            step_start = 10 + d_idx * 28
            _upd(progress=step_start,
                 log=combined_log + [{"msg": f"Starting Division {division}..."}])

            print(f"  -> GA for Division {division}  (pop={pop_size}, gens={generations})")
            t0 = time_mod.time()

            chrom, hc, sc, div_log, converged = run_ga_for_division(
                division,
                other_chromosomes=finished_chromosomes,
                pop_size=pop_size,
                generations=generations,
            )
            finished_chromosomes.append(chrom)

            elapsed = round(time_mod.time() - t0, 1)
            print(f"     Division {division}: HC={hc}, SC={sc}, "
                  f"{'VALID OK' if converged else 'BEST (violations remain)'}, {elapsed}s")

            combined_log.extend(
                [{"div": division, **e} for e in div_log[-10:]]
            )

            timetable = _build_timetable(chrom, division)
            sol_id    = str(uuid_mod.uuid4())

            try:
                _retry_supabase_insert(sb, "generated_solutions", {
                    "id":             sol_id,
                    "run_id":         run_id,
                    "rank":           d_idx + 1,
                    "hc_violations":  hc,
                    "sc_score":       sc,
                    "timetable_json": timetable,
                    "is_active":      False,
                })
            except Exception as save_err:
                msg = f"Supabase save failed: {save_err}. Ensure table 'generated_solutions' exists."
                print(f"     {msg}")
                combined_log.append({"div": division, "error": msg})

            division_results[division] = {
                "id":             sol_id,
                "run_id":         run_id,
                "division":       division,
                "hc_violations":  hc,
                "sc_score":       sc,
                "converged":      converged,
                "timetable_json": timetable,
                "error":          msg if 'msg' in locals() else None
            }

            _upd(progress=step_start + 27,
                 division_results=dict(division_results),
                 all_timeslots=list(dict_timeslots.values()),
                 log=list(combined_log))

        all_ok = all(v.get("hc_violations", 99) == 0 for v in division_results.values())
        if all_ok:
            _upd(status="complete", progress=100,
                 division_results=division_results,
                 all_timeslots=list(dict_timeslots.values()),
                 log=combined_log)
            return division_results
        
        # If not all divisions are 0, it's a "partial" success rather than a total failure
        _upd(status="partial", progress=100,
             error="Some divisions have hard constraint violations",
             division_results=division_results,
             all_timeslots=list(dict_timeslots.values()),
             log=combined_log)
        return division_results

    except Exception as e:
        import traceback
        print(f"Division optimization failed: {e}\n{traceback.format_exc()}")
        _upd(status="failed", error=str(e))
        raise


def run_optimization(job_id=None, jobs=None, pop_size=100, generations=200, top_k=5):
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

        load_data()
        _update(progress=10)

        pop = [IndividualNSGA() for _ in range(pop_size)]
        log = []
        start = time_mod.time()

        for g in range(generations):
            for ind in pop:
                ind.objectives = nsga_objectives(ind.chromosome)

            children = []
            while len(children) < pop_size:
                a, b = random.sample(pop, 2)
                child_chrom = nsga_crossover(a.chromosome, b.chromosome)
                child_chrom = nsga_mutate(child_chrom)
                children.append(IndividualNSGA(child_chrom))

            pop += children

            for ind in pop:
                if ind.objectives is None:
                    ind.objectives = nsga_objectives(ind.chromosome)

            pop = nsga_select(pop, pop_size)

            best_hc = min(ind.objectives[0] for ind in pop)
            best_sc = min(ind.objectives[1] for ind in pop)
            elapsed = round(time_mod.time() - start, 2)
            log.append({"gen": g + 1, "hc": best_hc, "sc": best_sc, "time": elapsed})

            progress = 10 + int((g / generations) * 85)
            _update(progress=progress, log=log)

        fronts = nsga_fast_nondominated_sort(pop)
        top_pool = []
        for front in fronts:
            top_pool.extend(front)
            if len(top_pool) >= top_k:
                break
        top_pool = sorted(top_pool[:top_k], key=lambda x: x.objectives)

        run_id = str(uuid_mod.uuid4())
        sb_client: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        results = []

        for rank, sol in enumerate(top_pool, 1):
            timetable_data = nsga_build_timetable_df(sol.chromosome)
            sol_id = str(uuid_mod.uuid4())
            hc = int(sol.objectives[0])
            sc = int(sol.objectives[1])
            try:
                _retry_supabase_insert(sb_client, "generated_solutions", {
                    "id":             sol_id,
                    "run_id":         run_id,
                    "rank":           rank,
                    "hc_violations":  hc,
                    "sc_score":       sc,
                    "timetable_json": timetable_data,
                    "is_active":      False
                })
            except Exception as e:
                print(f"Failed to save solution rank {rank} to Supabase: {e}")
            results.append({
                "id":             sol_id,
                "run_id":         run_id,
                "rank":           rank,
                "hc_violations":  hc,
                "sc_score":       sc,
                "timetable_json": timetable_data
            })

        _update(status="complete", progress=100, results=results, log=log)
        return results

    except Exception as e:
        print(f"Optimization failed: {e}")
        _update(status="failed", error=str(e))
        raise
