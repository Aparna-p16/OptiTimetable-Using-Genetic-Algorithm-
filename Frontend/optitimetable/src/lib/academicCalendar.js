/**
 * Academic Calendar Utility
 * 
 * Handles dynamic detection of Academic Year (AY) and Semester (SEM)
 * based on the current date and configurable academic rules.
 */

export const DEFAULT_CONFIG = {
  // Month where the academic year starts (0 = January, 5 = June)
  ayStartMonth: 5, 
  // Month ranges for semesters (inclusive)
  oddSemesterMonths: [5, 6, 7, 8, 9, 10], // June to November (SEM I, III, V, VII)
  evenSemesterMonths: [11, 0, 1, 2, 3, 4], // December to May (SEM II, IV, VI, VIII)
  // Default offsets for specific events (in days from semester start)
  examStartOffset: 120, // ~4 months in
  resultOffset: 150,    // ~5 months in
};

/**
 * Detects the current academic status with strict June-May boundary
 */
export const getAcademicStatus = (date = new Date(), config = DEFAULT_CONFIG) => {
  try {
    if (!(date instanceof Date) || isNaN(date)) {
      throw new Error("Invalid date provided to academic calendar utility");
    }

    const month = date.getMonth();
    const year = date.getFullYear();
    const day = date.getDate();
    
    // 1. Calculate Academic Year (AY) - June 1st boundary
    // If month is before June, the AY started in the previous calendar year
    const ayStartYear = month < 5 ? year - 1 : year;
    const ayEndYear = ayStartYear + 1;
    const ayString = `A.Y ${ayStartYear}–${ayEndYear.toString().slice(-2)}`;

    // 2. Detect Semester (SEM) - June-Nov (Odd), Dec-May (Even)
    let semesterType = 'odd';
    let semesterLabel = 'Odd Semester';
    
    // Dec (11) to May (4)
    if (month === 11 || month <= 4) {
      semesterType = 'even';
      semesterLabel = 'Even Semester';
    }

    // Dynamic semester numbers based on year (if needed by UI)
    const semMapping = {
      'SE': semesterType === 'odd' ? 'III' : 'IV',
      'TE': semesterType === 'odd' ? 'V' : 'VI',
      'BE': semesterType === 'odd' ? 'VII' : 'VIII',
      'FE': semesterType === 'odd' ? 'I' : 'II'
    };

    // 3. Calculate Dynamic Dates
    const semStartDate = new Date(ayStartYear, 5, 1); // Default June 1st
    if (semesterType === 'even') {
      semStartDate.setFullYear(month === 11 ? year : year - 1);
      semStartDate.setMonth(11); // December 1st
      semStartDate.setDate(1);
    }

    const semEndDate = new Date(semStartDate);
    semEndDate.setMonth(semEndDate.getMonth() + 6);
    semEndDate.setDate(0); 

    return {
      ay: ayString,
      semesterType,
      semesterLabel,
      semMapping,
      currentDate: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' }),
      dates: {
        semesterStart: semStartDate,
        semesterEnd: semEndDate,
        formatted: {
          semesterStart: semStartDate.toLocaleDateString('en-GB'),
          semesterEnd: semEndDate.toLocaleDateString('en-GB')
        }
      }
    };
  } catch (error) {
    console.error("Academic Calendar Error:", error);
    return {
      ay: `A.Y ${new Date().getFullYear()}-${(new Date().getFullYear()+1).toString().slice(-2)}`,
      semesterType: "odd",
      semesterLabel: "Odd Semester",
      error: error.message
    };
  }
};

/**
 * Validates if a given date falls within the expected range of an AY
 */
export const isDateInAcademicYear = (date, ayStartYear) => {
  const start = new Date(ayStartYear, DEFAULT_CONFIG.ayStartMonth, 1);
  const end = new Date(ayStartYear + 1, DEFAULT_CONFIG.ayStartMonth, 0);
  return date >= start && date <= end;
};
