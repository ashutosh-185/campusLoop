import { useState, type FormEvent } from 'react';
import { api } from '../services/api';
import type { UserProfile as UserProfileType } from '../types/index';
import { STUDY_YEARS } from '../utils/marketplaceLogic';
import { SketchBorderBox } from './SketchPrimitives';
import { ErrorMessage } from './ErrorMessage';

interface UserProfileProps {
  user: UserProfileType;
  onUpdated: (user: UserProfileType) => void;
  onSuccessMessage: (msg: string) => void;
}

export function UserProfile({ user, onUpdated, onSuccessMessage }: UserProfileProps) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(user.full_name);
  const [collegeName, setCollegeName] = useState(user.college_name);
  const [department, setDepartment] = useState(user.department);
  const [studyYear, setStudyYear] = useState<string>(user.study_year);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await api.updateProfile({
        full_name: fullName.trim(),
        college_name: collegeName.trim(),
        department: department.trim(),
        study_year: studyYear,
      });
      onUpdated(res.user);
      setEditing(false);
      onSuccessMessage('Student profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl glass-input text-sm text-[#202020] focus:outline-none';

  return (
    <SketchBorderBox variant={0} className="rounded-2xl" hoverAccent={false}>
      <div className="glass-panel rounded-2xl p-6 space-y-6 liquid-iridescent-edge">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#202020]/10">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#202020]">{user.full_name}</h2>
            <p className="text-sm text-[#555555]">
              {user.department} · {user.study_year} · {user.college_name}
            </p>
          </div>
          {!editing && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="px-4 py-2 min-h-[40px] rounded-xl glass-button glass-tint-yellow text-sm font-bold text-[#202020] hover:bg-[#76BFFF]/55 self-start"
            >
              Edit Profile
            </button>
          )}
        </div>

        <ErrorMessage message={error} />

        {editing ? (
          <form onSubmit={handleSave} className="space-y-4 max-w-xl">
            <div>
              <label htmlFor="profile-name" className="block text-sm font-bold text-[#202020] mb-1.5">
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-college" className="block text-sm font-bold text-[#202020] mb-1.5">
                College Name
              </label>
              <input
                id="profile-college"
                type="text"
                required
                value={collegeName}
                onChange={(e) => setCollegeName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-dept" className="block text-sm font-bold text-[#202020] mb-1.5">
                  Department
                </label>
                <input
                  id="profile-dept"
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="profile-year" className="block text-sm font-bold text-[#202020] mb-1.5">
                  Year of Study
                </label>
                <select
                  id="profile-year"
                  value={studyYear}
                  onChange={(e) => setStudyYear(e.target.value)}
                  className={inputClass}
                >
                  {STUDY_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 min-h-[42px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#78DCA0] hover:text-[#202020] disabled:opacity-60 liquid-sheen"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setFullName(user.full_name);
                  setCollegeName(user.college_name);
                  setDepartment(user.department);
                  setStudyYear(user.study_year);
                }}
                className="px-4 py-2.5 min-h-[42px] rounded-xl glass-button text-sm font-bold text-[#202020]"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#555555]">Email Address</dt>
              <dd className="mt-1 font-bold text-[#202020]">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#555555]">Account Role</dt>
              <dd className="mt-1 font-bold text-[#202020] capitalize">{user.role}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#555555]">Department</dt>
              <dd className="mt-1 font-bold text-[#202020]">{user.department}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-[#555555]">Year of Study</dt>
              <dd className="mt-1 font-bold text-[#202020]">{user.study_year}</dd>
            </div>
          </dl>
        )}
      </div>
    </SketchBorderBox>
  );
}
