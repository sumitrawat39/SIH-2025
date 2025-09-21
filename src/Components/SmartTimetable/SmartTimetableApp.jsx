import React, { useState, useMemo, useEffect } from "react";
import {
  Plus,
  Trash2,
  Download,
  Check,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Bell,
  X,
  UserCheck,
  UserX,
  Star,
} from "lucide-react";

function downloadCSV(filename, rows) {
  const csv = rows
    .map((r) =>
      r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")
    )
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function timetableToRows(slots, timetable, batches) {
  const header = ["Slot", ...batches.map((b) => b.name)];
  const rows = [header];
  slots.forEach((slot, idx) => {
    const row = [`${slot.day} P${slot.period}`];
    batches.forEach((batch) => {
      const cell = timetable[batch.id]?.[idx];
      if (cell) {
        row.push(`${cell.subject} (${cell.faculty} / ${cell.room})`);
      } else {
        row.push("");
      }
    });
    rows.push(row);
  });
  return rows;
}

function generateTimetable(
  {
    rooms,
    batches,
    subjects,
    faculties,
    maxClassesPerDay,
    classesPerWeek,
    fixedSlots,
    days,
  },
  seed = 0
) {
  const periodsPerDay = Math.min(8, Math.max(3, Math.ceil(maxClassesPerDay)));
  const slots = [];
  days.forEach((day) => {
    for (let p = 1; p <= periodsPerDay; p++) {
      slots.push({ day, period: p, id: `${day}-${p}` });
    }
  });
  let s = seed || Date.now() % 100000;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const timetable = {};
  batches.forEach((b) => (timetable[b.id] = slots.map(() => null)));
  fixedSlots.forEach((fs) => {
    const b = timetable[fs.batchId];
    if (!b) return;
    const slotIndex = slots.findIndex(
      (s) => s.day === fs.day && s.period === fs.period
    );
    if (slotIndex >= 0) b[slotIndex] = { ...fs, fixed: true };
  });
  const needs = {};
  batches.forEach((batch) => {
    needs[batch.id] = {};
    subjects
      .filter((s) => s.batchIds.includes(batch.id))
      .forEach((sub) => {
        needs[batch.id][sub.code] =
          classesPerWeek[sub.code] || sub.perWeek || 3;
      });
  });
  const facultyLoad = {};
  faculties.forEach((f) => (facultyLoad[f.id] = 0));
  const findFacultyFor = (subjCode, slotIndex) => {
    const slot = slots[slotIndex];
    const qualified = faculties.filter(
      (f) =>
        f.subjectCodes.includes(subjCode) &&
        !(f.unavailable || []).includes(slot.id)
    );
    qualified.sort(
      (a, b) => facultyLoad[a.id] - facultyLoad[b.id] || rand() - 0.5
    );
    return qualified[0] || null;
  };

  const chooseRoom = (
    capacityNeeded,
    roomType = null,
    occupiedRoomIds = []
  ) => {
    let candidates = rooms.filter((r) => !occupiedRoomIds.includes(r.id));
    candidates = candidates.filter((r) => r.capacity >= capacityNeeded);
    if (roomType) {
      const typedCandidates = candidates.filter((r) => r.type === roomType);
      if (typedCandidates.length > 0) {
        candidates = typedCandidates;
      }
    }
    candidates.sort((a, b) => a.capacity - b.capacity);
    return candidates[0] || null;
  };

  if (rooms.length === 0) {
    return {
      slots,
      timetable: {},
      facultyLoad: {},
      error: "No rooms available",
    };
  }

  batches.forEach((batch) => {
    const bSlots = timetable[batch.id];
    for (let si = 0; si < slots.length; si++) {
      if (bSlots[si]) continue;
      const candidatesSub = Object.keys(needs[batch.id]).filter(
        (code) => needs[batch.id][code] > 0
      );
      if (!candidatesSub.length) continue;
      candidatesSub.sort(
        (a, b) => (needs[batch.id][b] || 0) - (needs[batch.id][a] || 0)
      );
      for (const scode of candidatesSub) {
        const fac = findFacultyFor(scode, si);
        if (!fac) continue;

        const facultyBusyInCurrentSlot = batches.some((otherB) => {
          if (otherB.id === batch.id) return false;
          const otherSlot = timetable[otherB.id]?.[si];
          return otherSlot && otherSlot.faculty === fac.id;
        });
        if (facultyBusyInCurrentSlot) continue;

        const currentDay = slots[si].day;

        let totalClassesToday = 0;
        for (let day_si = 0; day_si < slots.length; day_si++) {
          if (slots[day_si].day === currentDay) {
            const isAssignedInSlot = batches.some((b) => {
              const cell = timetable[b.id]?.[day_si];
              return cell && cell.faculty === fac.id;
            });
            if (isAssignedInSlot) totalClassesToday++;
          }
        }
        if (totalClassesToday >= maxClassesPerDay) continue;

        let classesForThisBatchToday = 0;
        for (let day_si = 0; day_si < slots.length; day_si++) {
          if (slots[day_si].day === currentDay) {
            const cell = timetable[batch.id]?.[day_si];
            if (cell && cell.faculty === fac.id) {
              classesForThisBatchToday++;
            }
          }
        }
        if (classesForThisBatchToday >= 2) continue;

        const subjectDetails = subjects.find((s) => s.code === scode);
        const requiredRoomType = subjectDetails?.roomType;

        const occupiedRoomIdsInSlot = batches
          .map((b) => timetable[b.id]?.[si]?.room)
          .filter(Boolean);

        const room = chooseRoom(
          batch.size || 30,
          requiredRoomType,
          occupiedRoomIdsInSlot
        );

        if (!room) continue;

        bSlots[si] = {
          subject: scode,
          faculty: fac.id,
          room: room.id,
          fixed: false,
        };
        facultyLoad[fac.id]++;
        needs[batch.id][scode]--;
        break;
      }
    }
  });
  return { slots, timetable, facultyLoad };
}
export default function SmartTimetableApp() {
  const [rooms, setRooms] = useState([
    { id: "R1", name: "B-101", capacity: 80, type: "Lecture" },
    { id: "R2", name: "B-201", capacity: 70, type: "Lecture" },
    { id: "R3", name: "B-301", capacity: 70, type: "Lecture" },
    { id: "Lab1", name: "Networks Lab", capacity: 40, type: "Lab" },
    { id: "Lab2", name: "Electronics Lab", capacity: 40, type: "Lab" },
  ]);
  const [batches, setBatches] = useState([
    { id: "B1", name: "CSE-A", size: 75 },
    { id: "B2", name: "IT-A", size: 65 },
    { id: "B3", name: "ETC-A", size: 68 },
  ]);
  const [subjects, setSubjects] = useState([
    {
      code: "CS101",
      name: "Intro to C++",
      batchIds: ["B1"],
      perWeek: 14,
      roomType: "Lecture",
    },
    {
      code: "MA101",
      name: "Calculus",
      batchIds: ["B1"],
      perWeek: 14,
      roomType: "Lecture",
    },
    {
      code: "PH101",
      name: "Physics",
      batchIds: ["B1", "B2"],
      perWeek: 11,
      roomType: "Lecture",
    },
    {
      code: "CS201",
      name: "Data Structures",
      batchIds: ["B2"],
      perWeek: 12,
      roomType: "Lecture",
    },
    {
      code: "EC201",
      name: "Circuit Theory",
      batchIds: ["B2"],
      perWeek: 10,
      roomType: "Lecture",
    },
    {
      code: "CS301",
      name: "Algorithms",
      batchIds: ["B3"],
      perWeek: 11,
      roomType: "Lecture",
    },
    {
      code: "CS302",
      name: "Operating Systems",
      batchIds: ["B3"],
      perWeek: 12,
      roomType: "Lecture",
    },
    {
      code: "CSL301",
      name: "OS Lab",
      batchIds: ["B3"],
      perWeek: 9,
      roomType: "Lab",
    },
    {
      code: "CSL201",
      name: "DS Lab",
      batchIds: ["B2"],
      perWeek: 8,
      roomType: "Lab",
    },
  ]);
  const [faculties, setFaculties] = useState([
    {
      id: "F1",
      name: "Dr. Singh",
      subjectCodes: ["CS101", "CS201", "CSL201"],
    },
    {
      id: "F2",
      name: "Dr. Jain",
      subjectCodes: ["MA101", "PH101"],
      unavailable: ["Mon-3"],
    },
    {
      id: "F3",
      name: "Dr. Karma",
      subjectCodes: ["EC201"],
      unavailable: ["Fri-2", "Fri-3"],
    },
    {
      id: "F4",
      name: "Dr. Patel",
      subjectCodes: ["CS301", "CS302"],
      unavailable: ["Mon-4"],
    },
    {
      id: "F5",
      name: "Dr. Lalit",
      subjectCodes: ["CS302", "CSL301"],
      unavailable: [],
    },
    {
      id: "F6",
      name: "Dr. Rai",
      subjectCodes: ["CS101", "CS301"],
      unavailable: ["Wed-1"],
    },
  ]);
  const [workingDays, setWorkingDays] = useState([
    "Mon",
    "Tue",
    "Wed",
    "Thu",
    "Fri",
  ]);
  const [maxClassesPerDay, setMaxClassesPerDay] = useState(6);
  const [classesPerWeek, setClassesPerWeek] = useState({});
  const [solutions, setSolutions] = useState([]);
  const [selectedSolution, setSelectedSolution] = useState(null);
  const [generationError, setGenerationError] = useState(null);
  const [viewMode, setViewMode] = useState("batch");
  const [selectedBatchId, setSelectedBatchId] = useState(batches[0]?.id || "");
  const [liveTimetable, setLiveTimetable] = useState(null);
  const [liveSlots, setLiveSlots] = useState([]);
  const [loggedInTeacherId, setLoggedInTeacherId] = useState(
    faculties[0]?.id || ""
  );
  const [substitutionRequests, setSubstitutionRequests] = useState([]);

  useEffect(() => {
    const i = {};
    subjects.forEach((s) => {
      i[s.code] = s.perWeek;
    });
    setClassesPerWeek(i);
  }, [subjects]);

  useEffect(() => {
    if (!selectedBatchId && batches.length > 0) {
      setSelectedBatchId(batches[0].id);
    }
  }, [batches, selectedBatchId]);

  const facultyMap = useMemo(
    () => new Map(faculties.map((f) => [f.id, f.name])),
    [faculties]
  );
  const roomMap = useMemo(
    () => new Map(rooms.map((r) => [r.id, r.name])),
    [rooms]
  );

  const createSolutions = (count = 3) => {
    setGenerationError(null);
    const sols = [];
    for (let i = 0; i < count; i++) {
      const result = generateTimetable(
        {
          rooms,
          batches,
          subjects,
          faculties,
          maxClassesPerDay,
          classesPerWeek,
          fixedSlots: [],
          days: workingDays,
        },
        Math.floor(Math.random() * 100000)
      );
      if (result.error) {
        setGenerationError(result.error);
        break;
      }
      sols.push({
        id: `${Date.now()}_${i}`,
        created: new Date().toISOString(),
        ...result,
      });
    }
    setSolutions(sols);
    setSelectedSolution(sols[0]?.id || null);
    setLiveTimetable(null);
  };

  const handleActivateTimetable = (solutionId) => {
    const solutionToActivate = solutions.find((s) => s.id === solutionId);
    if (solutionToActivate) {
      setLiveTimetable(
        JSON.parse(JSON.stringify(solutionToActivate.timetable))
      );
      setLiveSlots(solutionToActivate.slots);
      setSubstitutionRequests([]);
    }
  };

  const selected = useMemo(
    () => solutions.find((s) => s.id === selectedSolution),
    [solutions, selectedSolution]
  );
  const periods = useMemo(() => {
    if (!selected) return [];
    const pSet = new Set(selected.slots.map((s) => s.period));
    return Array.from(pSet).sort((a, b) => a - b);
  }, [selected]);

  const inputsPanel = (
    <div className="col-span-12 md:col-span-3 space-y-4">
      <DataManager
        title="Rooms"
        items={rooms}
        setItems={setRooms}
        fields={[
          { name: "name", placeholder: "Room Name" },
          { name: "capacity", placeholder: "Capacity", type: "number" },
          { name: "type", placeholder: "Type (e.g., Lecture, Lab)" },
        ]}
      />
      <DataManager
        title="Batches"
        items={batches}
        setItems={setBatches}
        fields={[
          { name: "name", placeholder: "Batch Name" },
          { name: "size", placeholder: "Size", type: "number" },
        ]}
      />
      <SubjectManager
        subjects={subjects}
        setSubjects={setSubjects}
        batches={batches}
        setClassesPerWeek={setClassesPerWeek}
        rooms={rooms}
      />
      <FacultyManager
        faculties={faculties}
        setFaculties={setFaculties}
        subjects={subjects}
      />
    </div>
  );
  const enginePanel = (
    <section className="col-span-12 md:col-span-6 bg-white rounded-lg p-4 shadow-lg">
      <h2 className="font-semibold text-lg mb-2 border-b pb-2">
        Scheduler Engine
      </h2>
      <div className="flex flex-wrap gap-2 mb-4">
        <button className="btn-primary" onClick={() => createSolutions(3)}>
          Generate 3 Options
        </button>
        <button className="btn" onClick={() => createSolutions(5)}>
          Generate 5 Options
        </button>
        <button
          className="btn-danger"
          onClick={() => {
            setSolutions([]);
            setSelectedSolution(null);
            setLiveTimetable(null);
          }}
        >
          Clear
        </button>
      </div>
      {generationError && (
        <div className="p-2 bg-red-100 text-red-700 text-sm rounded-md flex items-center gap-2">
          <AlertTriangle size={16} /> {generationError}
        </div>
      )}
      <div className="space-y-3 mt-4">
        <h3 className="font-semibold text-md mb-2">Global Settings</h3>
        <label className="block text-sm">
          Working Days (comma-separated)
          <input
            type="text"
            value={workingDays.join(",")}
            onChange={(e) =>
              setWorkingDays(e.target.value.split(",").map((s) => s.trim()))
            }
            className="w-full mt-1 input"
          />
        </label>
        <label className="block text-sm">
          Max classes per day
          <input
            type="number"
            value={maxClassesPerDay}
            onChange={(e) => setMaxClassesPerDay(Number(e.target.value))}
            className="w-full mt-1 input"
          />
        </label>
        <CollapsibleSection title="Classes per Week">
          <div className="space-y-2 p-2 bg-slate-50 rounded-md">
            {subjects.map((s) => (
              <div key={s.code} className="grid grid-cols-2 items-center">
                <label className="text-sm font-medium">
                  {s.name} ({s.code})
                </label>
                <input
                  type="number"
                  value={classesPerWeek[s.code] || ""}
                  onChange={(e) =>
                    setClassesPerWeek({
                      ...classesPerWeek,
                      [s.code]: Number(e.target.value),
                    })
                  }
                  className="input w-20 justify-self-end"
                />
              </div>
            ))}
          </div>
        </CollapsibleSection>
      </div>
    </section>
  );
  const solutionsPanel = (
    <aside className="col-span-12 md:col-span-3 bg-white rounded-lg p-4 shadow-lg">
      <h2 className="font-semibold text-lg mb-4 border-b pb-2">
        Solutions & Export
      </h2>
      <div className="space-y-2 max-h-60 overflow-y-auto pr-2 mb-4">
        {solutions.length === 0 ? (
          <div className="text-sm text-slate-500 text-center py-4">
            No solutions generated.
          </div>
        ) : (
          solutions.map((s, index) => (
            <li
              key={s.id}
              className={`p-2 border rounded-md flex justify-between items-center transition-colors ${
                selectedSolution === s.id
                  ? "bg-indigo-50 border-indigo-300"
                  : "hover:bg-slate-50"
              }`}
            >
              <span
                className="text-sm font-medium cursor-pointer flex-grow"
                onClick={() => setSelectedSolution(s.id)}
              >
                Option #{index + 1}
              </span>
              <button
                onClick={() => handleActivateTimetable(s.id)}
                className="btn-activate text-xs flex items-center gap-1"
              >
                <Star size={12} /> Activate
              </button>
            </li>
          ))
        )}
      </div>
      <div className="mt-4 flex flex-col gap-2 border-t pt-4">
        <button
          disabled={!selected}
          className="btn"
          onClick={() => {
            if (selected)
              downloadCSV(
                "timetable.csv",
                timetableToRows(selected.slots, selected.timetable, batches)
              );
          }}
        >
          <Download size={16} /> Export to CSV
        </button>
        <button disabled={!selected} className="btn btn-primary">
          <Download size={16} /> Export to Excel
        </button>
      </div>
    </aside>
  );
  const previewPanel = (
    <section className="col-span-12 bg-white rounded-lg p-4 shadow-lg">
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold text-lg">Timetable Preview</h2>
        <div className="flex items-center gap-4">
          <div className="flex rounded-md bg-slate-200 p-1 text-sm">
            <button
              onClick={() => setViewMode("batch")}
              className={`px-3 py-1 rounded ${
                viewMode === "batch" ? "bg-white shadow" : ""
              }`}
            >
              Batch
            </button>
            <button
              onClick={() => setViewMode("comparison")}
              className={`px-3 py-1 rounded ${
                viewMode === "comparison" ? "bg-white shadow" : ""
              }`}
            >
              Compare
            </button>
          </div>
          {viewMode === "batch" && (
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="input"
            >
              <option value="">Select a Batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {!selected ? (
        <div className="text-sm text-slate-500 text-center py-10">
          Generate a solution to see a preview.
        </div>
      ) : viewMode === "batch" ? (
        <BatchView
          workingDays={workingDays}
          periods={periods}
          slots={selected.slots}
          timetable={selected.timetable}
          batchId={selectedBatchId}
          facultyMap={facultyMap}
          roomMap={roomMap}
        />
      ) : (
        <ComparisonView
          batches={batches}
          slots={selected.slots}
          timetable={selected.timetable}
          facultyMap={facultyMap}
          roomMap={roomMap}
        />
      )}
    </section>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans">
      <main className="p-4 md:p-6 grid grid-cols-12 gap-6">
        {liveTimetable ? (
          <LiveDashboard
            liveTimetable={liveTimetable}
            setLiveTimetable={setLiveTimetable}
            slots={liveSlots}
            faculties={faculties}
            batches={batches}
            loggedInTeacherId={loggedInTeacherId}
            setLoggedInTeacherId={setLoggedInTeacherId}
            substitutionRequests={substitutionRequests}
            setSubstitutionRequests={setSubstitutionRequests}
            facultyMap={facultyMap}
            roomMap={roomMap}
          />
        ) : (
          <>
            {solutions.length > 0 && previewPanel}
            {inputsPanel}
            {enginePanel}
            {solutionsPanel}
            {solutions.length === 0 && previewPanel}
          </>
        )}
      </main>

      <style>{`
        .btn { display: inline-flex; align-items: center; justify-content:center; gap: 8px; padding: 8px 16px; border-radius: 8px; background: #eef2ff; border: 1px solid #c7d2fe; font-size: 0.875rem; font-weight: 500; transition: all 0.2s; }
        .btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn:hover:not(:disabled) { background-color: #e0e7ff; border-color: #a5b4fc; }
        .btn-primary { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 8px; background: #4f46e5; color: white; font-weight: 500; transition: background-color 0.2s; }
        .btn-primary:hover:not(:disabled) { background-color: #4338ca; }
       .btn-danger { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 8px; background: #dc2626; color: white; font-weight: 500; transition: background-color 0.2s; }
        .btn-danger:hover:not(:disabled) { background-color: #fecaca; }
        .btn-activate { padding: 4px 8px; background-color: #fffbeb; color: #b45309; border: 1px solid #fcd34d; border-radius: 6px; font-weight: 500; }
        .btn-activate:hover { background-color: #fef3c7; }
        .input { border: 1px solid #e2e8f0; padding: 6px 10px; border-radius: 6px; width: 100%; }
        .input:focus { border-color: #4f46e5; box-shadow: 0 0 0 2px #c7d2fe; outline: none; }
        .btn-accept { display:inline-flex; align-items:center; justify-content:center; gap:4px; padding: 4px 8px; background-color: #dcfce7; color: #166534; border: 1px solid #86efac; border-radius: 6px; font-weight: 500; }
        .btn-accept:hover { background-color: #bbf7d0; }
        .btn-reject { display:inline-flex; align-items:center; justify-content:center; gap:4px; padding: 4px 8px; background-color: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; border-radius: 6px; font-weight: 500; }
        .btn-reject:hover { background-color: #fecaca; }
      `}</style>
    </div>
  );
}

function LiveDashboard({
  liveTimetable,
  setLiveTimetable,
  slots,
  faculties,
  batches,
  loggedInTeacherId,
  setLoggedInTeacherId,
  substitutionRequests,
  setSubstitutionRequests,
  facultyMap,
  roomMap,
}) {
  const loggedInTeacherName = facultyMap.get(loggedInTeacherId);

  const handleCancelClass = (batchId, slotIndex) => {
    const originalCell = liveTimetable[batchId][slotIndex];
    const availableTeachers = faculties.filter((f) => {
      if (f.id === originalCell.faculty) return false;
      const isBusy = batches.some(
        (b) => liveTimetable[b.id][slotIndex]?.faculty === f.id
      );
      return !isBusy;
    });

    const newRequest = {
      id: Date.now(),
      cancelledBy: originalCell.faculty,
      originalCell,
      slot: slots[slotIndex],
      slotIndex,
      batchId,
      status: "pending",
      notifiedTeachers: availableTeachers.map((f) => ({
        id: f.id,
        response: "pending",
      })),
    };
    setSubstitutionRequests((prev) => [...prev, newRequest]);
  };

  const handleRespondToRequest = (requestId, acceptingTeacherId, response) => {
    setSubstitutionRequests((prev) =>
      prev.map((req) => {
        if (req.id === requestId) {
          if (response === "accepted") {
            setLiveTimetable((currentTimetable) => {
              const newTimetable = JSON.parse(JSON.stringify(currentTimetable));
              newTimetable[req.batchId][req.slotIndex] = {
                ...req.originalCell,
                faculty: acceptingTeacherId,
                originalFaculty: req.originalCell.faculty,
              };
              return newTimetable;
            });
            return {
              ...req,
              status: "accepted",
              acceptedBy: acceptingTeacherId,
            };
          }
          const updatedNotified = req.notifiedTeachers.map((t) =>
            t.id === acceptingTeacherId ? { ...t, response: "rejected" } : t
          );
          const allRejected = updatedNotified.every(
            (t) => t.response === "rejected"
          );
          return {
            ...req,
            notifiedTeachers: updatedNotified,
            status: allRejected ? "rejected" : "pending",
          };
        }
        return req;
      })
    );
  };

  const teacherSchedule = useMemo(() => {
    const schedule = slots.map((slot, slotIndex) => ({
      slot,
      class: null,
      slotIndex,
    }));
    batches.forEach((batch) => {
      liveTimetable[batch.id].forEach((cell, slotIndex) => {
        if (cell?.faculty === loggedInTeacherId) {
          schedule[slotIndex].class = {
            ...cell,
            batchName: batch.name,
            batchId: batch.id,
          };
        }
      });
    });
    return schedule.filter((item) => item.class);
  }, [loggedInTeacherId, liveTimetable, slots, batches]);

  const myRequests = substitutionRequests.filter(
    (req) => req.cancelledBy === loggedInTeacherId && req.status === "pending"
  );

  const subOpportunities = substitutionRequests.filter(
    (req) =>
      req.status === "pending" &&
      req.notifiedTeachers.some(
        (t) => t.id === loggedInTeacherId && t.response === "pending"
      )
  );

  return (
    <div className="col-span-12 grid grid-cols-12 gap-6">
      <div className="col-span-12 md:col-span-8">
        <div className="bg-white rounded-lg p-4 shadow-lg">
          <div className="flex justify-between items-center mb-4 border-b pb-2">
            <div>
              <h2 className="font-semibold text-lg">Live Teacher Dashboard</h2>
              <p className="text-sm text-slate-500">
                Viewing schedule for: <strong>{loggedInTeacherName}</strong>
              </p>
            </div>
            <select
              value={loggedInTeacherId}
              onChange={(e) => setLoggedInTeacherId(e.target.value)}
              className="input w-48"
            >
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  {["Slot", "Class", "Batch", "Room", "Action"].map((h) => (
                    <th key={h} className="p-2 border font-semibold text-sm">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {teacherSchedule.map(
                  ({ slot, class: classInfo, slotIndex }) => (
                    <tr key={slot.id} className="odd:bg-white even:bg-slate-50">
                      <td className="p-2 border text-sm font-medium">
                        {slot.day} - P{slot.period}
                      </td>
                      <td className="p-2 border text-sm">
                        {classInfo.subject}
                      </td>
                      <td className="p-2 border text-sm">
                        {classInfo.batchName}
                      </td>
                      <td className="p-2 border text-sm">
                        {roomMap.get(classInfo.room) || classInfo.room}
                      </td>
                      <td className="p-2 border text-sm text-center">
                        <button
                          onClick={() =>
                            handleCancelClass(classInfo.batchId, slotIndex)
                          }
                          className="bg-red-100 text-red-700 text-xs font-bold py-1 px-2 rounded-md hover:bg-red-200"
                          disabled={substitutionRequests.some(
                            (r) =>
                              r.slot.id === slot.id &&
                              r.batchId === classInfo.batchId &&
                              r.status === "pending"
                          )}
                        >
                          Cancel
                        </button>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="col-span-12 md:col-span-4 space-y-4">
        <div className="bg-white rounded-lg p-4 shadow-lg">
          <h3 className="font-semibold text-lg mb-2 flex items-center gap-2">
            <Bell size={18} /> Notifications
          </h3>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {subOpportunities.length === 0 && myRequests.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">
                No pending notifications.
              </p>
            )}
            {subOpportunities.map((req) => (
              <div
                key={req.id}
                className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm"
              >
                <p className="font-bold mb-1">Substitution Request</p>
                <p>
                  Cover <strong>{req.originalCell.subject}</strong> for{" "}
                  {facultyMap.get(req.cancelledBy) || "..."} in slot{" "}
                  <strong>
                    {req.slot.day}-P{req.slot.period}
                  </strong>
                  ?
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() =>
                      handleRespondToRequest(
                        req.id,
                        loggedInTeacherId,
                        "accepted"
                      )
                    }
                    className="btn-accept flex-1"
                  >
                    <UserCheck size={14} /> Accept
                  </button>
                  <button
                    onClick={() =>
                      handleRespondToRequest(
                        req.id,
                        loggedInTeacherId,
                        "rejected"
                      )
                    }
                    className="btn-reject flex-1"
                  >
                    <UserX size={14} /> Decline
                  </button>
                </div>
              </div>
            ))}
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm"
              >
                <p className="font-bold mb-1">Your Cancellation is Pending</p>
                <p>
                  Seeking substitute for{" "}
                  <strong>{req.originalCell.subject}</strong> in slot{" "}
                  <strong>
                    {req.slot.day}-P{req.slot.period}
                  </strong>
                  .
                </p>
                <p className="text-xs mt-1">
                  Notified {req.notifiedTeachers.length} available teachers.
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CollapsibleSection({ title, children }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center text-left text-sm font-medium py-2"
      >
        <span>{title}</span>
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {isOpen && <div className="mt-1">{children}</div>}
    </div>
  );
}

function DataManager({ title, items, setItems, fields }) {
  const [newItem, setNewItem] = useState({});
  const handleAdd = (e) => {
    e.preventDefault();
    if (!newItem[fields[0].name]) return;
    const nextId =
      (items.length > 0
        ? Math.max(...items.map((i) => parseInt(i.id.slice(1)) || 0))
        : 0) + 1;
    const idPrefix = title.charAt(0).toUpperCase();
    setItems((prev) => [...prev, { id: `${idPrefix}${nextId}`, ...newItem }]);
    setNewItem(
      fields.reduce((acc, field) => ({ ...acc, [field.name]: "" }), {})
    );
  };
  const handleItemDelete = (id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };
  return (
    <div className="bg-white rounded-lg p-4 shadow-lg">
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <div className="max-h-40 overflow-y-auto pr-2 space-y-2 mb-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex justify-between items-center bg-slate-50 p-2 rounded-md text-sm"
          >
            <div>
              <span className="font-medium">{item.name}</span>
              <span className="text-slate-500 ml-2">
                (
                {fields
                  .filter((f) => f.name !== "name")
                  .map((f) => `${f.name}: ${item[f.name] || "N/A"}`)
                  .join(", ")}
                )
              </span>
            </div>
            <button
              onClick={() => handleItemDelete(item.id)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={handleAdd} className="space-y-2">
        {fields.map((field) => (
          <input
            key={field.name}
            type={field.type || "text"}
            placeholder={field.placeholder}
            value={newItem[field.name] || ""}
            onChange={(e) =>
              setNewItem({
                ...newItem,
                [field.name]:
                  field.type === "number"
                    ? Number(e.target.value)
                    : e.target.value,
              })
            }
            className="input text-sm"
          />
        ))}
        <button type="submit" className="btn w-full justify-center">
          <Plus size={16} /> Add {title.slice(0, -1)}
        </button>
      </form>
    </div>
  );
}

function SubjectManager({
  subjects,
  setSubjects,
  batches,
  setClassesPerWeek,
  rooms,
}) {
  const [newSubject, setNewSubject] = useState({
    name: "",
    code: "",
    batchIds: [],
    perWeek: 3,
    roomType: "",
  });

  const roomTypes = useMemo(() => {
    const types = new Set(rooms.map((r) => r.type).filter(Boolean));
    return ["Any", ...Array.from(types)];
  }, [rooms]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newSubject.name || !newSubject.code) return;
    const subjectToAdd = {
      ...newSubject,
      id: newSubject.code,
      roomType: newSubject.roomType === "Any" ? "" : newSubject.roomType,
    };
    setSubjects((prev) => [...prev, subjectToAdd]);
    setClassesPerWeek((prev) => ({
      ...prev,
      [newSubject.code]: newSubject.perWeek,
    }));
    setNewSubject({
      name: "",
      code: "",
      batchIds: [],
      perWeek: 3,
      roomType: "",
    });
  };

  const handleBatchSelection = (batchId) => {
    setNewSubject((prev) => ({
      ...prev,
      batchIds: prev.batchIds.includes(batchId)
        ? prev.batchIds.filter((id) => id !== batchId)
        : [...prev.batchIds, batchId],
    }));
  };

  const handleItemDelete = (code) => {
    setSubjects((prev) => prev.filter((item) => item.code !== code));
    setClassesPerWeek((prev) => {
      const newState = { ...prev };
      delete newState[code];
      return newState;
    });
  };

  return (
    <div className="bg-white rounded-lg p-4 shadow-lg">
      <h3 className="font-semibold text-lg mb-2">Subjects</h3>
      <div className="max-h-40 overflow-y-auto pr-2 space-y-2 mb-4">
        {subjects.map((item) => (
          <div
            key={item.code}
            className="flex justify-between items-center bg-slate-50 p-2 rounded-md text-sm"
          >
            <div>
              <span className="font-medium">
                {item.name} ({item.code})
              </span>
              <span className="text-slate-500 ml-2">
                ({item.roomType || "Any Room"})
              </span>
            </div>
            <button
              onClick={() => handleItemDelete(item.code)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={handleAdd} className="space-y-2">
        <input
          value={newSubject.name}
          onChange={(e) =>
            setNewSubject({ ...newSubject, name: e.target.value })
          }
          placeholder="Subject Name"
          className="input text-sm"
          required
        />
        <input
          value={newSubject.code}
          onChange={(e) =>
            setNewSubject({ ...newSubject, code: e.target.value.toUpperCase() })
          }
          placeholder="Subject Code (e.g., CS101)"
          className="input text-sm"
          required
        />
        <input
          type="number"
          value={newSubject.perWeek}
          onChange={(e) =>
            setNewSubject({ ...newSubject, perWeek: Number(e.target.value) })
          }
          placeholder="Classes per week"
          className="input text-sm"
          required
        />
        <select
          value={newSubject.roomType || "Any"}
          onChange={(e) =>
            setNewSubject({ ...newSubject, roomType: e.target.value })
          }
          className="input text-sm"
        >
          {roomTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <div className="text-sm">Assign to Batches:</div>
        <div className="flex flex-wrap gap-2">
          {batches.map((b) => (
            <button
              type="button"
              key={b.id}
              onClick={() => handleBatchSelection(b.id)}
              className={`text-xs px-2 py-1 rounded-full border ${
                newSubject.batchIds.includes(b.id)
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white"
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
        <button type="submit" className="btn w-full justify-center">
          <Plus size={16} /> Add Subject
        </button>
      </form>
    </div>
  );
}

function FacultyManager({ faculties, setFaculties, subjects }) {
  const [newFaculty, setNewFaculty] = useState({
    name: "",
    subjectCodes: [],
    unavailable: "",
  });
  const handleAdd = (e) => {
    e.preventDefault();
    if (!newFaculty.name) return;
    const nextId =
      (faculties.length > 0
        ? Math.max(...faculties.map((i) => parseInt(i.id.slice(1)) || 0))
        : 0) + 1;
    setFaculties((prev) => [
      ...prev,
      {
        id: `F${nextId}`,
        name: newFaculty.name,
        subjectCodes: newFaculty.subjectCodes,
        unavailable: newFaculty.unavailable
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      },
    ]);
    setNewFaculty({ name: "", subjectCodes: [], unavailable: "" });
  };
  const handleSubjectSelection = (code) => {
    setNewFaculty((prev) => ({
      ...prev,
      subjectCodes: prev.subjectCodes.includes(code)
        ? prev.subjectCodes.filter((c) => c !== code)
        : [...prev.subjectCodes, code],
    }));
  };
  const handleItemDelete = (id) => {
    setFaculties((prev) => prev.filter((item) => item.id !== id));
  };
  return (
    <div className="bg-white rounded-lg p-4 shadow-lg">
      <h3 className="font-semibold text-lg mb-2">Faculties</h3>
      <div className="max-h-40 overflow-y-auto pr-2 space-y-2 mb-4">
        {faculties.map((item) => (
          <div
            key={item.id}
            className="flex justify-between items-center bg-slate-50 p-2 rounded-md text-sm"
          >
            <div>
              <span className="font-medium">{item.name}</span>
            </div>
            <button
              onClick={() => handleItemDelete(item.id)}
              className="text-red-500 hover:text-red-700"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={handleAdd} className="space-y-2">
        <input
          value={newFaculty.name}
          onChange={(e) =>
            setNewFaculty({ ...newFaculty, name: e.target.value })
          }
          placeholder="Faculty Name"
          className="input text-sm"
          required
        />
        <input
          value={newFaculty.unavailable}
          onChange={(e) =>
            setNewFaculty({ ...newFaculty, unavailable: e.target.value })
          }
          placeholder="Unavailable (e.g., Mon-3,Wed-5)"
          className="input text-sm"
        />
        <div className="text-sm">Assign Subjects:</div>
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <button
              type="button"
              key={s.code}
              onClick={() => handleSubjectSelection(s.code)}
              className={`text-xs px-2 py-1 rounded-full border ${
                newFaculty.subjectCodes.includes(s.code)
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white"
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <button type="submit" className="btn w-full justify-center">
          <Plus size={16} /> Add Faculty
        </button>
      </form>
    </div>
  );
}

function ClassCell({ cellData, facultyMap, roomMap }) {
  if (!cellData)
    return <div className="text-xs text-slate-400 h-full w-full">—</div>;
  const { subject, faculty, room, fixed } = cellData;
  const facultyName = facultyMap.get(faculty) || faculty;
  const roomName = roomMap.get(room) || room;
  return (
    <div
      className={`p-1.5 rounded-md h-full w-full text-left text-xs ${
        fixed
          ? "bg-amber-100 border-amber-300"
          : "bg-indigo-100 border-indigo-200"
      } border`}
    >
      <div className="font-bold text-indigo-900">{subject}</div>
      <div className="text-slate-700">{facultyName}</div>
      <div className="text-slate-500 italic">{roomName}</div>
      {fixed && (
        <div className="text-xxs text-amber-600 font-semibold">FIXED</div>
      )}
    </div>
  );
}

function BatchView({
  workingDays,
  periods,
  slots,
  timetable,
  batchId,
  facultyMap,
  roomMap,
}) {
  if (!batchId)
    return (
      <div className="text-center text-slate-500 py-10">
        Please select a batch to view its schedule.
      </div>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse border">
        <thead>
          <tr className="bg-slate-100">
            <th className="p-2 border font-semibold w-24">Period</th>
            {workingDays.map((day) => (
              <th key={day} className="p-2 border font-semibold">
                {day}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => (
            <tr key={p} className="odd:bg-white even:bg-slate-50 h-20">
              <td className="p-2 border text-center font-medium">{p}</td>
              {workingDays.map((day) => {
                const slot = slots.find((s) => s.day === day && s.period === p);
                const slotIndex = slot ? slots.indexOf(slot) : -1;
                const cellData =
                  slotIndex !== -1 ? timetable[batchId]?.[slotIndex] : null;
                return (
                  <td key={day} className="p-1 border align-top text-sm">
                    <ClassCell
                      cellData={cellData}
                      facultyMap={facultyMap}
                      roomMap={roomMap}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ComparisonView({ batches, slots, timetable, facultyMap, roomMap }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto border-collapse border">
        <thead>
          <tr className="bg-slate-100">
            <th className="p-2 border font-semibold">Slot</th>
            {batches.map((b) => (
              <th key={b.id} className="p-2 border font-semibold">
                {b.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {slots.map((s, idx) => (
            <tr key={s.id} className="odd:bg-white even:bg-slate-50 h-20">
              <td className="p-2 border text-sm whitespace-nowrap font-medium">
                {s.day} — P{s.period}
              </td>
              {batches.map((b) => {
                const cellData = timetable[b.id]?.[idx];
                return (
                  <td key={b.id} className="p-1 border align-top text-sm">
                    <ClassCell
                      cellData={cellData}
                      facultyMap={facultyMap}
                      roomMap={roomMap}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
