-- Initial application data for the Clinical NIS database.
-- Patient data is synthetic but is the regular dataset for this project.
BEGIN;

-- 1 administrator, 1 registrar, 3 doctors.
INSERT INTO users (
    id, email, password_hash, first_name, last_name, role_id,
    is_active, must_change_password
)
SELECT
    initial_user.id,
    initial_user.email,
    '$argon2id$v=19$m=65536,t=3,p=4$7fNSvFEdLv8pb1xdq1WiQw$1eTYIZcjlQOglUbdKCbtZcSV70g/XE+1x+W/dso1SnM',
    initial_user.first_name,
    initial_user.last_name,
    r.id,
    true,
    true
FROM (
    VALUES
        ('10000000-0000-4000-8000-000000000101'::uuid, 'admin@example.com', 'Eva', 'Kováčová', 'administrator'),
        ('10000000-0000-4000-8000-000000000102'::uuid, 'registrar@example.com', 'Martin', 'Nagy', 'registrar'),
        ('10000000-0000-4000-8000-000000000103'::uuid, 'doctor1@example.com', 'Peter', 'Kováč', 'doctor'),
        ('10000000-0000-4000-8000-000000000104'::uuid, 'doctor2@example.com', 'Lucia', 'Horváthová', 'doctor'),
        ('10000000-0000-4000-8000-000000000105'::uuid, 'doctor3@example.com', 'Michal', 'Novák', 'doctor')
) AS initial_user(id, email, first_name, last_name, role_code)
JOIN roles r ON r.code = initial_user.role_code
ON CONFLICT (id) DO NOTHING;

