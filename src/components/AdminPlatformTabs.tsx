import React, { useEffect, useState } from 'react';
import {
  Tag,
  MessageSquarePlus,
  Briefcase,
  Building2,
  Handshake,
  Code2,
  Flag,
  BarChart3,
  CheckCircle2,
  Trash2,
  Lock,
  Sparkles,
  Megaphone,
} from 'lucide-react';
import { useBusinesses } from '../context/BusinessContext';
import {
  deleteJobListing,
  deleteLocalOffer,
  deletePropertyListing,
  fetchAllJobsAdmin,
  fetchAllOffersAdmin,
  fetchAllOpportunitiesAdmin,
  fetchAllPropertiesAdmin,
  fetchAllReportsAdmin,
  fetchAllServiceOrdersAdmin,
  fetchAllServiceRequestsAdmin,
  fetchDigitalServices,
  fetchOpportunityContact,
  fetchServiceRequestContact,
  saveDigitalService,
  updateJobApproval,
  updateOfferApproval,
  updateOpportunityStatus,
  updatePropertyApproval,
  updateReportStatus,
  updateServiceOrderStatus,
} from '../utils/platformApi';
import { fetchSiteAnalytics } from '../utils/siteAnalytics';
import {
  BusinessOpportunity,
  DEFAULT_DIGITAL_SERVICES,
  DigitalService,
  JobListing,
  ListingReport,
  LocalOffer,
  OpportunityContact,
  OpportunityStatus,
  PropertyListing,
  ServiceOrder,
  ServiceRequest,
  ServiceRequestContact,
  SiteAnalyticsDay,
} from '../types';

type SubTab =
  | 'offers'
  | 'requests'
  | 'jobs'
  | 'properties'
  | 'opportunities'
  | 'services'
  | 'reports'
  | 'analytics';

