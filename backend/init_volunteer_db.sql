-- =====================================
-- Step 1: Create the database (optional)
-- =====================================
CREATE DATABASE volunteer_db;

-- Connect to the new database
\c volunteer_db;

-- =====================================
-- Step 2: Create the Students Table
-- =====================================
CREATE TABLE students (
    student_id SERIAL PRIMARY KEY,       -- Auto-incrementing supervisor ID
    first_name VARCHAR(50) NOT NULL,     -- Supervisor's first name
    last_name VARCHAR(50) NOT NULL,      -- Supervisor's last name
    email VARCHAR(100) UNIQUE,           -- Unique supervisor email
    phone VARCHAR(15),                   -- Supervisor's contact number
    grade_level INT,                    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP         
);

-- =====================================
-- Step 3: Create the Supervisors Table
-- =====================================
-- (placeholder for future user system)
CREATE TABLE supervisors (
    supervisor_id SERIAL PRIMARY KEY,            -- Auto-incrementing supervisor ID
    first_name VARCHAR(50) NOT NULL,            -- Supervisor's first name
    last_name VARCHAR(50) NOT NULL,              -- Supervisor's last name
    email VARCHAR(100) UNIQUE,                   -- Unique supervisor email
    phone VARCHAR(15),                             -- Supervisor's contact number
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP   -- Record creation timestamp
);

-- =====================================
-- Step 4: Create the Volunteer Hours Table
-- =====================================
CREATE TABLE volunteer_hours (
    log_id SERIAL PRIMARY KEY,              -- Unique ID for each volunteer log        
    student_id INT NOT NULL,                 -- Links to the student who performed the activity     
    supervisor_id INT,                       -- optional link to supervisor
    activity VARCHAR(100) NOT NULL,           -- Organization or group where service was done
    organization VARCHAR(100),               -- Number of hours served (max 999.99)  
    hours DECIMAL(5,2) NOT NULL,             -- Date the volunteer work occurred
    date DATE NOT NULL,                      -- Optional notes or reflections
    notes TEXT,                              
    verified BOOLEAN DEFAULT FALSE,          
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(student_id)
        ON DELETE CASCADE,
    FOREIGN KEY (supervisor_id) REFERENCES supervisors(supervisor_id)
        ON DELETE SET NULL   -- if a supervisor is deleted, log keeps record
);

-- =====================================
-- Step 5: Create the Notifications Table
-- =====================================
CREATE TABLE notifications (
    notification_id SERIAL PRIMARY KEY,                      -- Unique notification ID
    supervisor_id INT NOT NULL REFERENCES supervisors(supervisor_id)
        ON DELETE CASCADE,
    student_id INT NOT NULL REFERENCES students(student_id)
        ON DELETE CASCADE,
    log_id INT REFERENCES volunteer_hours(log_id)
        ON DELETE CASCADE,
    message TEXT NOT NULL,                                   -- The notification text
    is_read BOOLEAN DEFAULT FALSE,                           -- Whether it’s been viewed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP            -- When it was created
);
