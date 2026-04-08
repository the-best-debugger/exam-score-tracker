import { useState } from "react";

const BACKEND_URL = "http://localhost:3000";

function createEmptySemester(index) {
  return {
    semesterName: `Semester ${index + 1}`,
    subjects: [
      {
        subjectName: "Subject 1",
        caScoresText: "",
        retakeScoresText: "",
      },
    ],
  };
}

function parseScores(raw) {
  if (!raw.trim()) return [];
  return raw
    .split(",")
    .map((item) => Number(item.trim()))
    .filter((n) => !Number.isNaN(n) && n >= 0 && n <= 100);
}

export default function App() {
  const [semesterCount, setSemesterCount] = useState(1);
  const [semesters, setSemesters] = useState([createEmptySemester(0)]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const buildSemesters = () => {
    if (semesterCount < 1 || semesterCount > 8) {
      setStatus("Semester count must be between 1 and 8.");
      return;
    }
    setSemesters(Array.from({ length: semesterCount }, (_, i) => createEmptySemester(i)));
    setStatus("Semester form generated.");
    setResult(null);
  };

  const setSemesterField = (semesterIdx, key, value) => {
    setSemesters((prev) =>
      prev.map((semester, i) =>
        i === semesterIdx ? { ...semester, [key]: value } : semester
      )
    );
  };

  const setSubjectCount = (semesterIdx, count) => {
    setSemesters((prev) =>
      prev.map((semester, i) => {
        if (i !== semesterIdx) return semester;
        const nextCount = Math.max(1, Math.min(12, Number(count) || 1));
        const nextSubjects = Array.from({ length: nextCount }, (_, sIdx) => {
          const existing = semester.subjects[sIdx];
          return (
            existing || {
              subjectName: `Subject ${sIdx + 1}`,
              caScoresText: "",
              retakeScoresText: "",
            }
          );
        });
        return { ...semester, subjects: nextSubjects };
      })
    );
  };

  const setSubjectField = (semesterIdx, subjectIdx, key, value) => {
    setSemesters((prev) =>
      prev.map((semester, i) => {
        if (i !== semesterIdx) return semester;
        const updatedSubjects = semester.subjects.map((subject, j) =>
          j === subjectIdx ? { ...subject, [key]: value } : subject
        );
        return { ...semester, subjects: updatedSubjects };
      })
    );
  };

  const analyze = async () => {
    const payload = {
      semesters: semesters.map((semester, i) => ({
        semesterName: semester.semesterName.trim() || `Semester ${i + 1}`,
        subjects: semester.subjects.map((subject, j) => ({
          subjectName: subject.subjectName.trim() || `Subject ${j + 1}`,
          caScores: parseScores(subject.caScoresText),
          retakeScores: parseScores(subject.retakeScoresText),
        })),
      })),
    };

    const hasMissingCA = payload.semesters.some((semester) =>
      semester.subjects.some((subject) => subject.caScores.length < 5)
    );
    if (hasMissingCA) {
      setStatus("Each subject needs at least 5 valid CA marks (0-100).");
      return;
    }

    try {
      setLoading(true);
      setStatus("Analyzing marks with AI...");
      setResult(null);

      const response = await fetch(`${BACKEND_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Request failed");
      }
      setResult(data);
      setStatus("Analysis complete.");
    } catch (error) {
      setStatus(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <header>
        <h1>Exam Score Tracker AI</h1>
        <p>
          Track 5 CAs, include retakes, compute best-of marks by semester, and
          get AI feedback.
        </p>
      </header>

      <section className="card">
        <label>Number of semesters</label>
        <input
          type="number"
          min={1}
          max={8}
          value={semesterCount}
          onChange={(e) => setSemesterCount(Number(e.target.value))}
        />
        <button onClick={buildSemesters}>Build Semester Form</button>
      </section>

      {semesters.map((semester, i) => (
        <section className="card semester-block" key={`sem-${i}`}>
          <label>Semester Name</label>
          <input
            type="text"
            value={semester.semesterName}
            onChange={(e) => setSemesterField(i, "semesterName", e.target.value)}
          />

          <label>Number of Subjects</label>
          <input
            type="number"
            min={1}
            max={12}
            value={semester.subjects.length}
            onChange={(e) => setSubjectCount(i, e.target.value)}
          />

          {semester.subjects.map((subject, j) => (
            <div className="subject-block" key={`sem-${i}-sub-${j}`}>
              <label>Subject Name</label>
              <input
                type="text"
                value={subject.subjectName}
                onChange={(e) => setSubjectField(i, j, "subjectName", e.target.value)}
              />
              <label>5 CA scores (comma separated)</label>
              <input
                type="text"
                placeholder="18,20,16,19,17"
                value={subject.caScoresText}
                onChange={(e) => setSubjectField(i, j, "caScoresText", e.target.value)}
              />
              <label>Retake scores (optional, comma separated)</label>
              <input
                type="text"
                placeholder="21,22"
                value={subject.retakeScoresText}
                onChange={(e) => setSubjectField(i, j, "retakeScoresText", e.target.value)}
              />
            </div>
          ))}
        </section>
      ))}

      <section className="card">
        <button disabled={loading} onClick={analyze}>
          {loading ? "Analyzing..." : "Analyze With AI"}
        </button>
        <p className="status">{status}</p>
      </section>

      {result && (
        <section className="card">
          <h2>Computed Results (Best-of logic)</h2>
          {result.computed.map((semester) => (
            <article key={semester.semesterName}>
              <h3>
                {semester.semesterName} (avg: {semester.semesterAverage})
              </h3>
              <ul>
                {semester.subjects.map((subject) => (
                  <li key={`${semester.semesterName}-${subject.subjectName}`}>
                    {subject.subjectName}: best five [{subject.bestFiveScores.join(", ")}] -
                    &gt; avg {subject.average}
                  </li>
                ))}
              </ul>
            </article>
          ))}
          <h2>AI Insights</h2>
          <pre>{result.insights}</pre>
        </section>
      )}
    </main>
  );
}