-- 100 application patients: 95 Slovaks and 5 Ukrainians.
WITH patient_numbers AS (
    SELECT
        generate_series(1, 100) AS i
),
patient_distribution AS (
    SELECT
        i,
        row_number() OVER (
            ORDER BY hashtextextended('birth-group-order-' || i::text, 731)
        ) AS birth_group_position
    FROM patient_numbers
),
patient_data AS (
    SELECT
        i,
        CASE
            WHEN i <= 3 THEN 'Ján'
            WHEN i <= 6 THEN 'Mária'
            WHEN i <= 9 THEN 'Peter'
            WHEN i <= 95 AND i % 2 = 0 THEN
                (ARRAY['Mária','Anna','Zuzana','Katarína','Jana','Eva','Lucia','Martina','Petra','Alžbeta',
                       'Elena','Veronika','Nina','Kristína','Lenka','Sofia','Viktória','Júlia','Barbora','Tatiana'])[(i % 20) + 1]
            WHEN i <= 95 THEN
                (ARRAY['Ján','Peter','Martin','Michal','Tomáš','Lukáš','Andrej','Juraj','Jozef','Jakub',
                       'Samuel','Marek','Ľubomír','Vladimír','Richard','Matej','Dominik','Patrik','Daniel','Pavol'])[(i % 20) + 1]
            WHEN i = 96 THEN 'Oleksandr'
            WHEN i = 97 THEN 'Hanna'
            WHEN i = 98 THEN 'Artem'
            WHEN i = 99 THEN 'Olena'
            ELSE 'Mykola'
        END AS first_name,
        CASE
            WHEN i <= 3 THEN 'Novák'
            WHEN i <= 6 THEN 'Horváthová'
            WHEN i <= 9 THEN 'Kováč'
            WHEN i <= 95 THEN
                (ARRAY['Novák','Horváth','Varga','Tóth','Baláž','Szabó','Molnár','Urban','Hudák','Kováč',
                       'Kučera','Šimko','Nemec','Sedlák','Marek','Bartoš','Ružička','Hruška','Ondrejka','Škrabák'])[(i % 20) + 1]
            WHEN i = 96 THEN 'Shevchenko'
            WHEN i = 97 THEN 'Kovalenko'
            WHEN i = 98 THEN 'Melnyk'
            WHEN i = 99 THEN 'Bondarenko'
            ELSE 'Tkachenko'
        END AS last_name,
        CASE
            WHEN i <= 3 THEN 'male'
            WHEN i <= 6 THEN 'female'
            WHEN i <= 9 THEN 'male'
            WHEN i <= 95 AND i % 2 = 0 THEN 'female'
            WHEN i <= 95 THEN 'male'
            WHEN i IN (97,99) THEN 'female'
            ELSE 'male'
        END AS gender,
        CASE
            WHEN birth_group_position <= 8 THEN
                date '1950-01-01'
                + (abs(hashtextextended('old-birth-date-' || i::text, 732))
                    % (date '1976-11-22' - date '1950-01-01'))::int
            WHEN birth_group_position <= 15 THEN
                date '2017-01-01'
                + (abs(hashtextextended('young-birth-date-' || i::text, 733))
                    % (date '2020-12-31' - date '2017-01-01' + 1))::int
            ELSE
                date '1980-11-23'
                + (abs(hashtextextended('adult-birth-date-' || i::text, 734))
                    % (date '2011-11-22' - date '1980-11-23' + 1))::int
        END::date AS date_of_birth,
        CASE WHEN i <= 95 THEN 'SK' ELSE 'UA' END AS citizenship,
        CASE
            WHEN i % 4 = 0 THEN 'present'
            WHEN i % 7 = 0 THEN 'absent'
            ELSE 'unknown'
        END AS insurance_status
    FROM patient_distribution
)
INSERT INTO patients (
    id, first_name, last_name, date_of_birth, gender,
    citizenship_country_code, phone_e164, email, insurance_status,
    insurance_name, insurance_code, is_active, created_by_id, updated_by_id
)
SELECT
    md5('patient-' || i)::uuid,
    first_name,
    last_name,
    date_of_birth,
    gender,
    citizenship,
    CASE
        WHEN citizenship = 'SK' THEN
            '+4219'
            || lpad((10000000
                + abs(hashtextextended('patient-phone-' || i::text, 841)) % 89999999)::text, 8, '0')
        ELSE
            '+38050'
            || lpad((
                1000000
                + abs(hashtextextended('patient-phone-' || i::text, 842)) % 8999999
            )::text, 7, '0')
    END,
    CASE
        WHEN i % 5 = 0 THEN NULL
        ELSE 'patient.' || i::text || '@example.com'
    END,
    insurance_status,
    CASE
        WHEN insurance_status = 'present' AND i <= 95 THEN
            (ARRAY['Všeobecná zdravotná poisťovňa','Dôvera zdravotná poisťovňa','Union zdravotná poisťovňa'])[i % 3 + 1]
        WHEN insurance_status = 'present' THEN 'Commercial medical insurance'
        ELSE NULL
    END,
    CASE
        WHEN insurance_status = 'present' AND i <= 95 THEN 'INS-' || lpad(i::text, 4, '0')
        WHEN insurance_status = 'present' THEN 'UA-' || lpad(i::text, 4, '0')
        ELSE NULL
    END,
    true,
    '10000000-0000-4000-8000-000000000102'::uuid,
    '10000000-0000-4000-8000-000000000102'::uuid
FROM patient_data;

-- Patient identifiers: real rodné číslo format for Slovaks, TEMP for Ukrainians.
INSERT INTO patient_identifiers (
    id, patient_id, identifier_type, identifier_value, is_active, changed_by_id
)
SELECT
    md5('identifier-' || i)::uuid,
    p.id,
    CASE WHEN i <= 95 THEN 'rodne_number' ELSE 'temporary' END,
    CASE
        WHEN i <= 95 THEN
            lpad((extract(year FROM p.date_of_birth)::int % 100)::text, 2, '0')
            || lpad((
                extract(month FROM p.date_of_birth)::int
                + CASE WHEN p.gender = 'female' THEN 50 ELSE 0 END
            )::text, 2, '0')
            || lpad(extract(day FROM p.date_of_birth)::int::text, 2, '0')
            || '/'
                || lpad((
                    1000
                    + abs(hashtextextended('identifier-suffix-' || i::text, 971)) % 8990
                    + (
                        (
                            -(
                                (
                                    (
                                        (extract(year FROM p.date_of_birth)::int % 100) * 100
                                        + extract(month FROM p.date_of_birth)::int
                                        + CASE WHEN p.gender = 'female' THEN 50 ELSE 0 END
                                    ) * 100
                                    + extract(day FROM p.date_of_birth)::int
                                )::bigint * 10000
                            ) % 11
                        )
                        - (
                            1000
                            + abs(hashtextextended('identifier-suffix-' || i::text, 971)) % 8990
                        ) % 11
                        + 11
                    ) % 11
                )::text, 4, '0')
        ELSE 'TEMP-' || lpad(i::text, 6, '0')
    END,
    true,
    '10000000-0000-4000-8000-000000000102'::uuid
