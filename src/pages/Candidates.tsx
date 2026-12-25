import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Edit3,
  Eye,
  FilePlus2,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { Candidate, EmploymentType } from '@/src/types';
import { formatCurrency, formatDisplayDate, formatFullAddress } from '@/src/utils/formatters';
import { Button } from '@/src/components/ui/Button';
import {
  FieldError,
  Input,
  Label,
  Select,
} from '@/src/components/ui/FormControls';
import { ConfirmDialog, Dialog } from '@/src/components/ui/Dialog';

type CandidateFormValues = Omit<Candidate, 'id' | 'createdAt' | 'updatedAt'>;

const EMPTY_CANDIDATE: CandidateFormValues = {
  firstName: '',
  lastName: '',
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  designation: '',
  department: '',
  employmentType: 'Full-Time',
  joiningDate: '',
  annualCTC: 1200000,
};

export default function Candidates() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    candidates,
    companySettings,
    addCandidate,
    updateCandidate,
    deleteCandidate,
  } = useWorkspace();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCandidate, setEditingCandidate] = useState<Candidate | null>(null);
  const [viewingCandidate, setViewingCandidate] = useState<Candidate | null>(null);
  const [deletingCandidate, setDeletingCandidate] = useState<Candidate | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CandidateFormValues>({
    defaultValues: EMPTY_CANDIDATE,
  });

  const firstNameWatch = watch('firstName');
  const lastNameWatch = watch('lastName');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setEditingCandidate(null);
    reset({
      ...EMPTY_CANDIDATE,
      joiningDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEditModal = (candidate: Candidate) => {
    setEditingCandidate(candidate);
    reset({
      firstName: candidate.firstName,
      lastName: candidate.lastName,
      fullName: candidate.fullName,
      email: candidate.email,
      phone: candidate.phone,
      address: candidate.address,
      city: candidate.city,
      state: candidate.state,
      postalCode: candidate.postalCode,
      country: candidate.country,
      designation: candidate.designation,
      department: candidate.department,
      employmentType: candidate.employmentType,
      joiningDate: candidate.joiningDate,
      annualCTC: candidate.annualCTC,
    });
    setFormOpen(true);
  };

  const syncFullName = (first: string, last: string) => {
    const combined = `${first} ${last}`.trim();
    setValue('fullName', combined);
  };

  const onSubmit = (values: CandidateFormValues) => {
    const cleanValues: CandidateFormValues = {
      ...values,
      fullName:
        values.fullName.trim() || `${values.firstName} ${values.lastName}`.trim(),
      annualCTC: Math.max(0, Number(values.annualCTC) || 0),
    };

    if (editingCandidate) {
      updateCandidate(editingCandidate.id, cleanValues);
      toast.success(`Updated candidate ${cleanValues.fullName}.`);
    } else {
      addCandidate(cleanValues);
      toast.success(`Added candidate ${cleanValues.fullName}.`);
    }
    setFormOpen(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((c) => {
      const matchesType = typeFilter === 'All' || c.employmentType === typeFilter;
      if (!matchesType) return false;
      if (!q) return true;
      return (
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.designation.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    });
  }, [candidates, search, typeFilter]);

  return (
    <div className="space-y-5">
      {/* Filter & Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, role, or department..."
              className="pl-9"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            {(['All', 'Full-Time', 'Internship', 'Contract'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={openCreateModal}>
          <UserPlus className="h-4 w-4" />
          Add Candidate
        </Button>
      </div>

      {/* Candidates Data Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-9 w-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {candidates.length === 0 ? 'No candidates added yet' : 'No matching candidates'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {candidates.length === 0
                ? 'Add a candidate profile to generate personalized offer letters quickly.'
                : 'Try adjusting your search query or employment type filter.'}
            </p>
            {candidates.length === 0 && (
              <Button size="sm" className="mt-4" onClick={openCreateModal}>
                <UserPlus className="h-4 w-4" />
                Add First Candidate
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="text-left font-medium px-5 py-3">Candidate</th>
                  <th className="text-left font-medium px-4 py-3">Role &amp; Department</th>
                  <th className="text-left font-medium px-4 py-3">Type</th>
                  <th className="text-left font-medium px-4 py-3">Joining Date</th>
                  <th className="text-right font-medium px-4 py-3">Annual CTC</th>
                  <th className="text-right font-medium px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((cand) => (
                  <tr key={cand.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{cand.fullName}</div>
                      <div className="text-xs text-slate-500">
                        {cand.email} · {cand.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-900">{cand.designation}</div>
                      <div className="text-xs text-slate-500">{cand.department}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {cand.employmentType}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {formatDisplayDate(cand.joiningDate) || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-medium text-slate-900 whitespace-nowrap">
                      {formatCurrency(cand.annualCTC, companySettings.defaultCurrency)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="View Details"
                          onClick={() => setViewingCandidate(cand)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Edit Candidate"
                          onClick={() => openEditModal(cand)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/generate-offer?candidateId=${cand.id}`)}
                        >
                          <FilePlus2 className="h-3.5 w-3.5" />
                          Generate Offer
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Delete Candidate"
                          className="text-slate-400 hover:text-red-600 hover:bg-red-50"
                          onClick={() => setDeletingCandidate(cand)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Candidate Modal */}
      <Dialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingCandidate ? 'Edit Candidate' : 'Add New Candidate'}
        description="Enter basic candidate contact, address, and proposed role details."
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="cand-first" required>
                First Name
              </Label>
              <Input
                id="cand-first"
                {...register('firstName', {
                  required: 'First name is required',
                  onChange: (e) => syncFullName(e.target.value, lastNameWatch),
                })}
              />
              <FieldError message={errors.firstName?.message} />
            </div>

            <div>
              <Label htmlFor="cand-last" required>
                Last Name
              </Label>
              <Input
                id="cand-last"
                {...register('lastName', {
                  required: 'Last name is required',
                  onChange: (e) => syncFullName(firstNameWatch, e.target.value),
                })}
              />
              <FieldError message={errors.lastName?.message} />
            </div>

            <div>
              <Label htmlFor="cand-full" required>
                Full Name
              </Label>
              <Input
                id="cand-full"
                {...register('fullName', { required: 'Full name is required' })}
              />
              <FieldError message={errors.fullName?.message} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cand-email" required>
                Email Address
              </Label>
              <Input
                id="cand-email"
                type="email"
                {...register('email', {
                  required: 'Email address is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Enter a valid email address',
                  },
                })}
              />
              <FieldError message={errors.email?.message} />
            </div>

            <div>
              <Label htmlFor="cand-phone" required>
                Phone Number
              </Label>
              <Input
                id="cand-phone"
                {...register('phone', { required: 'Phone number is required' })}
              />
              <FieldError message={errors.phone?.message} />
            </div>
          </div>

          <div>
            <Label htmlFor="cand-address" required>
              Residential Address
            </Label>
            <Input
              id="cand-address"
              {...register('address', { required: 'Residential address is required' })}
            />
            <FieldError message={errors.address?.message} />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="cand-city" required>
                City
              </Label>
              <Input id="cand-city" {...register('city', { required: 'Required' })} />
              <FieldError message={errors.city?.message} />
            </div>
            <div>
              <Label htmlFor="cand-state" required>
                State
              </Label>
              <Input id="cand-state" {...register('state', { required: 'Required' })} />
              <FieldError message={errors.state?.message} />
            </div>
            <div>
              <Label htmlFor="cand-postal" required>
                Postal Code
              </Label>
              <Input
                id="cand-postal"
                {...register('postalCode', { required: 'Required' })}
              />
              <FieldError message={errors.postalCode?.message} />
            </div>
            <div>
              <Label htmlFor="cand-country" required>
                Country
              </Label>
              <Input
                id="cand-country"
                {...register('country', { required: 'Required' })}
              />
              <FieldError message={errors.country?.message} />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cand-desig" required>
                Designation
              </Label>
              <Input
                id="cand-desig"
                {...register('designation', { required: 'Designation is required' })}
              />
              <FieldError message={errors.designation?.message} />
            </div>

            <div>
              <Label htmlFor="cand-dept" required>
                Department
              </Label>
              <Input
                id="cand-dept"
                {...register('department', { required: 'Department is required' })}
              />
              <FieldError message={errors.department?.message} />
            </div>

            <div>
              <Label htmlFor="cand-type">Employment Type</Label>
              <Select
                id="cand-type"
                {...register('employmentType')}
              >
                {(['Full-Time', 'Internship', 'Contract'] as EmploymentType[]).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <Label htmlFor="cand-joining" required>
                Proposed Joining Date
              </Label>
              <Input
                id="cand-joining"
                type="date"
                {...register('joiningDate', { required: 'Joining date is required' })}
              />
              <FieldError message={errors.joiningDate?.message} />
            </div>

            <div>
              <Label htmlFor="cand-ctc" required>
                Annual CTC ({companySettings.defaultCurrency})
              </Label>
              <Input
                id="cand-ctc"
                type="number"
                min={0}
                step={10000}
                {...register('annualCTC', {
                  required: 'Annual CTC is required',
                  valueAsNumber: true,
                  min: { value: 1, message: 'Annual CTC must be positive' },
                })}
              />
              <FieldError message={errors.annualCTC?.message} />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingCandidate ? 'Save Changes' : 'Add Candidate'}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* View Candidate Details Modal */}
      <Dialog
        open={Boolean(viewingCandidate)}
        onClose={() => setViewingCandidate(null)}
        title={viewingCandidate?.fullName || 'Candidate Details'}
        description={
          viewingCandidate
            ? `${viewingCandidate.designation} · ${viewingCandidate.department}`
            : undefined
        }
        maxWidthClass="max-w-lg"
        footer={
          viewingCandidate && (
            <>
              <Button variant="outline" onClick={() => setViewingCandidate(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const id = viewingCandidate.id;
                  setViewingCandidate(null);
                  navigate(`/generate-offer?candidateId=${id}`);
                }}
              >
                <FilePlus2 className="h-4 w-4" />
                Generate Offer
              </Button>
            </>
          )
        }
      >
        {viewingCandidate && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{viewingCandidate.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{viewingCandidate.phone}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Residential Address</dt>
              <dd className="font-medium text-slate-900 mt-0.5">
                {formatFullAddress([
                  viewingCandidate.address,
                  viewingCandidate.city,
                  viewingCandidate.state,
                  viewingCandidate.postalCode,
                  viewingCandidate.country,
                ])}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Employment Type</dt>
              <dd className="font-medium text-slate-900 mt-0.5">
                {viewingCandidate.employmentType}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Proposed Joining Date</dt>
              <dd className="font-medium text-slate-900 mt-0.5">
                {formatDisplayDate(viewingCandidate.joiningDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Annual CTC</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                {formatCurrency(
                  viewingCandidate.annualCTC,
                  companySettings.defaultCurrency,
                )}
              </dd>
            </div>
          </dl>
        )}
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingCandidate)}
        onClose={() => setDeletingCandidate(null)}
        onConfirm={() => {
          if (deletingCandidate) {
            deleteCandidate(deletingCandidate.id);
            toast.success(`Removed candidate ${deletingCandidate.fullName}.`);
          }
        }}
        title="Delete Candidate?"
        description={`Are you sure you want to delete ${deletingCandidate?.fullName}? Existing generated offer letters will retain their saved candidate snapshot.`}
        confirmLabel="Delete Candidate"
        destructive
      />
    </div>
  );
}
