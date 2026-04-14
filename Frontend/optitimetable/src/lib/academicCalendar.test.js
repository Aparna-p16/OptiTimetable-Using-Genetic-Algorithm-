import { getAcademicStatus } from './academicCalendar.js';

/**
 * Basic Validation Script for Academic Calendar Detection
 */
const runTests = () => {
  console.log("--- Academic Calendar Detection Tests ---");

  const testCases = [
    { date: new Date(2026, 3, 1), expectedSem: 'even', label: 'April 2026' }, // SEM-II
    { date: new Date(2024, 8, 15), expectedSem: 'odd', label: 'Sept 2024' },  // SEM-I
    { date: new Date(2025, 0, 10), expectedSem: 'even', label: 'Jan 2025' },  // SEM-II
    { date: new Date(2025, 5, 20), expectedSem: 'odd', label: 'June 2025' },  // SEM-I
    { date: new Date(2025, 11, 25), expectedSem: 'even', label: 'Dec 2025' }, // SEM-II
    // Boundary Tests
    { date: new Date(2025, 5, 1), expectedSem: 'odd', label: 'June 1st 2025' }, 
    { date: new Date(2025, 10, 30), expectedSem: 'odd', label: 'Nov 30th 2025' },
    { date: new Date(2025, 11, 1), expectedSem: 'even', label: 'Dec 1st 2025' },
    { date: new Date(2026, 4, 31), expectedSem: 'even', label: 'May 31st 2026' },
  ];


  testCases.forEach(({ date, expectedSem, label }) => {
    const status = getAcademicStatus(date);
    const success = status.semesterType === expectedSem;
    console.log(`[${success ? 'PASS' : 'FAIL'}] ${label}: Detected ${status.semesterLabel} in ${status.ay}`);
    if (!success) {
      console.error(`  Expected ${expectedSem}, got ${status.semesterType}`);
    }
  });

  console.log("--- Date Calculation Verification ---");
  const aprilStatus = getAcademicStatus(new Date(2026, 3, 1));
  console.log(`April 2026 Start: ${aprilStatus.dates.formatted.semesterStart}`);
  console.log(`April 2026 End: ${aprilStatus.dates.formatted.semesterEnd}`);
  console.log(`April 2026 Exams: ${aprilStatus.dates.formatted.examStart}`);
  console.log(`April 2026 Results: ${aprilStatus.dates.formatted.results}`);
};

// Note: In a real environment, this would be part of a proper test suite.
// Exporting for potential CLI execution or manual verification.
export default runTests;