FROM generate_series(1, 100) AS i
JOIN patients p ON p.id = md5('patient-' || i)::uuid;

-- One current address for every patient.
INSERT INTO patient_addresses (
    id, patient_id, street, house_number, apartment, city, postal_code,
    country_code, updated_by_id
)
SELECT
    md5('address-' || i)::uuid,
    md5('patient-' || i)::uuid,
    (ARRAY['Hlavná','Štúrova','Mierová','Námestie slobody','Družstevná','Dunajská','Nábrežná','Uličná'])[i % 8 + 1],
    (10 + i % 150)::text,
    CASE WHEN i % 4 = 0 THEN (i % 40 + 1)::text ELSE NULL END,
    CASE
        WHEN i <= 95 THEN
            (ARRAY['Košice','Bratislava','Prešov','Banská Bystrica','Nitra','Trnava','Žilina','Martin','Poprad','Trenčín'])[i % 10 + 1]
        ELSE
            (ARRAY['Kyiv','Lviv','Odesa','Dnipro','Kharkiv'])[i % 5 + 1]
    END,
    CASE WHEN i <= 95 THEN lpad((80000 + i * 37)::text, 5, '0') ELSE lpad((1000 + i * 17)::text, 5, '0') END,
    CASE WHEN i <= 95 THEN 'SK' ELSE 'UA' END,
    '10000000-0000-4000-8000-000000000102'::uuid
FROM generate_series(1, 100) AS i;

-- Emergency contacts for 60 patients.
INSERT INTO patient_emergency_contacts (
    id, patient_id, first_name, last_name, relationship, phone_e164,
    is_active, updated_by_id
)
SELECT
    md5('emergency-' || i)::uuid,
    md5('patient-' || i)::uuid,
    CASE WHEN i % 2 = 0 THEN 'Anna' ELSE 'Jozef' END,
    (ARRAY['Nováková','Horváthová','Kováčová','Tóthová','Urbanová','Shevchenko','Melnyk'])[i % 7 + 1],
    CASE WHEN i % 3 = 0 THEN 'sibling' WHEN i % 3 = 1 THEN 'spouse' ELSE 'parent' END,
    CASE
        WHEN i <= 95 THEN
            '+4219'
            || lpad((10000000
                + abs(hashtextextended('emergency-phone-' || i::text, 843)) % 89999999)::text, 8, '0')
        ELSE
            '+38067'
            || lpad((
                1000000
                + abs(hashtextextended('emergency-phone-' || i::text, 844)) % 8999999
            )::text, 7, '0')
    END,
    true,
    '10000000-0000-4000-8000-000000000102'::uuid
FROM generate_series(1, 60) AS i;

-- Allergy profiles and selected allergy records.
INSERT INTO allergy_profiles (
    id, patient_id, status, updated_by_id
)
SELECT
    md5('allergy-profile-' || i)::uuid,
    md5('patient-' || i)::uuid,
    CASE WHEN i % 3 = 0 THEN 'no_known_allergies'
         WHEN i % 3 = 1 THEN 'allergies_known'
         ELSE 'unknown' END,
    CASE WHEN i % 2 = 0 THEN '10000000-0000-4000-8000-000000000103'::uuid
         ELSE '10000000-0000-4000-8000-000000000104'::uuid END
FROM generate_series(1, 100) AS i;

