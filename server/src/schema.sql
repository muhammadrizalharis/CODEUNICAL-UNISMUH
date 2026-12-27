-- Tabel kelas, soal, ujian, dan jawaban. Akun dan audit ada di base/schema.sql.
CREATE TABLE IF NOT EXISTS courses (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  code       TEXT UNIQUE,  -- kode gabung; NULL berarti kelas tidak menerima anggota baru
  created_at INTEGER NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS courses_teacher ON courses (teacher_id);

CREATE TABLE IF NOT EXISTS members (
  course_id INTEGER NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  user_id   INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (course_id, user_id)
) STRICT, WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS members_user ON members (user_id);

CREATE TABLE IF NOT EXISTS problems (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  function_name TEXT NOT NULL,
  starter       TEXT NOT NULL,
  solution      TEXT NOT NULL,  -- hanya untuk pengajar
  cases_version INTEGER NOT NULL DEFAULT 1
) STRICT;

CREATE INDEX IF NOT EXISTS problems_teacher ON problems (teacher_id);

-- args dan expected disimpan sebagai teks JSON, supaya tampil persis seperti yang ditulis pengajar.
CREATE TABLE IF NOT EXISTS cases (
  problem_id INTEGER NOT NULL REFERENCES problems (id) ON DELETE CASCADE,
  position   INTEGER NOT NULL,
  hidden     INTEGER NOT NULL CHECK (hidden IN (0, 1)),
  args       TEXT NOT NULL,
  expected   TEXT NOT NULL,
  PRIMARY KEY (problem_id, position)
) STRICT, WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS exams (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id    INTEGER NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  kind         TEXT NOT NULL CHECK (kind IN ('practice', 'exam')),
  starts_at    INTEGER NOT NULL,
  ends_at      INTEGER NOT NULL CHECK (ends_at > starts_at),
  minutes      INTEGER,  -- batas tiap peserta sejak ia mulai; NULL berarti sampai ends_at
  published_at INTEGER
) STRICT;

CREATE INDEX IF NOT EXISTS exams_course ON exams (course_id);

CREATE TABLE IF NOT EXISTS exam_problems (
  exam_id    INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
  problem_id INTEGER NOT NULL REFERENCES problems (id),
  position   INTEGER NOT NULL,
  points     INTEGER NOT NULL,
  PRIMARY KEY (exam_id, problem_id)
) STRICT, WITHOUT ROWID;

CREATE INDEX IF NOT EXISTS exam_problems_problem ON exam_problems (problem_id);

CREATE TABLE IF NOT EXISTS attempts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  exam_id      INTEGER NOT NULL REFERENCES exams (id) ON DELETE CASCADE,
  user_id      INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  started_at   INTEGER NOT NULL,
  submitted_at INTEGER,
  UNIQUE (exam_id, user_id)
) STRICT;

CREATE INDEX IF NOT EXISTS attempts_user ON attempts (user_id);

-- version bertambah tiap kali disimpan, supaya dua tab tidak saling menimpa tanpa diketahui.
CREATE TABLE IF NOT EXISTS answers (
  attempt_id INTEGER NOT NULL REFERENCES attempts (id) ON DELETE CASCADE,
  problem_id INTEGER NOT NULL REFERENCES problems (id) ON DELETE CASCADE,
  code       TEXT NOT NULL,
  version    INTEGER NOT NULL,
  saved_at   INTEGER NOT NULL,
  PRIMARY KEY (attempt_id, problem_id)
) STRICT, WITHOUT ROWID;

-- version dan cases_version mencatat jawaban dan kasus uji mana yang dinilai. Bila salah satunya berubah
-- lagi, nilainya dianggap usang.
CREATE TABLE IF NOT EXISTS scores (
  attempt_id    INTEGER NOT NULL REFERENCES attempts (id) ON DELETE CASCADE,
  problem_id    INTEGER NOT NULL REFERENCES problems (id) ON DELETE CASCADE,
  version       INTEGER NOT NULL,
  cases_version INTEGER NOT NULL,
  passed        INTEGER NOT NULL,
  total         INTEGER NOT NULL,
  manual        REAL,  -- poin yang ditetapkan pengajar, menggantikan hitungan passed/total
  note          TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (attempt_id, problem_id)
) STRICT, WITHOUT ROWID;

-- Satu baris untuk tiap soal pada tiap pengerjaan, termasuk yang belum dijawab atau belum dinilai.
CREATE VIEW IF NOT EXISTS cells AS
SELECT a.id AS attempt_id, a.exam_id, ep.problem_id, ep.position, ep.points AS max,
       n.code, coalesce(n.version, 0) AS version, p.cases_version,
       s.passed, s.total, s.manual, s.note,
       s.version IS NOT NULL AS graded,
       s.version IS NOT NULL AND (s.version <> coalesce(n.version, 0) OR s.cases_version <> p.cases_version) AS stale
FROM attempts a
JOIN exam_problems ep ON ep.exam_id = a.exam_id
JOIN problems p ON p.id = ep.problem_id
LEFT JOIN answers n ON n.attempt_id = a.id AND n.problem_id = ep.problem_id
LEFT JOIN scores s ON s.attempt_id = a.id AND s.problem_id = ep.problem_id;
