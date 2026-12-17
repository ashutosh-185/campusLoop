import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ErrorMessage } from './ErrorMessage';
import { STUDY_YEARS } from '../utils/marketplaceLogic';

interface SignupFormProps {
  onRegisterWithGoogle: (payload: {
    full_name?: string;
    college_name: string;
    department: string;
    study_year: string;
  }) => Promise<void>;
}

export function SignupForm({ onRegisterWithGoogle }: SignupFormProps) {
  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('National Institute of Engineering');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [studyYear, setStudyYear] = useState<string>('1st Year');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (collegeName.trim().length < 2 || department.trim().length < 2) {
      setError('Please enter both your college name and department.');
      return;
    }

    setSubmitting(true);
    try {
      await onRegisterWithGoogle({
        full_name: fullName.trim() || undefined,
        college_name: collegeName.trim(),
        department: department.trim(),
        study_year: studyYear,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before finishing setup.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ErrorMessage message={error} />

      <div>
        <label htmlFor="signup-name" className="block text-sm font-bold text-[#202020] mb-1.5">
          Display Name (Optional — defaults to Google name)
        </label>
        <input
          id="signup-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="e.g., Ananya Verma"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="signup-college" className="block text-sm font-bold text-[#202020] mb-1.5">
          College Name
        </label>
        <input
          id="signup-college"
          type="text"
          required
          value={collegeName}
          onChange={(e) => setCollegeName(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="signup-department" className="block text-sm font-bold text-[#202020] mb-1.5">
            Department
          </label>
          <input
            id="signup-department"
            type="text"
            required
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="e.g., Computer Science"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="signup-year" className="block text-sm font-bold text-[#202020] mb-1.5">
            Year of Study
          </label>
          <select
            id="signup-year"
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

      <motion.button
        type="submit"
        disabled={submitting}
        whileTap={{ scale: 0.985 }}
        className="w-full h-12 px-4 rounded-xl glass-button-ink text-sm font-bold hover:bg-[#78DCA0] hover:text-[#202020] disabled:opacity-60 liquid-sheen inline-flex items-center justify-center gap-3"
      >
        <span className="w-6 h-6 rounded-full bg-[#F8F5ED] text-[#202020] border border-white/90 font-bold text-xs flex items-center justify-center shrink-0">
          G
        </span>
        <span>{submitting ? 'Setting up campus profile...' : 'Save Campus Details & Continue with Google'}</span>
      </motion.button>
    </form>
  );
}