INSERT INTO allergies (
    id, patient_id, allergen, reaction, duration_years,
    starts_at_or_changed_at, is_active, updated_by_id
)
SELECT
    md5('allergy-' || i)::uuid,
    md5('patient-' || i)::uuid,
    (ARRAY['Penicillin','Birch pollen','House dust mite','Peanuts','Latex','Ibuprofen'])[i % 6 + 1],
    (ARRAY['rash','swelling','wheezing','nausea','urticaria','breathing difficulty'])[i % 6 + 1],
    1 + (i % 20),
    make_date(2026 - (i % 12), 1 + (i % 12), 1),
    true,
    '10000000-0000-4000-8000-000000000103'::uuid
FROM generate_series(1, 100) AS i
WHERE i % 3 = 1;

-- Current therapies for 45 patients.
INSERT INTO therapies (
    id, patient_id, medication_name, dosage, administration_route, frequency,
    start_date, end_date, end_reason, status, updated_by_id
)
SELECT
    md5('therapy-' || i)::uuid,
    md5('patient-' || i)::uuid,
    (ARRAY['Atorvastatin','Metformin','Levothyroxine','Ramipril','Omeprazole','Cetirizine'])[i % 6 + 1],
    (ARRAY['10 mg','500 mg','50 mcg','5 mg','20 mg','10 mg'])[i % 6 + 1],
    'oral',
    'once daily',
    make_date(2025, 1 + (i % 12), 1 + (i % 25)),
    CASE WHEN i % 5 = 0 THEN make_date(2026, 10 + (i % 2), 15) ELSE NULL END,
    CASE WHEN i % 5 = 0 THEN 'course completed' ELSE NULL END,
    CASE WHEN i % 5 = 0 THEN 'completed' ELSE 'active' END,
    '10000000-0000-4000-8000-000000000103'::uuid
FROM generate_series(1, 45) AS i;

-- 100 appointments. Fulfilled, no-show, cancelled and future planned.
WITH appointment_numbers AS (
    SELECT generate_series(1, 130) AS i
),
appointment_data AS (
    SELECT
        i,
        ('10000000-0000-4000-8000-00000000010'
            || (3 + (i % 3))::text)::uuid AS doctor_id,
        CASE
            WHEN i <= 45 THEN
                timestamptz '2026-08-01 08:00:00+00'
                + ((i / 3) * interval '2 days')
                + ((i % 6) * interval '30 minutes')
            WHEN i <= 60 THEN
                timestamptz '2026-09-01 08:00:00+00'
                + ((i / 3) * interval '2 days')
                + ((i % 6) * interval '30 minutes')
            WHEN i <= 100 THEN
                timestamptz '2026-12-01 08:00:00+00'
                + ((i / 3) * interval '1 day')
                + ((i % 6) * interval '30 minutes')
            WHEN i <= 125 THEN
                timestamptz '2026-10-01 08:00:00+00'
                + ((i / 3) * interval '1 day')
                + ((i % 6) * interval '30 minutes')
            ELSE
                timestamptz '2026-12-15 08:00:00+00'
                + ((i / 3) * interval '1 day')
                + ((i % 6) * interval '30 minutes')
        END AS start_at,
        CASE
            WHEN i <= 45 THEN 'fulfilled'
            WHEN i <= 55 THEN 'no_show'
            WHEN i <= 60 THEN 'cancelled'
            WHEN i <= 125 AND i > 100 THEN 'fulfilled'
            ELSE 'planned'
        END AS status
    FROM appointment_numbers
)
INSERT INTO appointments (
    id, patient_id, doctor_id, created_by_id, start_at,
    duration_minutes, reason, status
)
SELECT
    md5('appointment-' || i)::uuid,
    CASE
        WHEN i > 100 THEN md5('patient-' || (i - 100))::uuid
        ELSE md5('patient-' || i)::uuid
    END,
    doctor_id,
    '10000000-0000-4000-8000-000000000102'::uuid,
    start_at,
    30,
    (ARRAY[
        'Preventive examination',
        'Follow-up consultation',
        'Blood pressure control',
        'Laboratory result review',
        'Recurring headache',
        'Back pain',
        'Skin examination',
        'Medication review'
    ])[i % 8 + 1],
    status
