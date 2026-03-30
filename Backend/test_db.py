import os
from supabase import create_client
from dotenv import load_dotenv

# Try to load .env from current directory
load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

if not SUPABASE_URL:
    print("ERROR: SUPABASE_URL not found in environment.")
    exit(1)

c = create_client(SUPABASE_URL, SUPABASE_KEY)

tables = ['courses', 'instructors', 'rooms', 'timeslots', 'batches']
for t in tables:
    try:
        res = c.table(t).select('count', count='exact').execute()
        print(f"{t}: {res.count}")
    except Exception as e:
        print(f"Error checking {t}: {e}")
