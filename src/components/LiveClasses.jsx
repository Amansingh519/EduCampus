import { useCallback, useEffect, useState } from "react";
import {
  Video,
  CalendarDays,
  Clock,
  RefreshCw,
  Plus,
  X,
} from "lucide-react";

import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
} from "@livekit/components-react";

import "@livekit/components-styles";
import "../styles/liveClasses.css";

const API_URL = "http://localhost:5000/api";

function getLocalDateTime() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

/* =========================
   LIVEKIT MEETING ROOM
========================= */

function MeetingRoom({ liveClass, onClose }) {
  const [token, setToken] = useState("");
  const [serverUrl, setServerUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const getLiveKitToken = async () => {
      try {
        setLoading(true);
        setError("");

        const authToken = localStorage.getItem("educampusToken");

        const response = await fetch(`${API_URL}/livekit/token`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(authToken
              ? { Authorization: `Bearer ${authToken}` }
              : {}),
          },
          body: JSON.stringify({
            liveClassId: liveClass._id,
          }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "LiveKit token nahi mil paaya.");
        }

        if (!data.token || !data.serverUrl) {
          throw new Error("Backend se LiveKit token ya server URL nahi mila.");
        }

        if (!cancelled) {
          setToken(data.token);
          setServerUrl(data.serverUrl);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Meeting connect nahi ho paayi.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    getLiveKitToken();

    return () => {
      cancelled = true;
    };
  }, [liveClass._id]);

  return (
    <section className="lc-meeting">
      <div className="lc-meeting-header">
        <div>
          <h3>EduCampus Live Classroom</h3>
          <p>{liveClass.title}</p>
        </div>

        <button
          type="button"
          className="lc-button lc-danger"
          onClick={onClose}
        >
          <X size={16} /> Leave
        </button>
      </div>

      {loading && (
        <div className="lc-help">Live class connect ho rahi hai...</div>
      )}

      {error && <div className="lc-error">{error}</div>}

      {!loading && token && serverUrl && (
        <div className="lc-livekit-frame">
          <LiveKitRoom
            token={token}
            serverUrl={serverUrl}
            connect={true}
            video={true}
            audio={true}
            onDisconnected={onClose}
          >
            <RoomAudioRenderer />
            <VideoConference />
          </LiveKitRoom>
        </div>
      )}

      <p className="lc-help">
        Camera, microphone, screen sharing aur participants ke controls
        meeting ke andar milenge.
      </p>
    </section>
  );
}

/* =========================
   MAIN LIVE CLASSES
========================= */

export default function LiveClasses({ role = "student" }) {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState(getLocalDateTime());

  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [joining, setJoining] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [meeting, setMeeting] = useState(null);

  const token = () => localStorage.getItem("educampusToken");

  /* =========================
     LOAD CLASSES
  ========================= */

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const endpoint =
        role === "faculty" ? "/live-classes/my" : "/live-classes/student";

      const response = await fetch(`${API_URL}${endpoint}`, {
        headers: {
          ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Classes load nahi hui.");
      }

      setClasses(
        Array.isArray(data)
          ? data
          : data.classes || data.liveClasses || []
      );
    } catch (err) {
      setError(err.message || "Backend se connect nahi ho paaya.");
    } finally {
      setLoading(false);
    }
  }, [role]);

  /* =========================
     LOAD FACULTY SUBJECTS
  ========================= */

  const loadSubjects = useCallback(async () => {
    if (role !== "faculty") return;

    try {
      const response = await fetch(`${API_URL}/subjects/my`, {
        headers: {
          ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Subjects load nahi hue.");
      }

      setSubjects(data.subjects || []);
    } catch (err) {
      setError(err.message || "Subjects load nahi hue.");
    }
  }, [role]);

  useEffect(() => {
    loadClasses();
    loadSubjects();
  }, [loadClasses, loadSubjects]);

  const currentSubject = subjects.find(
    (subject) => subject._id === selectedSubject
  );
    /* =========================
     SCHEDULE CLASS
  ========================= */

  const scheduleClass = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!currentSubject) {
      setError("Pehle apna subject select karo.");
      return;
    }

    if (new Date(scheduledAt).getTime() <= Date.now()) {
      setError("Future date aur time select karo.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/live-classes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          subject: currentSubject._id,
          course: currentSubject.course,
          department: currentSubject.department,
          semester: Number(currentSubject.semester),
          scheduledAt: new Date(scheduledAt).toISOString(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Class schedule nahi hui.");
      }

      setTitle("");
      setDescription("");
      setSelectedSubject("");
      setScheduledAt(getLocalDateTime());
      setShowForm(false);
      setNotice("Live class successfully schedule ho gayi.");

      await loadClasses();
    } catch (err) {
      setError(err.message || "Class schedule nahi ho paayi.");
    } finally {
      setSaving(false);
    }
  };

  /* =========================
     JOIN LIVEKIT CLASS
  ========================= */

  const joinLiveClass = async (liveClass) => {
    setError("");
    setNotice("");
    setJoining(true);

    try {
      const authToken = token();

      if (!authToken) {
        throw new Error("Login token nahi mila. Dobara login karo.");
      }

      const response = await fetch(`${API_URL}/livekit/token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          liveClassId: liveClass._id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Live class join nahi ho paayi.");
      }

      if (!data.token || !data.serverUrl) {
        throw new Error("Backend se LiveKit credentials nahi mile.");
      }

      setMeeting({
        ...liveClass,
        liveKitToken: data.token,
        liveKitServerUrl: data.serverUrl,
      });
    } catch (err) {
      setError(err.message || "Live class join nahi ho paayi.");
    } finally {
      setJoining(false);
    }
  };

  /* =========================
     START / END CLASS
  ========================= */

  const updateStatus = async (liveClass, status) => {
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/live-classes/${liveClass._id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Class status update nahi hua.");
      }

      await loadClasses();

      if (status === "live") {
        const startedClass = data.liveClass || liveClass;

        // Class ko live mark karne ke baad LiveKit room join karo.
        await joinLiveClass(startedClass);
      } else {
        setMeeting(null);
        setNotice("Live class end ho gayi.");
      }
    } catch (err) {
      setError(err.message || "Class update nahi ho paayi.");
    }
  };

  /* =========================
     MAIN JSX
  ========================= */

  return (
    <div className="lc-page">
      <div className="lc-heading">
        <div>
          <h2>Live Classes</h2>
          <p>
            {role === "faculty"
              ? "Schedule and manage your online classes"
              : "Join your college's online classes"}
          </p>
        </div>

        <div className="lc-actions">
          <button
            type="button"
            className="lc-button lc-secondary"
            onClick={() => {
              loadClasses();
              loadSubjects();
            }}
            disabled={loading}
          >
            <RefreshCw size={16} /> Refresh
          </button>

          {role === "faculty" && (
            <button
              type="button"
              className="lc-button lc-primary"
              onClick={() => {
                setError("");
                setNotice("");
                setShowForm((value) => !value);
              }}
            >
              <Plus size={16} /> Schedule Live Class
            </button>
          )}
        </div>
      </div>

      {error && <div className="lc-error">{error}</div>}
      {notice && <div className="lc-notice">{notice}</div>}

      {joining && (
        <div className="lc-notice">LiveKit room connect ho raha hai...</div>
      )}

      {/* FACULTY SCHEDULE FORM */}

      {role === "faculty" && showForm && (
        <form className="lc-form" onSubmit={scheduleClass}>
          <h3>Schedule a New Class</h3>

          <label htmlFor="lc-subject">Subject</label>
          <select
            id="lc-subject"
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
            required
          >
            <option value="">Select your subject</option>

            {subjects.map((subject) => (
              <option key={subject._id} value={subject._id}>
                {subject.name} — {subject.course}, Semester {subject.semester}
              </option>
            ))}
          </select>

          {currentSubject && (
            <p className="lc-help">
              Course: {currentSubject.course} | Department:{" "}
              {currentSubject.department} | Semester: {currentSubject.semester}
            </p>
          )}

          <label htmlFor="lc-title">Class title</label>
          <input
            id="lc-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Introduction to DBMS"
            maxLength={150}
            required
          />

          <label htmlFor="lc-description">Description (optional)</label>
          <textarea
            id="lc-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Topics covered in this class..."
            maxLength={1000}
            rows={3}
          />

          <label htmlFor="lc-date">Date and time</label>
          <input
            id="lc-date"
            type="datetime-local"
            value={scheduledAt}
            min={getLocalDateTime()}
            onChange={(event) => setScheduledAt(event.target.value)}
            required
          />

          {subjects.length === 0 && (
            <p className="lc-help">
              No subjects found. Pehle apne faculty account mein subject add
              karo aur phir Refresh dabao.
            </p>
          )}

          <div className="lc-form-actions">
            <button
              type="button"
              className="lc-button lc-secondary"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="lc-button lc-primary"
              disabled={saving || subjects.length === 0}
            >
              {saving ? "Scheduling..." : "Schedule Class"}
            </button>
          </div>
        </form>
      )}
            {/* LIVEKIT MEETING */}

      {meeting && (
        <MeetingRoom
          key={meeting._id}
          liveClass={meeting}
          onClose={() => setMeeting(null)}
        />
      )}

      {/* CLASSES LIST */}

      {loading ? (
        <p>Loading classes...</p>
      ) : classes.length === 0 ? (
        <div className="lc-empty">
          <Video size={28} />
          <strong>No live classes found</strong>

          <p>
            {role === "faculty"
              ? "Schedule your first class using the button above."
              : "Classes for your course and semester will appear here."}
          </p>
        </div>
      ) : (
        <div className="lc-grid">
          {classes.map((item) => (
            <article className="lc-card" key={item._id}>
              <div className="lc-card-top">
                <Video size={22} />

                <span className={`lc-status lc-status-${item.status}`}>
                  {item.status}
                </span>
              </div>

              <h3>{item.title}</h3>

              <p>
                <strong>Subject:</strong> {item.subject?.name || "Subject"}
              </p>

              {item.description && <p>{item.description}</p>}

              <p>
                <CalendarDays size={15} />{" "}
                {item.scheduledAt
                  ? new Date(item.scheduledAt).toLocaleString()
                  : "Schedule not available"}
              </p>

              {item.faculty?.name && (
                <p>
                  <strong>Faculty:</strong> {item.faculty.name}
                </p>
              )}

              <div className="lc-card-actions">
                {/* FACULTY START */}

                {role === "faculty" && item.status === "scheduled" && (
                  <button
                    type="button"
                    className="lc-button lc-primary"
                    onClick={() => updateStatus(item, "live")}
                    disabled={joining}
                  >
                    <Video size={16} /> Start Class
                  </button>
                )}

                {/* FACULTY AND STUDENT JOIN */}

                {item.status === "live" && (
                  <button
                    type="button"
                    className="lc-button lc-primary"
                    onClick={() => joinLiveClass(item)}
                    disabled={joining}
                  >
                    <Video size={16} />
                    {joining ? "Joining..." : "Join Class"}
                  </button>
                )}

                {/* FACULTY END */}

                {role === "faculty" && item.status === "live" && (
                  <button
                    type="button"
                    className="lc-button lc-danger"
                    onClick={() => updateStatus(item, "ended")}
                    disabled={joining}
                  >
                    End Class
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}