FROM appointment_data;

-- History for every appointment.
INSERT INTO appointment_history (
    id, appointment_id, actor_id, action, field_name, old_value, new_value, reason
)
SELECT
    md5('appointment-history-created-' || i)::uuid,
    md5('appointment-' || i)::uuid,
    '10000000-0000-4000-8000-000000000102'::uuid,
    'created',
    NULL,
    NULL,
    'planned',
    'Initial application appointment'
FROM generate_series(1, 130) AS i;

INSERT INTO appointment_history (
    id, appointment_id, actor_id, action, field_name, old_value, new_value, reason
)
SELECT
    md5('appointment-history-status-' || i)::uuid,
    md5('appointment-' || i)::uuid,
    CASE WHEN i % 2 = 0 THEN '10000000-0000-4000-8000-000000000103'::uuid
         ELSE '10000000-0000-4000-8000-000000000104'::uuid END,
    'status_changed',
    'status',
    'planned',
    a.status,
    CASE WHEN a.status = 'cancelled' THEN 'Patient requested cancellation'
         WHEN a.status = 'no_show' THEN 'Patient did not attend'
         ELSE NULL END
FROM generate_series(1, 130) AS i
JOIN appointments a ON a.id = md5('appointment-' || i)::uuid
WHERE a.status <> 'planned';

-- Completed visits linked to fulfilled appointments.
INSERT INTO visits (
    id, patient_id, doctor_id, appointment_id, status,
    started_at, started_by_id, completed_at, completed_by_id
)
SELECT
    md5('visit-' || a.id::text)::uuid,
    a.patient_id,
    a.doctor_id,
    a.id,
    'completed',
    a.start_at,
    a.doctor_id,
    a.start_at + interval '25 minutes',
    a.doctor_id
FROM appointments a
WHERE a.status = 'fulfilled';

-- Status history for every completed visit.
INSERT INTO visit_status_history (
    id, visit_id, actor_id, new_status, reason
)
SELECT md5('visit-history-planned-' || v.id::text)::uuid,
       v.id, v.started_by_id, 'planned', 'Visit created'
FROM visits v;

INSERT INTO visit_status_history (
    id, visit_id, actor_id, new_status, reason
)
SELECT md5('visit-history-progress-' || v.id::text)::uuid,
       v.id, v.started_by_id, 'in_progress', 'Examination started'
FROM visits v;

INSERT INTO visit_status_history (
    id, visit_id, actor_id, new_status, reason
)
SELECT md5('visit-history-completed-' || v.id::text)::uuid,
       v.id, v.completed_by_id, 'completed', 'Examination completed'
FROM visits v;

-- Completed medical records for the initial application dataset.
INSERT INTO medical_records (
    id, visit_id, patient_id, author_id, status,
    complaints, anamnesis, examination,
    diagnosis_text, diagnosis_icd10_code, recommendations,
    completed_at, completed_by_id
)
SELECT
    md5('medical-record-' || v.id::text)::uuid,
    v.id,
    v.patient_id,
    v.doctor_id,
    'completed',
    (ARRAY[
        'General fatigue',
        'Recurring headache',
        'Back pain',
        'Elevated blood pressure',
        'Seasonal respiratory symptoms',
        'Follow-up visit',
        'Abdominal discomfort',
        'Routine preventive examination'
    ])[((row_number() OVER (ORDER BY v.id)) % 8) + 1],
    'Patient reports symptoms of several weeks duration. No acute deterioration documented.',
    'Vital signs assessed. Clinical examination was within expected limits without acute findings.',
    (ARRAY[
        'Essential hypertension',
        'Migraine',
        'Lumbar pain',
        'Upper respiratory infection',
        'Tension headache',
        'Seasonal allergic rhinitis',
        'Dyspepsia',
        'Routine general examination'
    ])[((row_number() OVER (ORDER BY v.id)) % 8) + 1],
    CASE WHEN (row_number() OVER (ORDER BY v.id)) % 2 = 0 THEN
        (ARRAY['I10','G43.9','M54.5','J06.9','G44.2','J30.1','K30','Z00.0'])[((row_number() OVER (ORDER BY v.id)) % 8) + 1]
    ELSE NULL END,
    'Continue follow-up as recommended. Return earlier if symptoms worsen.',
    v.completed_at,
    v.completed_by_id
