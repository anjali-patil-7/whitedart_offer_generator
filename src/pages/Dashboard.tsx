import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FileCheck2,
  FilePlus2,
  FileText,
  Mail,
  UserPlus,
  Users,
} from 'lucide-react';
import { useWorkspace } from '@/src/context/WorkspaceContext';
import { formatCurrency, formatDisplayDate } from '@/src/utils/formatters';
import { Button } from '@/src/components/ui/Button';

export default function Dashboard() {
  const navigate = useNavigate();
  const { candidates, offers, letterTemplates, emailTemplates, companySettings } =
    useWorkspace();

  const totalCandidates = candidates.length;
  const totalOffers = offers.length;
  const draftOffers = offers.filter(
    (o) => o.status === 'Draft' || o.status === 'Pending Approval',
  ).length;
  const finalizedOffers = offers.filter(
    (o) =>
      o.status === 'Finalized' ||
      o.status === 'Approved' ||
      o.status === 'Accepted' ||
      o.status === 'Declined',
  ).length;

  const recentOffers = [...offers]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  const recentCandidates = [...candidates]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5);

  const stats = [
    {
      label: 'Total Candidates',
      value: totalCandidates,
      helper: 'Active candidate profiles',
      to: '/candidates',
    },
    {
      label: 'Total Offer Letters',
      value: totalOffers,
      helper: 'Generated in this browser',
      to: '/offer-letters',
    },
    {
      label: 'Draft Offers',
      value: draftOffers,
      helper: 'Pending review or finalization',
      to: '/offer-letters',
    },
    {
      label: 'Finalized Offers',
      value: finalizedOffers,
      helper: 'Locked document snapshots',
      to: '/offer-letters',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Welcome to {companySettings.displayName || 'OfferDesk'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Create, customize, and export A4 offer letters and candidate cover emails locally.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={() => navigate('/candidates?new=1')}>
            <UserPlus className="h-4 w-4" />
            Add Candidate
          </Button>
          <Button onClick={() => navigate('/generate-offer')}>
            <FilePlus2 className="h-4 w-4" />
            Generate New Offer
          </Button>
        </div>
      </div>

      {/* Real Calculated Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300"
          >
            <div className="text-xs font-medium text-slate-500">{stat.label}</div>
            <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
              {stat.value}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>{stat.helper}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
            </div>
          </Link>
        ))}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Offer Letters */}
        <section className="lg:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Offer Letters</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Latest drafts and finalized offers
              </p>
            </div>
            <Link
              to="/offer-letters"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOffers.length === 0 ? (
            <div className="p-10 text-center">
              <FileCheck2 className="h-8 w-8 text-slate-300 mx-auto" />
              <p className="mt-2 text-sm font-medium text-slate-700">No offer letters yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Generate your first offer letter to see it tracked here.
              </p>
              <Button size="sm" className="mt-4" onClick={() => navigate('/generate-offer')}>
                Generate New Offer
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="text-left font-medium px-5 py-3">Reference</th>
                    <th className="text-left font-medium px-4 py-3">Candidate</th>
                    <th className="text-left font-medium px-4 py-3">Role</th>
                    <th className="text-right font-medium px-4 py-3">Compensation</th>
                    <th className="text-left font-medium px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOffers.map((offer) => (
                    <tr
                      key={offer.id}
                      onClick={() => navigate(`/generate-offer?offerId=${offer.id}`)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3 font-mono-tabular text-xs font-medium text-slate-700 whitespace-nowrap">
                        {offer.referenceNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {offer.candidate.fullName || 'Unnamed Candidate'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {formatDisplayDate(offer.documentSettings.issueDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        <div>{offer.employment.designation}</div>
                        <div className="text-xs text-slate-500">
                          {offer.employment.employmentType}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-tabular whitespace-nowrap">
                        {offer.salaryBreakdown.compensationModel === 'fixed_plus_variable' ? (
                          <div>
                            <div className="font-medium text-slate-900">
                              {formatCurrency(
                                offer.salaryBreakdown.fixedAnnualSalary ??
                                  offer.salaryBreakdown.annualCTC,
                                offer.companySnapshot.defaultCurrency,
                              )}{' '}
                              <span className="font-sans text-[11px] font-normal text-slate-500">
                                Fixed
                              </span>
                            </div>
                            {offer.salaryBreakdown.showTargetEarnings &&
                              offer.salaryBreakdown.incentiveSchemeApproved &&
                              offer.salaryBreakdown.targetAnnualEarnings && (
                                <div className="text-[11px] text-indigo-700">
                                  Target:{' '}
                                  {formatCurrency(
                                    offer.salaryBreakdown.targetAnnualEarnings,
                                    offer.companySnapshot.defaultCurrency,
                                  )}
                                </div>
                              )}
                          </div>
                        ) : (
                          <span className="font-medium text-slate-900">
                            {formatCurrency(
                              offer.salaryBreakdown.annualCTC,
                              offer.companySnapshot.defaultCurrency,
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            offer.status === 'Draft' || offer.status === 'Pending Approval'
                              ? 'text-amber-700'
                              : offer.status === 'Declined'
                                ? 'text-rose-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {offer.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Recent Candidates & Quick Template Access */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Recent Candidates</h3>
                <p className="text-xs text-slate-500 mt-0.5">Quick-start an offer</p>
              </div>
              <Link
                to="/candidates"
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                Manage <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recentCandidates.length === 0 ? (
              <div className="p-6 text-center">
                <Users className="h-7 w-7 text-slate-300 mx-auto" />
                <p className="mt-2 text-xs text-slate-500">No candidates added yet.</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() => navigate('/candidates?new=1')}
                >
                  Add Candidate
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentCandidates.map((cand) => (
                  <div
                    key={cand.id}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {cand.fullName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {cand.designation} · {cand.employmentType}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/generate-offer?candidateId=${cand.id}`)}
                    >
                      Offer
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Templates &amp; Branding</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize document and email layouts
              </p>
            </div>
            <div className="space-y-2">
              <Link
                to="/letter-templates"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Offer Letter Templates
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {letterTemplates.length} templates saved
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>

              <Link
                to="/email-templates"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 hover:border-indigo-300 hover:bg-indigo-50/40 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-indigo-600" />
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Email Templates
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {emailTemplates.length} templates saved
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
