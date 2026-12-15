import { useEffect, useMemo, useState } from 'react';
import { getAllStudents, addStudent, bulkAddStudents, updateStudent, deleteStudent } from '../../services/api';
import { getApiErrorMessage } from '../../utils/apiError';
import { BLOCKS, HOSTEL_NAMES } from '../../utils/constants';
import Navbar from '../Shared/Navbar';

const EMPTY_FORM = { email: '', name: '', hostelName: '', block: '', roomNumber: '', branch: '', phoneNumber: '' };
const IMPORT_COLUMNS = ['email', 'name', 'hostelName', 'block', 'roomNumber', 'branch', 'phoneNumber'];
const inputClass = 'w-full px-3 py-2 rounded-md border border-gray-300 focus:ring-2 focus:ring-kle-red focus:border-kle-red text-sm';

const MAX_IMPORT_FILE_BYTES = 1024 * 1024;

// Split one CSV line into cells. Handles quoted cells ("Rao, Asha") and doubled
// quotes inside them, as written by Excel and Google Sheets.
const splitCsvLine = (line) => {
  const cells = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { cells.push(cell); cell = ''; }
    else cell += char;
  }
  cells.push(cell);
  return cells.map((value) => value.trim());
};

// Parse CSV lines: email, name, hostel, block, room[, branch, phone]. A header
// row starting with "email" is skipped.
const parseRoster = (text) => text
  .replace(/^\uFEFF/, '')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !/^"?email"?\s*,/i.test(line))
  .map((line) => {
    const cells = splitCsvLine(line);
    return Object.fromEntries(IMPORT_COLUMNS.map((column, index) => [column, cells[index] || '']));
  });

const ManageStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [hostelFilter, setHostelFilter] = useState('all');
  const [modal, setModal] = useState(null); // 'add' | 'edit' | 'import'
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [roster, setRoster] = useState('');
  const [importResults, setImportResults] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchStudents = async () => {
    try {
      const response = await getAllStudents();
      setStudents(response.data.students);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load students.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return students.filter((student) => (
      (hostelFilter === 'all' || student.hostelName === hostelFilter)
      && (!needle || [student.name, student.email, student.roomNumber].some((v) => String(v || '').toLowerCase().includes(needle)))
    ));
  }, [students, search, hostelFilter]);

  const registeredCount = students.filter((s) => s.isPasswordSet).length;

  const closeModal = () => {
    setModal(null);
    setEditing(null);
    setForm(EMPTY_FORM);
    setRoster('');
    setImportResults(null);
    setFormError('');
  };

  const openEdit = (student) => {
    setEditing(student);
    setForm({ ...EMPTY_FORM, ...Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, student[k] || ''])) });
    setModal('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      if (modal === 'edit') {
        const { email: _email, ...changes } = form;
        await updateStudent(editing._id, changes);
        setNotice(`Updated ${form.name}.`);
      } else {
        await addStudent(form);
        setNotice(`Added ${form.email}. They can now register with this email.`);
      }
      closeModal();
      await fetchStudents();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not save the student.'));
    } finally {
      setSaving(false);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    const rows = parseRoster(roster);
    if (rows.length === 0) {
      setFormError('Paste at least one line.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const response = await bulkAddStudents(rows);
      setImportResults(response.data);
      await fetchStudents();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Could not import the list.'));
    } finally {
      setSaving(false);
    }
  };

  // Load a .csv file into the import box so it can be checked before importing.
  const handleRosterFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      setFormError('The file is larger than 1 MB. Split it into smaller files.');
      return;
    }
    try {
      setRoster(await file.text());
      setImportResults(null);
      setFormError('');
    } catch {
      setFormError('Could not read that file.');
    }
  };

  const handleDelete = async (student) => {
    if (!window.confirm(`Remove ${student.name} (${student.email}) from the hostel list? They will no longer be able to log in. Their complaints are kept.`)) return;
    try {
      await deleteStudent(student._id);
      setNotice(`Removed ${student.email}.`);
      await fetchStudents();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not remove the student.'));
    }
  };

  const setField = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setFormError('');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Students</h1>
            <p className="text-gray-600 mt-2">
              Residents on the hostel list can register with their college email.
              {' '}{students.length} listed · {registeredCount} registered
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setModal('import')}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50"
            >
              Import list
            </button>
            <button
              onClick={() => setModal('add')}
              className="px-4 py-2 bg-kle-red text-white rounded-md text-sm font-medium hover:bg-red-700"
            >
              + Add student
            </button>
          </div>
        </div>

        {notice && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md text-sm text-green-700 flex justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} className="text-green-700 font-bold" aria-label="Dismiss">×</button>
          </div>
        )}
        {error && <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">{error}</div>}

        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-4 mb-6 flex flex-wrap gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or room…"
            className={`${inputClass} flex-1 min-w-[200px]`}
            aria-label="Search students"
          />
          <select value={hostelFilter} onChange={(e) => setHostelFilter(e.target.value)} className={`${inputClass} w-auto`} aria-label="Filter by hostel">
            <option value="all">All hostels</option>
            {HOSTEL_NAMES.map((hostel) => <option key={hostel} value={hostel}>{hostel}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-kle-red"></div>
          </div>
        ) : visible.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-12 text-center text-gray-500">
            {students.length === 0 ? 'No students yet. Add residents so they can register.' : 'No students match your filters.'}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-x-auto relative">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="hidden md:table-cell px-4 py-3">Hostel</th>
                  <th className="hidden md:table-cell px-4 py-3">Block / Room</th>
                  <th className="hidden md:table-cell px-4 py-3">Status</th>
                  <th className="hidden md:table-cell px-4 py-3 text-right">Open complaints</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visible.map((student) => (
                  <tr key={student._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{student.name}</div>
                      <div className="text-xs text-gray-500 break-all">{student.email}</div>
                      {/* On a phone the other columns are folded in here. */}
                      <div className="md:hidden mt-1 text-xs text-gray-600">
                        {student.hostelName || '—'}, {student.block || '—'} / {student.roomNumber || '—'}
                        {' · '}{student.isPasswordSet ? 'Registered' : 'Not registered yet'}
                        {' · '}{student.openComplaintCount || 0} open
                      </div>
                    </td>
                    <td className="hidden md:table-cell px-4 py-3 text-gray-700">{student.hostelName || '—'}</td>
                    <td className="hidden md:table-cell px-4 py-3 text-gray-700">{student.block || '—'} / {student.roomNumber || '—'}</td>
                    <td className="hidden md:table-cell px-4 py-3">
                      {student.isPasswordSet ? (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700 border border-green-200">Registered</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">Not registered yet</span>
                      )}
                    </td>
                    <td className="hidden md:table-cell px-4 py-3 text-right tabular-nums text-gray-700">{student.openComplaintCount || 0}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(student)} className="text-sm text-blue-600 hover:text-blue-800 font-medium mr-4">Edit</button>
                      <button onClick={() => handleDelete(student)} className="text-sm text-red-600 hover:text-red-800 font-medium">Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(modal === 'add' || modal === 'edit') && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="student-modal-title">
          <form onSubmit={handleSave} className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 id="student-modal-title" className="text-xl font-bold text-gray-900">{modal === 'edit' ? 'Edit student' : 'Add student'}</h2>
            {formError && <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">{formError}</div>}
            <div>
              <label htmlFor="s-email" className="block text-sm font-medium text-gray-700 mb-1">College email *</label>
              <input id="s-email" name="email" type="email" required disabled={modal === 'edit'} value={form.email} onChange={setField} pattern=".*@kletech\.ac\.in$" className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-500`} placeholder="01fe23bcs100@kletech.ac.in" />
            </div>
            <div>
              <label htmlFor="s-name" className="block text-sm font-medium text-gray-700 mb-1">Full name *</label>
              <input id="s-name" name="name" required minLength={2} value={form.name} onChange={setField} className={inputClass} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="s-hostel" className="block text-sm font-medium text-gray-700 mb-1">Hostel *</label>
                <select id="s-hostel" name="hostelName" required value={form.hostelName} onChange={setField} className={inputClass}>
                  <option value="">Select</option>
                  {HOSTEL_NAMES.map((hostel) => <option key={hostel} value={hostel}>{hostel}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="s-block" className="block text-sm font-medium text-gray-700 mb-1">Block *</label>
                <select id="s-block" name="block" required value={form.block} onChange={setField} className={inputClass}>
                  <option value="">Select</option>
                  {BLOCKS.map((block) => <option key={block} value={block}>{block}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="s-room" className="block text-sm font-medium text-gray-700 mb-1">Room *</label>
                <input id="s-room" name="roomNumber" required value={form.roomNumber} onChange={setField} className={inputClass} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="s-branch" className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
                <input id="s-branch" name="branch" value={form.branch} onChange={setField} className={inputClass} placeholder="CSE" />
              </div>
              <div>
                <label htmlFor="s-phone" className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input id="s-phone" name="phoneNumber" type="tel" value={form.phoneNumber} onChange={setField} className={inputClass} placeholder="9876543210" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-kle-red text-white rounded-md font-medium hover:bg-red-700 disabled:opacity-50">
                {saving ? 'Saving…' : modal === 'edit' ? 'Save changes' : 'Add student'}
              </button>
              <button type="button" onClick={closeModal} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {modal === 'import' && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
          <form onSubmit={handleImport} className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 id="import-modal-title" className="text-xl font-bold text-gray-900">Import student list</h2>
            <p className="text-sm text-gray-600">
              Upload a CSV file or paste one student per line, comma-separated, in this order:
              <code className="block mt-2 p-2 bg-gray-50 rounded text-xs text-gray-800">email, name, hostel, block, room, branch (optional), phone (optional)</code>
              <span className="block mt-1 text-xs text-gray-500">
                Example: 01fe23bcs100@kletech.ac.in, Asha Rao, Nrupatunga, A, 204, CSE, 9876543210 — Hostel: {HOSTEL_NAMES.join(', ')}.
              </span>
            </p>
            {formError && <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">{formError}</div>}
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                Choose CSV file…
                <input type="file" accept=".csv,text/csv" onChange={handleRosterFile} className="sr-only" />
              </label>
              <span className="text-xs text-gray-500">Save a spreadsheet as CSV (UTF-8). A header row starting with “email” is skipped.</span>
            </div>
            <label htmlFor="roster" className="sr-only">Student list</label>
            <textarea
              id="roster"
              rows={8}
              value={roster}
              onChange={(e) => { setRoster(e.target.value); setFormError(''); }}
              className={`${inputClass} font-mono`}
              placeholder="01fe23bcs100@kletech.ac.in, Asha Rao, Nrupatunga, A, 204"
            />
            {importResults && (
              <div className="rounded-md border border-gray-200 p-3 text-sm">
                <p className="font-medium text-gray-900">{importResults.message}</p>
                {importResults.results.filter((r) => !r.success).length > 0 && (
                  <ul className="mt-2 space-y-1 text-red-700 text-xs max-h-40 overflow-y-auto">
                    {importResults.results.filter((r) => !r.success).map((r) => (
                      <li key={r.row}>Line {r.row} ({r.email || 'no email'}): {r.message}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-kle-red text-white rounded-md font-medium hover:bg-red-700 disabled:opacity-50">
                {saving ? 'Importing…' : `Import ${parseRoster(roster).length || ''} students`}
              </button>
              <button type="button" onClick={closeModal} className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-md font-medium hover:bg-gray-200">
                {importResults ? 'Done' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ManageStudents;