const AdminPlatformTabs: React.FC = () => {
  const {
    adminBusinesses,
    masterSettings,
    updateMasterSettings,
    clearDemoBusinesses,
  } = useBusinesses();
  const [sub, setSub] = useState<SubTab>('offers');
  const [notice, setNotice] = useState('');

  const [offers, setOffers] = useState<LocalOffer[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [reqContacts, setReqContacts] = useState<Record<string, ServiceRequestContact | null>>({});
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [properties, setProperties] = useState<PropertyListing[]>([]);
  const [opps, setOpps] = useState<BusinessOpportunity[]>([]);
  const [oppContacts, setOppContacts] = useState<Record<string, OpportunityContact | null>>({});
  const [services, setServices] = useState<DigitalService[]>(DEFAULT_DIGITAL_SERVICES);
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [analytics, setAnalytics] = useState<SiteAnalyticsDay[]>([]);

  const [announcement, setAnnouncement] = useState(masterSettings.announcement || '');
  const [announcementHi, setAnnouncementHi] = useState(masterSettings.announcementHi || '');
  const [showDemo, setShowDemo] = useState(Boolean(masterSettings.showDemoInPublic));

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  useEffect(() => {
    void fetchAllOffersAdmin().then(setOffers).catch(() => {});
    void fetchAllServiceRequestsAdmin().then(setRequests).catch(() => {});
    void fetchAllJobsAdmin().then(setJobs).catch(() => {});
    void fetchAllPropertiesAdmin().then(setProperties).catch(() => {});
    void fetchAllOpportunitiesAdmin().then(setOpps).catch(() => {});
    void fetchDigitalServices().then(setServices).catch(() => {});
    void fetchAllServiceOrdersAdmin().then(setOrders).catch(() => {});
    void fetchAllReportsAdmin().then(setReports).catch(() => {});
    void fetchSiteAnalytics(30).then(setAnalytics).catch(() => {});
  }, []);

  const demoCount = adminBusinesses.filter((b) => b.isDemo).length;
  const totalVisits = analytics.reduce((s, d) => s + (d.visits || 0), 0);
  const totalUnique = analytics.reduce((s, d) => s + (d.uniqueVisits || 0), 0);
  const totalQr = analytics.reduce((s, d) => s + (d.masterQrScans || 0), 0);
  const totalOfferViews = analytics.reduce((s, d) => s + (d.offerViews || 0), 0);
  const totalReqCount = analytics.reduce((s, d) => s + (d.requests || 0), 0);

  const tabs: { id: SubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'offers', label: `Offers (${offers.length})`, icon: <Tag className="h-3.5 w-3.5" /> },
    { id: 'requests', label: `Requests (${requests.length})`, icon: <MessageSquarePlus className="h-3.5 w-3.5" /> },
    { id: 'jobs', label: `Jobs (${jobs.length})`, icon: <Briefcase className="h-3.5 w-3.5" /> },
    { id: 'properties', label: `Property (${properties.length})`, icon: <Building2 className="h-3.5 w-3.5" /> },
    { id: 'opportunities', label: `Opportunities (${opps.length})`, icon: <Handshake className="h-3.5 w-3.5" /> },
    { id: 'services', label: `Services & Orders (${orders.length})`, icon: <Code2 className="h-3.5 w-3.5" /> },
    { id: 'reports', label: `Reports (${reports.filter((r) => r.status === 'open').length})`, icon: <Flag className="h-3.5 w-3.5" /> },
    { id: 'analytics', label: 'Analytics & Demo', icon: <BarChart3 className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-black text-brand-navy uppercase italic">
          Platform Queues, Analytics & Controls
        </h2>
        <p className="text-xs font-bold text-slate-500">
          Moderate offers, requests, jobs, properties, opportunities, digital services, reports, announcements & demo data.
        </p>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-2.5 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{notice}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl p-2 border border-slate-200 flex gap-1.5 overflow-x-auto">
        {tabs.map((tItem) => (
          <button
            key={tItem.id}
            onClick={() => setSub(tItem.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${
              sub === tItem.id ? 'bg-brand-navy text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tItem.icon}
            {tItem.label}
          </button>
        ))}
      </div>

      {/* OFFERS */}
      {sub === 'offers' && (
        <div className="space-y-3">
          {offers.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No submitted local offers yet.
            </div>
          ) : (
            offers.map((o) => (
              <div key={o.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-black text-brand-navy text-sm">{o.title}</p>
                  <p className="text-xs text-slate-500">
                    {o.businessName} • {o.area} • Valid {o.startDate} → {o.endDate}
                  </p>
                  <p className="text-[11px] font-bold text-emerald-700 mt-0.5">
                    Status: {o.approvalStatus} • Active: {o.isActive ? 'Yes' : 'No'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={async () => {
                      await updateOfferApproval(o.id, 'approved', true);
                      setOffers((prev) => prev.map((x) => (x.id === o.id ? { ...x, approvalStatus: 'approved', isActive: true } : x)));
                      showToast('Offer approved!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-brand-green text-white text-[10px] font-black uppercase"
                  >
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await updateOfferApproval(o.id, 'rejected', false);
                      setOffers((prev) => prev.map((x) => (x.id === o.id ? { ...x, approvalStatus: 'rejected', isActive: false } : x)));
                      showToast('Offer rejected.');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-[10px] font-black uppercase"
                  >
                    Reject
                  </button>
                  <button
                    onClick={async () => {
                      await deleteLocalOffer(o.id);
                      setOffers((prev) => prev.filter((x) => x.id !== o.id));
                      showToast('Offer deleted.');
                    }}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* REQUESTS */}
      {sub === 'requests' && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No customer service requests yet.
            </div>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <p className="font-black text-brand-navy text-sm">{r.serviceTitle}</p>
                    <p className="text-xs text-slate-500">
                      {r.displayName} • {r.area ? `${r.area}, ` : ''}{r.city} • {r.category} • {r.status}
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      const c = await fetchServiceRequestContact(r.id);
                      setReqContacts((prev) => ({ ...prev, [r.id]: c }));
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                  >
                    <Lock className="h-3 w-3" /> View Private Contact
                  </button>
                </div>
                <p className="text-xs text-slate-600">{r.description}</p>
                {reqContacts[r.id] && (
                  <p className="text-xs font-bold text-emerald-700 bg-emerald-50 rounded-lg px-3 py-1.5">
                    Phone: {reqContacts[r.id]?.phone} {reqContacts[r.id]?.email ? `• ${reqContacts[r.id]?.email}` : ''}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* JOBS */}
      {sub === 'jobs' && (
        <div className="space-y-3">
          {jobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No job listings submitted yet.
            </div>
          ) : (
            jobs.map((j) => (
              <div key={j.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-black text-brand-navy text-sm">{j.title} — {j.companyName}</p>
                  <p className="text-xs text-slate-500">{j.location} • Deadline: {j.deadline || 'Open'} • {j.approvalStatus}</p>
                  <p className="text-[11px] font-bold text-slate-700">{j.contactMethod}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await updateJobApproval(j.id, 'approved', true);
                      setJobs((prev) => prev.map((x) => (x.id === j.id ? { ...x, approvalStatus: 'approved', isActive: true } : x)));
                      showToast('Job approved!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-brand-green text-white text-[10px] font-black uppercase"
                  >
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await updateJobApproval(j.id, 'rejected', false);
                      setJobs((prev) => prev.map((x) => (x.id === j.id ? { ...x, approvalStatus: 'rejected', isActive: false } : x)));
                      showToast('Job rejected.');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-[10px] font-black uppercase"
                  >
                    Reject
                  </button>
                  <button
                    onClick={async () => {
                      await deleteJobListing(j.id);
                      setJobs((prev) => prev.filter((x) => x.id !== j.id));
                    }}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* PROPERTIES */}
      {sub === 'properties' && (
        <div className="space-y-3">
          {properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No property listings submitted yet.
            </div>
          ) : (
            properties.map((p) => (
              <div key={p.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <p className="font-black text-brand-navy text-sm">
                    {p.title} (₹{p.price.toLocaleString('en-IN')})
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.propertyType} • {p.listingType} • {p.posterRole} • {p.area}, {p.city} • {p.approvalStatus}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await updatePropertyApproval(p.id, 'approved', true);
                      setProperties((prev) => prev.map((x) => (x.id === p.id ? { ...x, approvalStatus: 'approved', isActive: true } : x)));
                      showToast('Property approved!');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-brand-green text-white text-[10px] font-black uppercase"
                  >
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await updatePropertyApproval(p.id, 'rejected', false);
                      setProperties((prev) => prev.map((x) => (x.id === p.id ? { ...x, approvalStatus: 'rejected', isActive: false } : x)));
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-[10px] font-black uppercase"
                  >
                    Reject
                  </button>
                  <button
                    onClick={async () => {
                      await deletePropertyListing(p.id);
                      setProperties((prev) => prev.filter((x) => x.id !== p.id));
                    }}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* OPPORTUNITIES */}
      {sub === 'opportunities' && (
        <div className="space-y-3">
          {opps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No business opportunity applications submitted yet.
            </div>
          ) : (
            opps.map((o) => {
              const matches = opps.filter(
                (other) =>
                  other.id !== o.id &&
                  other.type !== o.type &&
                  other.city.toLowerCase() === o.city.toLowerCase()
              );
              return (
                <div key={o.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-brand-green">{o.applicationId}</span>
                      <p className="font-black text-brand-navy text-sm">{o.title}</p>
                      <p className="text-xs text-slate-500">
                        {o.type} • {o.category} • {o.city}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={async () => {
                          const c = await fetchOpportunityContact(o.id);
                          setOppContacts((prev) => ({ ...prev, [o.id]: c }));
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
                      >
                        <Lock className="h-3 w-3" /> Contact
                      </button>
                      <select
                        value={o.status}
                        onChange={async (e) => {
                          const next = e.target.value as OpportunityStatus;
                          await updateOpportunityStatus(o.id, next, next === 'verified');
                          setOpps((prev) =>
                            prev.map((x) => (x.id === o.id ? { ...x, status: next, isVerified: next === 'verified' } : x))
                          );
                          showToast(`Updated ${o.applicationId} → ${next}`);
                        }}
                        className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold"
                      >
                        <option value="pending">pending</option>
                        <option value="reviewing">reviewing</option>
                        <option value="matched">matched</option>
                        <option value="verified">verified (public)</option>
                        <option value="closed">closed</option>
                      </select>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600">{o.description}</p>
                  {oppContacts[o.id] && (
                    <p className="text-xs font-bold text-emerald-800 bg-emerald-50 rounded-lg px-3 py-1.5">
                      {oppContacts[o.id]?.applicantName} • {oppContacts[o.id]?.phone} • {oppContacts[o.id]?.email}
                    </p>
                  )}
                  {matches.length > 0 && (
                    <p className="text-[11px] font-bold text-indigo-700 flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      Potential city matches: {matches.map((m) => m.applicationId).join(', ')}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* DIGITAL SERVICES & ORDERS */}
      {sub === 'services' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h3 className="font-black text-brand-navy uppercase text-sm">Digital Service Catalog</h3>
              <button
                onClick={async () => {
                  for (const s of DEFAULT_DIGITAL_SERVICES) {
                    await saveDigitalService(s);
                  }
                  setServices(DEFAULT_DIGITAL_SERVICES);
                  showToast('Default catalog saved to Firestore!');
                }}
                className="px-3 py-1.5 rounded-xl bg-brand-navy text-white text-[10px] font-black uppercase"
              >
                Sync Default Services
              </button>
            </div>
            <div className="space-y-2">
              {services.map((srv, idx) => (
                <div key={srv.id} className="grid sm:grid-cols-4 gap-2 items-center border border-slate-100 rounded-xl p-2.5 bg-slate-50">
                  <input
                    value={srv.title}
                    onChange={(e) => {
                      const next = [...services];
                      next[idx] = { ...srv, title: e.target.value };
                      setServices(next);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <input
                    type="number"
                    min="0"
                    value={srv.price}
                    onChange={(e) => {
                      const p = Number(e.target.value) || 0;
                      const next = [...services];
                      next[idx] = { ...srv, price: p, priceLabel: p > 0 ? `₹${p.toLocaleString('en-IN')}` : 'Custom Quote', priceLabelHi: p > 0 ? `₹${p.toLocaleString('en-IN')}` : 'कोटेशन आधारित' };
                      setServices(next);
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold"
                  />
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                    <input
                      type="checkbox"
                      checked={srv.isActive}
                      onChange={(e) => {
                        const next = [...services];
                        next[idx] = { ...srv, isActive: e.target.checked };
                        setServices(next);
                      }}
                    />
                    Active
                  </label>
                  <button
                    onClick={async () => {
                      await saveDigitalService(srv);
                      showToast(`Saved ${srv.title}`);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-brand-green text-white text-[10px] font-black uppercase"
                  >
                    Save
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-black text-brand-navy uppercase text-sm">Customer Service Orders</h3>
            {orders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 text-xs text-slate-400 font-bold text-center">
                No digital service orders yet.
              </div>
            ) : (
              orders.map((ord) => (
                <div key={ord.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-black text-sm text-brand-navy">{ord.serviceTitle}</p>
                    <p className="text-xs text-slate-500">
                      {ord.customerName} ({ord.phone}) • {ord.businessName}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{ord.requirements}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ord.status}
                      onChange={async (e) => {
                        const st = e.target.value as ServiceOrder['status'];
                        await updateServiceOrderStatus(ord.id, st, ord.paymentStatus);
                        setOrders((prev) => prev.map((x) => (x.id === ord.id ? { ...x, status: st } : x)));
                      }}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                    >
                      <option value="new">new</option>
                      <option value="assigned">assigned</option>
                      <option value="in_progress">in_progress</option>
                      <option value="delivered">delivered</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <select
                      value={ord.paymentStatus}
                      onChange={async (e) => {
                        const ps = e.target.value as ServiceOrder['paymentStatus'];
                        await updateServiceOrderStatus(ord.id, ord.status, ps);
                        setOrders((prev) => prev.map((x) => (x.id === ord.id ? { ...x, paymentStatus: ps } : x)));
                      }}
                      className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-bold"
                    >
                      <option value="pending">unpaid</option>
                      <option value="paid">paid</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* REPORTS */}
      {sub === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-bold">
              No moderation reports submitted.
            </div>
          ) : (
            reports.map((rep) => (
              <div key={rep.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase text-rose-600">
                    {rep.targetType} • {rep.targetId}
                  </span>
                  <p className="font-black text-sm text-brand-navy">{rep.reason}</p>
                  <p className="text-xs text-slate-600">{rep.details}</p>
                </div>
                <select
                  value={rep.status}
                  onChange={async (e) => {
                    const st = e.target.value as ListingReport['status'];
                    await updateReportStatus(rep.id, st);
                    setReports((prev) => prev.map((x) => (x.id === rep.id ? { ...x, status: st } : x)));
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold h-fit"
                >
                  <option value="open">open</option>
                  <option value="reviewed">reviewed</option>
                  <option value="resolved">resolved</option>
                </select>
              </div>
            ))
          )}
        </div>
      )}

      {/* ANALYTICS & DEMO CONTROLS */}
      {sub === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Total Visits', val: totalVisits },
              { label: 'Unique Visitors', val: totalUnique },
              { label: 'Master QR Scans', val: totalQr },
              { label: 'Offer Views', val: totalOfferViews },
              { label: 'Requests Posted', val: totalReqCount },
            ].map((item) => (
              <div key={item.label} className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
                <p className="text-2xl font-black text-brand-navy">{item.val}</p>
                <p className="text-[10px] font-black uppercase text-slate-400 mt-1">{item.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-black text-brand-navy uppercase text-sm flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-brand-green" />
              Website Announcement & Demo Data Separation
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="Top banner announcement (English)"
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
              <input
                value={announcementHi}
                onChange={(e) => setAnnouncementHi(e.target.value)}
                placeholder="टॉप बैनर संदेश (हिंदी)"
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={showDemo}
                onChange={(e) => setShowDemo(e.target.checked)}
              />
              Show demo-tagged sample profiles publicly (keep OFF for real launch)
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={async () => {
                  await updateMasterSettings({
                    announcement,
                    announcementHi,
                    showDemoInPublic: showDemo,
                  });
                  showToast('Announcement & demo visibility saved!');
                }}
                className="px-5 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-black uppercase"
              >
                Save Controls
              </button>
              <button
                onClick={async () => {
                  const removed = await clearDemoBusinesses();
                  showToast(`Removed ${removed} demo-flagged record(s) from Firestore.`);
                }}
                disabled={demoCount === 0}
                className="px-5 py-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-black uppercase disabled:opacity-50"
              >
                Safely Delete Demo Records ({demoCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPlatformTabs;
