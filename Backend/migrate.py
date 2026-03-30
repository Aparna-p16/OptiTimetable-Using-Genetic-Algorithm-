import os
import logging
from dotenv import load_dotenv
from supabase import create_client, Client

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY", "")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate_data():
    """Seed missing classifications based on heuristics."""
    try:
        # Heuristic 1: Courses
        logger.info("Migrating courses...")
        courses = supabase.table('courses').select('Course_ID').execute().data
        for c in courses:
            cid = c['Course_ID']
            c_type = "Lab" if str(cid).endswith('L') else "Lecture"
            r_req = "Lab Room" if c_type == "Lab" else "Classroom"
            supabase.table('courses').update({
                "Course_Type": c_type, 
                "Required_Room_Type": r_req
            }).eq("Course_ID", cid).execute()

        # Heuristic 2: Rooms
        logger.info("Migrating rooms...")
        rooms = supabase.table('rooms').select('Room_No').execute().data
        for r in rooms:
            rno = r['Room_No']
            try:
                # If number > 500 or name contains "Lab"
                is_lab = int(str(rno)) > 500 or "Lab" in str(rno)
            except:
                is_lab = "Lab" in str(rno)
            
            r_type = "Lab Room" if is_lab else "Classroom"
            supabase.table('rooms').update({
                "Room_Type": r_type
            }).eq("Room_No", rno).execute()

        # Heuristic 3: Time Slots (Breaks at 12:00 and 02:40)
        logger.info("Migrating time slots...")
        slots = supabase.table('timeslots').select('Slot_ID', 'Start_Time').execute().data
        for s in slots:
            is_break = "12:00" in s['Start_Time'] or "02:40" in s['Start_Time'] or "14:40" in s['Start_Time']
            supabase.table('timeslots').update({"Is_Break": is_break}).eq("Slot_ID", s['Slot_ID']).execute()

        logger.info("Migration complete!")
    except Exception as e:
        logger.error(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate_data()