FROM visits v;

-- Clinical snapshots for completed visits.
INSERT INTO visit_clinical_snapshots (
    id, visit_id, allergy_profile_status, allergies_snapshot,
    therapies_snapshot, captured_at, captured_by_id
)
SELECT
    md5('snapshot-' || v.id::text)::uuid,
    v.id,
    ap.status,
    COALESCE(
        (SELECT jsonb_agg(jsonb_build_object(
            'allergen', a.allergen,
            'reaction', a.reaction,
            'duration_years', a.duration_years
        )) FROM allergies a
         WHERE a.patient_id = v.patient_id AND a.is_active),
        '[]'::jsonb
    ),
    COALESCE(
        (SELECT jsonb_agg(jsonb_build_object(
            'medication_name', t.medication_name,
            'dosage', t.dosage,
            'administration_route', t.administration_route,
            'frequency', t.frequency,
            'status', t.status
        )) FROM therapies t
         WHERE t.patient_id = v.patient_id AND t.status = 'active'),
        '[]'::jsonb
    ),
    v.completed_at,
    v.completed_by_id
FROM visits v
JOIN allergy_profiles ap ON ap.patient_id = v.patient_id;

-- Vital signs for each completed visit.
INSERT INTO vital_signs (
    id, visit_id, systolic_blood_pressure, diastolic_blood_pressure,
    pulse, height_cm, weight_kg, measured_at, author_id
)
SELECT
    md5('vital-' || v.id::text)::uuid,
    v.id,
    105 + ((extract(day from v.completed_at)::int + abs(hashtextextended(v.patient_id::text, 1)) % 45)::int),
    65 + ((extract(day from v.completed_at)::int) % 20),
    58 + ((extract(hour from v.completed_at)::int + abs(hashtextextended(v.patient_id::text, 2)) % 35)::int),
    CASE WHEN abs(hashtextextended(v.patient_id::text, 3)) % 5 = 0 THEN NULL
         ELSE 165 + (abs(hashtextextended(v.patient_id::text, 3)) % 25)::int END,
    CASE WHEN abs(hashtextextended(v.patient_id::text, 4)) % 4 = 0 THEN NULL
         ELSE 62 + (abs(hashtextextended(v.patient_id::text, 4)) % 35)::int END,
    v.completed_at,
    v.completed_by_id
FROM visits v;

-- A small set of medically meaningful amendments.
WITH numbered AS (
    SELECT mr.*, row_number() OVER (ORDER BY mr.id) AS rn
    FROM medical_records mr
)
INSERT INTO medical_record_amendments (
    id, medical_record_id, author_id, field_name, old_value, new_value, reason
)
SELECT
    md5('amendment-' || mr.id::text)::uuid,
    mr.id,
    mr.author_id,
    'recommendations',
    mr.recommendations,
    mr.recommendations || ' Added follow-up appointment.',
    'Initial application correction example'
FROM numbered mr
WHERE mr.rn <= 12;

-- Audit trail entries for initial data operations.
INSERT INTO audit_events (
    id, actor_id, event_type, patient_id, object_type, object_id, changed_fields
)
SELECT
    md5('audit-patient-' || p.id::text)::uuid,
    '10000000-0000-4000-8000-000000000102'::uuid,
    'patient.created',
    p.id,
    'patient',
    p.id,
    jsonb_build_object('action', 'initial_data_load')
FROM patients p;

SELECT setval(
    'patient_temporary_identifier_seq',
    GREATEST(
        COALESCE(
            (
                SELECT max(substring(identifier_value from 6)::bigint)
                FROM patient_identifiers
                WHERE identifier_type = 'temporary'
                  AND identifier_value ~ '^TEMP-[0-9]+$'
            ),
            0
        ),
        1
    )
);

COMMIT;
