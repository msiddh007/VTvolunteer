-- Connect to the database
\c volunteer_db

-- Step 1: Capture the current working directory where the script is
\set cwd `cd`

-- Step 2: Load students
\copy students (first_name, last_name, email, phone, grade_level, created_at)
FROM :'cwd'/students.csv WITH (FORMAT csv, HEADER true, NULL '', DELIMITER ',', QUOTE '"');

-- Step 3: Load supervisors
\copy supervisors (first_name, last_name, email, phone, created_at)
FROM :'cwd'/supervisors.csv WITH (FORMAT csv, HEADER true, NULL '', DELIMITER ',', QUOTE '"');

-- Step 4: Load volunteer_hours
\copy volunteer_hours (
    student_id, supervisor_id, activity, organization, hours, date, notes, verified, created_at
)
FROM :'cwd'/volunteer_hours.csv WITH (FORMAT csv, HEADER true, NULL '', DELIMITER ',', QUOTE '"');