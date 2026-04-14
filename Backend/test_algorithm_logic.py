import unittest
from unittest.mock import patch, MagicMock
import random
import os
import sys

# Add the current directory to sys.path so we can import algorithm
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

import algorithm

class TestTimetableLogic(unittest.TestCase):
    def setUp(self):
        # Mock global data in algorithm.py
        algorithm.dict_courses = {
            "C1": {"Course_ID": "C1", "Course_Type": "Lecture", "Course_Name": "Theory 1"},
            "C2": {"Course_ID": "C2", "Course_Type": "Lecture", "Course_Name": "Theory 2"},
            "L1": {"Course_ID": "L1", "Course_Type": "Lab", "Course_Name": "Lab 1"},
            "L2": {"Course_ID": "L2", "Course_Type": "Lab", "Course_Name": "Lab 2"},
        }
        algorithm.dict_instructors = {"I1": {"Name": "Instr 1"}}
        algorithm.dict_rooms = {"R1": {"Room_Type": "Classroom"}, "L1": {"Room_Type": "Lab Room"}}
        algorithm.dict_timeslots = {
            "S1": {"Day": "Monday", "Start_Time": "09:00", "End_Time": "10:00"},
            "S2": {"Day": "Monday", "Start_Time": "10:00", "End_Time": "11:00"},
            "S3": {"Day": "Tuesday", "Start_Time": "09:00", "End_Time": "10:00"},
            "S4": {"Day": "Tuesday", "Start_Time": "10:00", "End_Time": "11:00"},
            "S5": {"Day": "Wednesday", "Start_Time": "09:00", "End_Time": "10:00"},
            "S6": {"Day": "Wednesday", "Start_Time": "10:00", "End_Time": "11:00"},
            "S7": {"Day": "Thursday", "Start_Time": "09:00", "End_Time": "10:00"},
            "S8": {"Day": "Thursday", "Start_Time": "10:00", "End_Time": "11:00"},
        }
        algorithm.usable_slots = list(algorithm.dict_timeslots.keys())
        algorithm.slot_order = {s: i for i, s in enumerate(algorithm.usable_slots)}
        algorithm.consecutive_list = [("S1", "S2"), ("S3", "S4"), ("S5", "S6"), ("S7", "S8")]
        algorithm.consecutive_set = set(algorithm.consecutive_list)
        algorithm.classroom_rooms = ["R1"]
        algorithm.lab_rooms = ["L1"]
        algorithm.all_rooms_list = ["R1", "L1"]
        algorithm.dict_batches = {"B1": {"Batch_ID": "B1"}}
        
        # Mock helper functions to avoid complex lookups
        algorithm._room_pool = MagicMock(side_effect=lambda t: ["L1"] if t == "Lab Room" else ["R1"])
        algorithm._instrs_for_course = MagicMock(return_value=["I1"])
        algorithm._batches_for_division = MagicMock(return_value=["B1"])

    def test_theory_frequency(self):
        """Verify theory subjects appear 3-4 times per week."""
        for _ in range(10): # Run multiple times to check randomness
            chrom = algorithm.generate_chromosome("A")
            flat = [g for session in chrom for g in session]
            
            counts = {}
            for gene in flat:
                cid = gene[0]
                counts[cid] = counts.get(cid, 0) + 1
            
            self.assertIn(counts["C1"], [3, 4], f"Theory C1 appeared {counts['C1']} times")
            self.assertIn(counts["C2"], [3, 4], f"Theory C2 appeared {counts['C2']} times")

    def test_lab_frequency_and_consecutive(self):
        """Verify lab subjects occur 2-3 times (blocks) and are consecutive."""
        for _ in range(10):
            chrom = algorithm.generate_chromosome("A")
            
            lab_sessions = [session for session in chrom if session[0][0] == "L1"]
            self.assertIn(len(lab_sessions), [2, 3], f"Lab L1 has {len(lab_sessions)} sessions")
            
            for session in lab_sessions:
                self.assertEqual(len(session), 2, "Lab session must have 2 genes")
                slot_a = session[0][3]
                slot_b = session[1][3]
                self.assertTrue(
                    (slot_a, slot_b) in algorithm.consecutive_set or (slot_b, slot_a) in algorithm.consecutive_set,
                    f"Lab slots {slot_a}, {slot_b} are not consecutive"
                )

    def test_no_single_appearance(self):
        """Verify no subject appears only once."""
        for _ in range(10):
            chrom = algorithm.generate_chromosome("A")
            flat = [g for session in chrom for g in session]
            
            counts = {}
            for gene in flat:
                cid = gene[0]
                counts[cid] = counts.get(cid, 0) + 1
            
            for cid, count in counts.items():
                self.assertGreater(count, 1, f"Subject {cid} appeared only once")

    def test_nsga_generation(self):
        """Verify NSGA generator follows the same rules."""
        for _ in range(10):
            chrom = algorithm.nsga_generate_chromosome()
            
            counts = {}
            for gene in chrom:
                cid = gene[0]
                counts[cid] = counts.get(cid, 0) + 1
            
            self.assertIn(counts["C1"], [3, 4])
            self.assertIn(counts["L1"], [4, 6]) # 2 sessions * 2 slots or 3 sessions * 2 slots

if __name__ == "__main__":
    unittest.main()
