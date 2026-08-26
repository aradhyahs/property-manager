"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type Property = { id: number; name: string; address: string; type: string; units: number; occupied: number; value: number; rent: number; archived?: boolean };
type Tenancy = { id: number; tenant: string; initials: string; email?: string; phone?: string; property: string; unit: string; rent: number; dueDay: number; status: "Paid" | "Due" | "Overdue"; nextDue: string; startDate?: string; expiryDate?: string };
type Transaction = { id: number; date: string; description: string; category: string; property: string; amount: number; kind: "income" | "expense"; reconciled?: boolean; vatTreatment?: "No VAT" | "VAT review" | "VAT inclusive"; receiptDocumentId?: number };
type RecurringLoan = { id:number; supplier:string; property:string; amount:number; frequency:"Monthly"; nextPayment:string; reference?:string; category:string };
type Mortgage = { id:number; property:string; lender:string; accountNumber:string; originalBalance:number; currentBalance:number; interestRate:number; payment:number; paymentType:"Interest only"|"Repayment"; fixedRateEnd:string; ercEnd:string; ercPercent:number; refinanceDate:string; notes?:string; status:"Current"|"Refinance due"|"Fixed rate ending" };
type Contractor = { id:number; name:string; trade:"Plumbing"|"Electrical"|"Gas"|"General"; company:string; email:string; phone:string; gasSafe?:string; electricalScheme?:string; approved:boolean; coverage:string; notes?:string };
type StoredDocument = { id:number; name:string; kind:"Tenancy agreement"|"Gas certificate"|"Invoice"|"Photo"|"Contractor quote"|"Other"; property:string; unit:string; tenancy?:string; addedAt:string; expires?:string; size:number; dataUrl?:string; retention:"Keep"|"Review"|"Delete after tenancy" };
type Compliance = { id: number; type: string; property: string; unit: string; expiry: string; status: "Active" | "Expiring soon" | "Overdue" };
type Valuation = { id: number; property: string; unit: string; date: string; amount: number; contact: string };
type MaintenanceIssue = { id:number; property:string; unit:string; title:string; description:string; priority:"Urgent"|"High"|"Routine"; tenant:string; status:"New"|"Awaiting approval"|"In progress"|"Resolved"; reported:string; category?:string; email?:string; phone?:string; access?:string; accessTimes?:string; sourceId?:number };
type Audit = { id: number; date: string; action: string; detail: string; count?: number };
type FinancialModel = { id:number; name:string; property:string; purchasePrice:number; depositPercent:number; interestRate:number; termYears:number; repaymentType:"Interest only"|"Repayment"; productFeePercent:number; stampDuty:number; legalFees:number; brokerFees:number; surveyFees:number; refurbCost:number; contingencyPercent:number; monthlyRent:number; otherMonthlyIncome:number; rentGrowth:number; valueGrowth:number; expenseInflation:number; voidPercent:number; managementPercent:number; annualInsurance:number; annualRepairs:number; annualCompliance:number; annualServiceCharge:number; annualGroundRent:number; annualUtilities:number; annualCouncilTax:number; taxRate:number };
type ImportPreview = { fileName: string; properties: Property[]; tenancies: Tenancy[]; transactions: Transaction[]; skipped: number; note?: string };
type Tab = "Dashboard" | "Properties" | "Tenancies" | "Maintenance" | "Income" | "Expenses" | "Banking" | "Mortgages" | "Reports" | "Communications" | "Events" | "Contacts" | "Files" | "Compliance" | "Accounting" | "Profit & Loss" | "Rent Collection" | "Financial Modelling" | "Data & privacy";
type PropertySection = "Edit" | "Tenancies" | "Safety Certificates" | "Valuations" | "Maintenance" | "Tasks";

const propertiesSeed: Property[] = [
  { id: 1, name: "Westbridge House", address: "14 Westbridge Road, Nottingham", type: "HMO", units: 6, occupied: 6, value: 465000, rent: 4200 },
  { id: 2, name: "Maple Court", address: "8 Mapperley Park, Nottingham", type: "Multi-unit", units: 4, occupied: 3, value: 390000, rent: 3150 },
  { id: 3, name: "The Foundry", address: "22 Canal Street, Manchester", type: "HMO", units: 5, occupied: 4, value: 510000, rent: 3860 },
  { id: 4, name: "Oakfield Terrace", address: "67 Oakfield Road, Salford", type: "Single let", units: 1, occupied: 1, value: 215000, rent: 1100 },
];

const tenanciesSeed: Tenancy[] = [
  { id: 1, tenant: "Sophie Turner", initials: "ST", property: "Westbridge House", unit: "Room 1", rent: 725, dueDay: 1, status: "Paid", nextDue: "01 Aug 2026" },
  { id: 2, tenant: "Daniel Okafor", initials: "DO", property: "Westbridge House", unit: "Room 2", rent: 700, dueDay: 1, status: "Overdue", nextDue: "01 Jul 2026" },
  { id: 3, tenant: "Maya Patel", initials: "MP", property: "Maple Court", unit: "Flat 2", rent: 1050, dueDay: 5, status: "Due", nextDue: "05 Aug 2026" },
  { id: 4, tenant: "Jamie Wilson", initials: "JW", property: "The Foundry", unit: "Room 3", rent: 760, dueDay: 15, status: "Paid", nextDue: "15 Aug 2026" },
  { id: 5, tenant: "Aisha Khan", initials: "AK", property: "Oakfield Terrace", unit: "Whole property", rent: 1100, dueDay: 20, status: "Paid", nextDue: "20 Aug 2026" },
  { id: 6, tenant: "Lewis Grant", initials: "LG", property: "The Foundry", unit: "Room 5", rent: 790, dueDay: 1, status: "Overdue", nextDue: "01 Jul 2026" },
];

const transactionsSeed: Transaction[] = [
  { id: 1, date: "24 Jul 2026", description: "Rent — Sophie Turner", category: "Rent", property: "Westbridge House", amount: 725, kind: "income" },
  { id: 2, date: "22 Jul 2026", description: "Boiler service", category: "Repairs", property: "Maple Court", amount: 185, kind: "expense" },
  { id: 3, date: "20 Jul 2026", description: "Rent — Aisha Khan", category: "Rent", property: "Oakfield Terrace", amount: 1100, kind: "income" },
  { id: 4, date: "18 Jul 2026", description: "Buildings insurance", category: "Insurance", property: "The Foundry", amount: 340, kind: "expense" },
  { id: 5, date: "15 Jul 2026", description: "Rent — Jamie Wilson", category: "Rent", property: "The Foundry", amount: 760, kind: "income" },
  { id: 6, date: "12 Jul 2026", description: "Electrical callout", category: "Maintenance", property: "Westbridge House", amount: 125, kind: "expense" },
];
const recurringLoansSeed: RecurringLoan[] = [];
const mortgagesSeed: Mortgage[] = [];
const contractorsSeed: Contractor[] = [
  {id:801,name:"Ravi Patel",company:"Patel Plumbing & Heating",trade:"Gas",email:"ravi@patelheating.co.uk",phone:"07700 900 101",gasSafe:"987654",approved:true,coverage:"Nottingham & surrounding areas"},
  {id:802,name:"Emma Brooks",company:"Brooks Electrical",trade:"Electrical",email:"emma@brookselectrical.co.uk",phone:"07700 900 202",electricalScheme:"NICEIC",approved:true,coverage:"Nottingham & Derby"},
  {id:803,name:"Dan Reed",company:"Reed Property Care",trade:"Plumbing",email:"dan@reedpropertycare.co.uk",phone:"07700 900 303",approved:true,coverage:"Nottingham"},
];
const documentsSeed: StoredDocument[] = [];
const financialModelsSeed: FinancialModel[] = [{ id:1, name:"New acquisition – example", property:"", purchasePrice:170000, depositPercent:30, interestRate:5.09, termYears:25, repaymentType:"Interest only", productFeePercent:3, stampDuty:0, legalFees:2500, brokerFees:1500, surveyFees:750, refurbCost:20000, contingencyPercent:10, monthlyRent:1100, otherMonthlyIncome:0, rentGrowth:3, valueGrowth:3, expenseInflation:3, voidPercent:5, managementPercent:0, annualInsurance:600, annualRepairs:1200, annualCompliance:300, annualServiceCharge:0, annualGroundRent:0, annualUtilities:0, annualCouncilTax:0, taxRate:25 }];

const complianceSeed: Compliance[] = [
  { id: 1, type: "Gas Safety", property: "Westbridge House", unit: "All units", expiry: "12 Aug 2026", status: "Expiring soon" },
  { id: 2, type: "EICR", property: "Maple Court", unit: "All units", expiry: "18 Nov 2027", status: "Active" },
  { id: 3, type: "EPC", property: "The Foundry", unit: "Whole property", expiry: "03 Jul 2026", status: "Overdue" },
  { id: 4, type: "Gas Safety", property: "Oakfield Terrace", unit: "Whole property", expiry: "28 Sep 2026", status: "Active" },
  { id: 5, type: "HMO Licence", property: "Westbridge House", unit: "Whole property", expiry: "10 Jan 2027", status: "Active" },
  { id: 6, type: "EICR", property: "The Foundry", unit: "All units", expiry: "04 Aug 2026", status: "Expiring soon" },
];

const valuationsSeed: Valuation[] = propertiesSeed.map((property, index) => ({
  id: 100 + index, property: property.name, unit: property.name, date: "05/05/2025", amount: property.value, contact: "",
}));
const maintenanceSeed: MaintenanceIssue[] = [
  {id:201,property:"Maple Court",unit:"Flat 2",title:"No hot water",description:"Tenant has reported no hot water.",priority:"Urgent",tenant:"Maya Patel",status:"Awaiting approval",reported:"Reported 2 hours ago"},
  {id:202,property:"Westbridge House",unit:"Room 4",title:"Kitchen ceiling leak",description:"Leak visible near the kitchen ceiling.",priority:"High",tenant:"Noah Clarke",status:"In progress",reported:"Contractor assigned"},
  {id:203,property:"The Foundry",unit:"Room 5",title:"Bedroom window handle",description:"Window handle is loose and difficult to close.",priority:"Routine",tenant:"Lewis Grant",status:"New",reported:"Reported yesterday"},
];

const money = (value: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", maximumFractionDigits: 0 }).format(value);

function monthLabel(month: string) {
  const [year, value] = month.split("-").map(Number);
  return new Date(year, value - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function dueDateForMonth(month: string, dueDay: number) {
  const [year, value] = month.split("-").map(Number);
  const day = Math.min(Math.max(dueDay, 1), new Date(year, value, 0).getDate());
  return new Date(year, value - 1, day, 12);
}

type ProfitAndLoss = {
  income: number;
  oneOffExpenses: number;
  recurringExpenses: number;
  expenses: number;
  profit: number;
  margin: number;
  maintenance: number;
  otherExpenses: number;
};

type PnlPeriodMode = "current" | "previous" | "custom";
type PnlPeriod = { mode: PnlPeriodMode; start: string; end: string; label: string };

function localDate(value: string): Date | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00`);
  const slash = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) return new Date(`${slash[3]}-${slash[2].padStart(2,"0")}-${slash[1].padStart(2,"0")}T12:00:00`);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function asIso(date: Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`; }

function taxYearPeriod(offset = 0): PnlPeriod {
  const today = new Date();
  const taxYearStart = today.getMonth() > 3 || (today.getMonth() === 3 && today.getDate() >= 6) ? today.getFullYear() : today.getFullYear() - 1;
  const startYear = taxYearStart + offset;
  const start = new Date(startYear, 3, 6);
  const end = new Date(startYear + 1, 3, 5);
  const current = offset === 0;
  return { mode: current ? "current" : "previous", start: asIso(start), end: asIso(current ? today : end), label: `${startYear}/${String(startYear+1).slice(-2)} tax year${current ? " to date" : ""}` };
}

function countCalendarMonths(start: string, end: string) {
  const from = localDate(start), to = localDate(end);
  if (!from || !to || from > to) return 0;
  return (to.getFullYear()-from.getFullYear())*12 + to.getMonth()-from.getMonth()+1;
}

function getProfitAndLoss(transactions: Transaction[], recurringLoans: RecurringLoan[], period?: PnlPeriod): ProfitAndLoss {
  const inPeriod = (date: string) => {
    if (!period) return true;
    const recordDate = localDate(date), start = localDate(period.start), end = localDate(period.end);
    return Boolean(recordDate && start && end && recordDate >= start && recordDate <= end);
  };
  const includedTransactions = transactions.filter(item => inPeriod(item.date));
  const income = includedTransactions.filter(item => item.kind === "income").reduce((sum, item) => sum + item.amount, 0);
  const expenses = includedTransactions.filter(item => item.kind === "expense");
  const oneOffExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const recurringExpenses = recurringLoans.reduce((sum, item) => sum + item.amount, 0) * (period ? countCalendarMonths(period.start, period.end) : 1);
  const maintenance = expenses.filter(item => /maintenance|repair|plumbing|electric|gas|decorating/i.test(item.category)).reduce((sum, item) => sum + item.amount, 0);
  const otherExpenses = oneOffExpenses - maintenance;
  const totalExpenses = oneOffExpenses + recurringExpenses;
  const profit = income - totalExpenses;
  return { income, oneOffExpenses, recurringExpenses, expenses: totalExpenses, profit, margin: income ? (profit / income) * 100 : 0, maintenance, otherExpenses };
}

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    wallet: <><path d="M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6"/><path d="M16 13h2"/></>,
    shield: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    arrow: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
    trend: <><path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/></>,
    building: <><path d="M4 21V3h12v18M16 9h4v12M8 7h4M8 11h4M8 15h4M2 21h20"/></>,
    receipt: <><path d="M6 2h12v20l-3-2-3 2-3-2-3 2V2Z"/><path d="M9 7h6M9 11h6M9 15h3"/></>,
    tool: <><path d="M14.7 6.3a4 4 0 0 0-5-5L11 4 8 7 5.3 5.7a4 4 0 0 0 5 5L4 17l3 3 6.3-6.3a4 4 0 0 0 5-5L16 10l-3-3 1.7-.7Z"/></>,
    bank: <><path d="m3 10 9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/></>,
    pound: <><circle cx="12" cy="12" r="9"/><path d="M14.5 8.5c-.5-1-1.3-1.5-2.5-1.5-1.7 0-3 1.3-3 3v2c0 2-1 3-2 4h9M7 12h6"/></>,
    report: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v8Z"/><path d="M8 9h8M8 13h5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    contact: <><circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M22 11h-6"/></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
    chevron: <path d="m9 18 6-6-6-6"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function Status({ label }: { label: string }) {
  const cls = label === "Active" || label === "Paid" ? "good" : label.includes("soon") || label === "Due" ? "warn" : "bad";
  return <span className={`status ${cls}`}><span />{label}</span>;
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("Dashboard");
  const [entry,setEntry]=useState<"login"|"welcoming"|"dashboard">("login");
  const [authState,setAuthState]=useState<"checking"|"ready"|"signed-out"|"setup">("checking");
  const [signInMessage,setSignInMessage]=useState("");
  const [dark, setDark] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [properties, setProperties] = useState(propertiesSeed);
  const [tenancies, setTenancies] = useState(tenanciesSeed);
  const [transactions, setTransactions] = useState(transactionsSeed);
  const [recurringLoans,setRecurringLoans]=useState(recurringLoansSeed);
  const [mortgages,setMortgages]=useState(mortgagesSeed);
  const [contractors,setContractors]=useState(contractorsSeed);
  const [documents,setDocuments]=useState(documentsSeed);
  const [financialModels,setFinancialModels]=useState(financialModelsSeed);
  const [pnlPeriod,setPnlPeriod]=useState<PnlPeriod>(()=>taxYearPeriod(0));
  const [compliance, setCompliance] = useState(complianceSeed);
  const [valuations, setValuations] = useState(valuationsSeed);
  const [maintenanceIssues,setMaintenanceIssues]=useState(maintenanceSeed);
  const [modal, setModal] = useState<"property" | "expense" | "loan" | "tenancy" | "payment" | "account" | "import" | "archiveProperty" | "mortgage" | "contractor" | "document" | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property|null>(null);
  const [propertyDetailId, setPropertyDetailId] = useState<number|null>(null);
  const [propertySection, setPropertySection] = useState<PropertySection>("Edit");
  const [query, setQuery] = useState("");
  const [portfolio, setPortfolio] = useState("Omkar Properties Ltd");
  const [account, setAccount] = useState({ name: "Alex Morgan", email: "", role: "Portfolio owner" });
  const [sync, setSync] = useState<"loading"|"saved"|"saving"|"error">("loading");
  const [audit, setAudit] = useState<Audit[]>([]);
  const [importPreview, setImportPreview] = useState<ImportPreview|null>(null);
  const hydratedPortfolio = useRef("");

  useEffect(() => {
    let live = true;
    const reason = new URLSearchParams(window.location.search).get("signin");
    const messages: Record<string,string> = {
      cancelled: "Google sign-in was cancelled. Please try again.",
      "not-allowed": "This Google account is not allowed to access PropertyOS.",
      failed: "Google could not complete the sign-in. Please try again.",
      setup: "Google login needs one final setup step. See the note below.",
    };
    if (reason && reason !== "success") setSignInMessage(messages[reason] || "Google sign-in could not be completed.");
    const timeout = window.setTimeout(() => live && setAuthState("signed-out"), 5000);
    fetch("/api/auth/google/session", { cache:"no-store" })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(result => {
        window.clearTimeout(timeout);
        if (!live) return;
        if (result.user) {
          setAuthState("ready");
          setEntry("welcoming");
          window.setTimeout(() => { if (live) setEntry("dashboard"); }, 1500);
        } else setAuthState(result.configured ? "signed-out" : "setup");
      })
      .catch(() => { window.clearTimeout(timeout); live && setAuthState("signed-out"); });
    return () => { live = false; window.clearTimeout(timeout); };
  }, []);

  function localKey(name = portfolio) {
    return `propertyos:portfolio:${name}`;
  }

  function cacheState(data: {properties:Property[];tenancies:Tenancy[];transactions:Transaction[];recurringLoans:RecurringLoan[];mortgages:Mortgage[];contractors:Contractor[];documents:StoredDocument[];financialModels:FinancialModel[];compliance:Compliance[];valuations:Valuation[];maintenanceIssues:MaintenanceIssue[];account:typeof account;audit:Audit[]}) {
    try { localStorage.setItem(localKey(), JSON.stringify({ ...data, cachedAt: new Date().toISOString() })) } catch {}
  }

  useEffect(() => {
    if (authState !== "ready") return;
    let live = true;
    hydratedPortfolio.current = "";
    fetch(`/api/state?portfolio=${encodeURIComponent(portfolio)}&t=${Date.now()}`, { cache: "no-store" })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(result => {
        if (!live) return;
        let nextProperties = propertiesSeed, nextTenancies = tenanciesSeed, nextTransactions = transactionsSeed, nextRecurringLoans=recurringLoansSeed, nextMortgages=mortgagesSeed, nextContractors=contractorsSeed, nextDocuments=documentsSeed, nextFinancialModels=financialModelsSeed, nextCompliance = complianceSeed, nextValuations = valuationsSeed, nextMaintenanceIssues=maintenanceSeed;
        let nextAudit: Audit[] = [], nextAccount = { name: result.user.name, email: result.user.email === "owner@propertyos.local" ? "" : result.user.email, role: "Portfolio owner" };
        if (result.data) {
          nextProperties = result.data.properties ?? propertiesSeed;
          nextTenancies = result.data.tenancies ?? tenanciesSeed;
          nextTransactions = result.data.transactions ?? transactionsSeed;
          nextRecurringLoans=result.data.recurringLoans ?? recurringLoansSeed;
          nextMortgages=result.data.mortgages ?? mortgagesSeed;
          nextContractors=result.data.contractors ?? contractorsSeed;
          nextDocuments=result.data.documents ?? documentsSeed;
          nextFinancialModels=Array.isArray(result.data.financialModels) && result.data.financialModels.length ? result.data.financialModels : financialModelsSeed;
          nextCompliance = result.data.compliance ?? complianceSeed;
          nextValuations = result.data.valuations ?? [];
          nextMaintenanceIssues=result.data.maintenanceIssues ?? [];
          nextAudit = result.data.audit ?? [];
          nextAccount = result.data.account ?? nextAccount;
        } else {
          try {
            const cached = JSON.parse(localStorage.getItem(localKey()) || "null");
            if (cached) {
              nextProperties = cached.properties ?? nextProperties; nextTenancies = cached.tenancies ?? nextTenancies;
              nextTransactions = cached.transactions ?? nextTransactions; nextAudit = cached.audit ?? nextAudit;
              nextRecurringLoans=cached.recurringLoans ?? nextRecurringLoans;
              nextMortgages=cached.mortgages ?? nextMortgages; nextContractors=cached.contractors ?? nextContractors; nextDocuments=cached.documents ?? nextDocuments;
              nextFinancialModels=Array.isArray(cached.financialModels) && cached.financialModels.length ? cached.financialModels : nextFinancialModels;
              nextCompliance = cached.compliance ?? nextCompliance;
              nextValuations = cached.valuations ?? nextValuations;
              nextMaintenanceIssues=cached.maintenanceIssues ?? nextMaintenanceIssues;
              nextAccount = cached.account ?? nextAccount;
            }
          } catch {}
        }
        setProperties(nextProperties); setTenancies(nextTenancies); setTransactions(nextTransactions); setRecurringLoans(nextRecurringLoans); setMortgages(nextMortgages); setContractors(nextContractors); setDocuments(nextDocuments); setFinancialModels(nextFinancialModels); setCompliance(nextCompliance); setValuations(nextValuations); setMaintenanceIssues(nextMaintenanceIssues);
        setAudit(nextAudit); setAccount(nextAccount);
        cacheState({ properties: nextProperties, tenancies: nextTenancies, transactions: nextTransactions, recurringLoans:nextRecurringLoans, mortgages:nextMortgages, contractors:nextContractors, documents:nextDocuments, financialModels:nextFinancialModels, compliance: nextCompliance, valuations: nextValuations, maintenanceIssues:nextMaintenanceIssues, account: nextAccount, audit: nextAudit });
        hydratedPortfolio.current = portfolio;
        setSync("saved");
        if (!result.data) {
          void persist({ properties: nextProperties, tenancies: nextTenancies, transactions: nextTransactions, recurringLoans:nextRecurringLoans, mortgages:nextMortgages, contractors:nextContractors, documents:nextDocuments, financialModels:nextFinancialModels, compliance: nextCompliance, valuations: nextValuations, maintenanceIssues:nextMaintenanceIssues, account: nextAccount, audit: nextAudit });
        }
      }).catch(()=>live&&setSync("error"));
    return () => { live = false };
  }, [portfolio, authState]);

  async function persist(next?: {properties?:Property[];tenancies?:Tenancy[];transactions?:Transaction[];recurringLoans?:RecurringLoan[];mortgages?:Mortgage[];contractors?:Contractor[];documents?:StoredDocument[];financialModels?:FinancialModel[];compliance?:Compliance[];valuations?:Valuation[];maintenanceIssues?:MaintenanceIssue[];account?:typeof account;audit?:Audit[]}) {
    const snapshot = {
      properties: next?.properties ?? properties, tenancies: next?.tenancies ?? tenancies,
      transactions: next?.transactions ?? transactions, compliance: next?.compliance ?? compliance,
      recurringLoans:next?.recurringLoans ?? recurringLoans,
      mortgages:next?.mortgages ?? mortgages, contractors:next?.contractors ?? contractors, documents:next?.documents ?? documents,
      financialModels:next?.financialModels ?? financialModels,
      valuations: next?.valuations ?? valuations,
      maintenanceIssues:next?.maintenanceIssues ?? maintenanceIssues,
      account: next?.account ?? account, audit: next?.audit ?? audit,
    };
    cacheState(snapshot);
    setSync("saving");
    try {
      const response = await fetch("/api/state", { method:"POST", cache:"no-store", keepalive:true, headers:{"content-type":"application/json"}, body:JSON.stringify({ portfolio, data:snapshot })});
      if (!response.ok) throw new Error();
      const saved = await response.json();
      if (!saved.ok || saved.counts?.properties !== snapshot.properties.length ||
          saved.counts?.tenancies !== snapshot.tenancies.length ||
          saved.counts?.transactions !== snapshot.transactions.length) throw new Error();
      setSync("saved");
    } catch { setSync("error") }
  }

  useEffect(() => {
    if (authState !== "ready") return;
    if (hydratedPortfolio.current !== portfolio) return;
    const timer = window.setTimeout(() => { void persist() }, 900);
    return () => window.clearTimeout(timer);
  }, [properties, tenancies, transactions, recurringLoans, mortgages, contractors, documents, financialModels, compliance, valuations, maintenanceIssues, account, audit, portfolio, authState]);

  const activeProperties = properties.filter(item => !item.archived);
  const detailProperty = properties.find(item => item.id === propertyDetailId) ?? null;
  const activePropertyNames = new Set(activeProperties.map(item => item.name));
  const activeTenancies = tenancies.filter(item => activePropertyNames.has(item.property));
  const totalRevenue = activeProperties.reduce((sum, item) => sum + item.rent, 0);
  const outstanding = activeTenancies.filter(t => t.status !== "Paid").reduce((sum, item) => sum + item.rent, 0);
  const pendingCompliance = compliance.filter(c => c.status !== "Active").length;
  const loanCommitment=recurringLoans.reduce((sum,loan)=>sum+loan.amount,0);
  const runningBalance = transactions.reduce((sum, t) => sum + (t.kind === "income" ? t.amount : -t.amount), 0)-loanCommitment;
  const expenseTotal = transactions.filter(t => t.kind === "expense").reduce((s, t) => s + t.amount, 0)+loanCommitment;
  const profitAndLoss = getProfitAndLoss(transactions, recurringLoans, pnlPeriod);
  const filteredTenancies = activeTenancies.filter(t => `${t.tenant} ${t.email||""} ${t.phone||""} ${t.property} ${t.unit}`.toLowerCase().includes(query.toLowerCase()));

  const titleCopy: Record<Tab, [string, string]> = {
    Dashboard: [`Good morning, ${account.name.split(" ")[0] || "there"}`, "Here’s what’s happening across your portfolio."],
    Properties: ["Your properties", `${activeProperties.length} active properties · ${activeProperties.reduce((s,p)=>s+p.units,0)} total units`],
    Tenancies: ["Tenancies", "Manage occupancy, rent and upcoming due dates."],
    Accounting: ["Accounting", "Track every pound across your portfolio."],
    "Rent Collection": ["Rent collection", "Review expected rent, record payments and chase anything outstanding."],
    "Financial Modelling": ["Financial modelling", "Test acquisitions, five-year forecasts and downside scenarios before you commit."],
    "Profit & Loss": ["Profit & loss", "See income, costs and portfolio profit in one place."],
    Compliance: ["Compliance centre", "Stay ahead of certificates, licences and renewals."],
    Maintenance: ["Maintenance", "Triage repairs, track contractors and keep tenants updated."],
    Income: ["Income", "Track rent, deposits and other portfolio income."],
    Expenses: ["Expenses", "Review costs, suppliers and allowable expenses."],
    Banking: ["Banking", "Reconcile portfolio accounts and unmatched transactions."],
    Mortgages: ["Mortgages", "Monitor lending, rates and refinance dates."],
    Reports: ["Reports", "Understand portfolio performance at a glance."],
    Communications: ["Communications", "Keep tenant and contractor conversations together."],
    Events: ["Events", "Your key tenancy, inspection and renewal dates."],
    Contacts: ["Contacts", "Tenants, contractors, agents and professional advisers."],
    Files: ["Files", "Securely organise documents across your portfolio."],
    "Data & privacy": ["Data & privacy", "Owner controls for backups, audit history and records retention."],
  };

  function addProperty(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const units = Number(f.get("units"));
    const next = [...properties, { id: Date.now(), name: String(f.get("name")), address: String(f.get("address")), type: String(f.get("type")), units, occupied: 0, value: Number(f.get("value")), rent: Number(f.get("rent")) }];
    setProperties(next); void persist({properties:next});
    setModal(null); setTab("Properties");
  }
  function addExpense(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next: Transaction[] = [{ id: Date.now(), date: new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}), description: String(f.get("description")), category: String(f.get("category")), property: String(f.get("property")), amount: Number(f.get("amount")), kind: "expense" }, ...transactions];
    setTransactions(next); void persist({transactions:next});
    setModal(null); setTab("Expenses");
  }
  function addRecurringLoan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    const next=[...recurringLoans,{id:Date.now(),supplier:String(f.get("supplier")).trim(),property:String(f.get("property")),amount:Number(f.get("amount"))||0,frequency:"Monthly" as const,nextPayment:String(f.get("nextPayment")),reference:String(f.get("reference")).trim(),category:String(f.get("category"))}];
    setRecurringLoans(next);void persist({recurringLoans:next});setModal(null);setTab("Expenses");
  }
  function addPayment(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), id = Number(f.get("tenant"));
    const tenant = tenancies.find(t => t.id === id)!;
    const nextTenancies = tenancies.map(t => t.id === id ? { ...t, status: "Paid" as const } : t);
    const paymentDate = localDate(String(f.get("date"))) ?? new Date();
    const nextTransactions: Transaction[] = [{ id: Date.now(), date: paymentDate.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}), description: `Rent — ${tenant.tenant}`, category: "Rent", property: tenant.property, amount: Number(f.get("amount")), kind: "income" }, ...transactions];
    setTenancies(nextTenancies); setTransactions(nextTransactions); void persist({tenancies:nextTenancies,transactions:nextTransactions});
    setModal(null);
  }
  function updateCollectionStatus(tenant: Tenancy, month: string, received: boolean) {
    const due = dueDateForMonth(month, tenant.dueDay);
    const nextStatus: Tenancy["status"] = received ? "Paid" : (due < new Date() ? "Overdue" : "Due");
    const nextTenancies = tenancies.map(t => t.id === tenant.id ? { ...t, status: nextStatus, nextDue: due.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}) } : t);
    let nextTransactions = transactions;
    if (received) {
      const alreadyRecorded = transactions.some(t => t.kind === "income" && t.description === `Rent — ${tenant.tenant}` && localDate(t.date)?.getFullYear() === due.getFullYear() && localDate(t.date)?.getMonth() === due.getMonth());
      if (!alreadyRecorded) nextTransactions = [{id:Date.now(),date:due.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}),description:`Rent — ${tenant.tenant}`,category:"Rent",property:tenant.property,amount:tenant.rent,kind:"income"},...transactions];
    }
    setTenancies(nextTenancies);setTransactions(nextTransactions);void persist({tenancies:nextTenancies,transactions:nextTransactions});
  }
  function addTenancy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const tenant = String(f.get("tenant")).trim();
    const property = String(f.get("property"));
    const start = String(f.get("startDate"));
    const nextTenancy: Tenancy = {
      id: Date.now(), tenant, initials: tenant.split(/\s+/).map(word=>word[0]).join("").slice(0,2).toUpperCase(),
      email: String(f.get("email")).trim(), phone: String(f.get("phone")).trim(), property,
      unit: String(f.get("unit")).trim(), rent: Number(f.get("rent")) || 0, dueDay: Number(f.get("dueDay")) || 1,
      status: "Due", nextDue: start ? new Date(start+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}) : "",
      startDate: start ? new Date(start+"T12:00:00").toLocaleDateString("en-GB") : "",
      expiryDate: String(f.get("expiryDate")) ? new Date(String(f.get("expiryDate"))+"T12:00:00").toLocaleDateString("en-GB") : "",
    };
    const nextTenancies = [...tenancies, nextTenancy];
    const nextProperties = properties.map(item => item.name === property ? { ...item, occupied: Math.min(item.units, item.occupied + 1) } : item);
    setTenancies(nextTenancies); setProperties(nextProperties);
    void persist({ tenancies: nextTenancies, properties: nextProperties });
    setModal("payment");
  }
  function tenancyOccupancy(nextTenancies: Tenancy[]) {
    return properties.map(property => ({ ...property, occupied: Math.min(property.units, nextTenancies.filter(t => t.property === property.name).length) }));
  }
  function saveTenancy(updated: Tenancy) {
    const nextTenancies = tenancies.map(item => item.id === updated.id ? { ...updated, initials: updated.tenant.split(/\s+/).map(word=>word[0]).join("").slice(0,2).toUpperCase() } : item);
    const nextProperties = tenancyOccupancy(nextTenancies);
    setTenancies(nextTenancies); setProperties(nextProperties);
    void persist({ tenancies: nextTenancies, properties: nextProperties });
  }
  function deleteTenancies(ids: number[]) {
    const deleting = new Set(ids);
    const nextTenancies = tenancies.filter(item => !deleting.has(item.id));
    const nextProperties = tenancyOccupancy(nextTenancies);
    setTenancies(nextTenancies); setProperties(nextProperties);
    void persist({ tenancies: nextTenancies, properties: nextProperties });
  }
  function archiveProperty(){
    if(!selectedProperty)return;
    const nextProperties=properties.map(p=>p.id===selectedProperty.id?{...p,archived:true}:p);
    const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Property archived",detail:`${selectedProperty.name} removed from the active portfolio`},...audit];
    setProperties(nextProperties);setAudit(nextAudit);
    void persist({properties:nextProperties,audit:nextAudit});
    setSelectedProperty(null);setModal(null);
  }
  function restoreProperty(property:Property){
    const nextProperties=properties.map(p=>p.id===property.id?{...p,archived:false}:p);
    const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Property restored",detail:`${property.name} returned to the active portfolio`},...audit];
    setProperties(nextProperties);setAudit(nextAudit);void persist({properties:nextProperties,audit:nextAudit});
  }
  function savePropertyDetails(updated:Property){
    const current=properties.find(p=>p.id===updated.id);
    if(!current)return;
    const renamed=current.name!==updated.name;
    const nextProperties=properties.map(p=>p.id===updated.id?updated:p);
    const nextTenancies=renamed?tenancies.map(t=>t.property===current.name?{...t,property:updated.name}:t):tenancies;
    const nextTransactions=renamed?transactions.map(t=>t.property===current.name?{...t,property:updated.name}:t):transactions;
    const nextCompliance=renamed?compliance.map(c=>c.property===current.name?{...c,property:updated.name}:c):compliance;
    const nextValuations=renamed?valuations.map(v=>v.property===current.name?{...v,property:updated.name,unit:v.unit===current.name?updated.name:v.unit}:v):valuations;
    const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Property updated",detail:`${updated.name} details saved`},...audit];
    setProperties(nextProperties);setTenancies(nextTenancies);setTransactions(nextTransactions);setCompliance(nextCompliance);setValuations(nextValuations);setAudit(nextAudit);
    void persist({properties:nextProperties,tenancies:nextTenancies,transactions:nextTransactions,compliance:nextCompliance,valuations:nextValuations,audit:nextAudit});
  }
  function addPropertyTenancy(tenancy:Tenancy){
    const next=[...tenancies,tenancy];setTenancies(next);void persist({tenancies:next});
  }
  function addPropertyValuation(valuation:Valuation){
    const next=[valuation,...valuations];setValuations(next);
    const nextProperties=properties.map(p=>p.name===valuation.property?{...p,value:valuation.amount}:p);setProperties(nextProperties);
    void persist({valuations:next,properties:nextProperties});
  }
  function addMaintenanceIssue(issue:MaintenanceIssue){
    const next=[issue,...maintenanceIssues];setMaintenanceIssues(next);void persist({maintenanceIssues:next});
  }
  function updateMaintenanceIssue(issue:MaintenanceIssue){
    const next=maintenanceIssues.map(item=>item.id===issue.id?issue:item);setMaintenanceIssues(next);void persist({maintenanceIssues:next});
  }
  function addMortgage(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget);const today=new Date().toISOString().slice(0,10);
    const fixed=String(f.get("fixedRateEnd"));const refinance=String(f.get("refinanceDate"));
    const reviewDeadline=new Date(Date.now()+180*86400000), refinanceOn=localDate(refinance), fixedOn=localDate(fixed);
    const status:Mortgage["status"]=refinanceOn&&refinanceOn<reviewDeadline?"Refinance due":fixedOn&&fixedOn<reviewDeadline?"Fixed rate ending":"Current";
    const next=[...mortgages,{id:Date.now(),property:String(f.get("property")),lender:String(f.get("lender")).trim(),accountNumber:String(f.get("accountNumber")).trim(),originalBalance:Number(f.get("originalBalance"))||0,currentBalance:Number(f.get("currentBalance"))||0,interestRate:Number(f.get("interestRate"))||0,payment:Number(f.get("payment"))||0,paymentType:String(f.get("paymentType")) as Mortgage["paymentType"],fixedRateEnd:fixed,ercEnd:String(f.get("ercEnd")),ercPercent:Number(f.get("ercPercent"))||0,refinanceDate:refinance||today,notes:String(f.get("notes")).trim(),status}];
    const nextAudit=[{id:Date.now()+1,date:new Date().toLocaleString("en-GB"),action:"Mortgage added",detail:`${String(f.get("lender"))} lending against ${String(f.get("property"))}`},...audit];
    setMortgages(next);setAudit(nextAudit);void persist({mortgages:next,audit:nextAudit});setModal(null);setTab("Mortgages");
  }
  function addContractor(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget);const next=[...contractors,{id:Date.now(),name:String(f.get("name")).trim(),company:String(f.get("company")).trim(),trade:String(f.get("trade")) as Contractor["trade"],email:String(f.get("email")).trim(),phone:String(f.get("phone")).trim(),gasSafe:String(f.get("gasSafe")).trim(),electricalScheme:String(f.get("electricalScheme")).trim(),approved:f.get("approved")==="on",coverage:String(f.get("coverage")).trim(),notes:String(f.get("notes")).trim()}];
    setContractors(next);void persist({contractors:next});setModal(null);setTab("Contacts");
  }
  function addDocument(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget);const file=f.get("file") as File;
    if(!file?.name)return;
    if(file.size>500000){window.alert("For now, upload files under 500 KB. Larger documents will be supported when the dedicated file store is enabled.");return}
    const reader=new FileReader();reader.onload=()=>{const next=[{id:Date.now(),name:file.name,kind:String(f.get("kind")) as StoredDocument["kind"],property:String(f.get("property")),unit:String(f.get("unit")).trim(),tenancy:String(f.get("tenancy")).trim(),addedAt:new Date().toLocaleDateString("en-GB"),expires:String(f.get("expires")),size:file.size,dataUrl:String(reader.result||""),retention:String(f.get("retention")) as StoredDocument["retention"]},...documents];const nextAudit=[{id:Date.now()+1,date:new Date().toLocaleString("en-GB"),action:"Document uploaded",detail:`${file.name} linked to ${String(f.get("property"))}`},...audit];setDocuments(next);setAudit(nextAudit);void persist({documents:next,audit:nextAudit});setModal(null);setTab("Files")};reader.readAsDataURL(file);
  }
  function deleteDocument(id:number){const item=documents.find(x=>x.id===id);const next=documents.filter(x=>x.id!==id);const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Document deleted",detail:item?.name||"Document removed"},...audit];setDocuments(next);setAudit(nextAudit);void persist({documents:next,audit:nextAudit})}
  function updateTransaction(id:number,patch:Partial<Transaction>){const next=transactions.map(item=>item.id===id?{...item,...patch}:item);setTransactions(next);void persist({transactions:next})}
  function deleteTransaction(id:number){const item=transactions.find(t=>t.id===id);const next=transactions.filter(t=>t.id!==id);const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Expense deleted",detail:item?.description||"Ledger entry removed"},...audit];setTransactions(next);setAudit(nextAudit);void persist({transactions:next,audit:nextAudit})}
  function restoreBackup(){const raw=window.prompt("Paste a PropertyOS backup file here to restore it. This replaces the current portfolio after confirmation.");if(!raw)return;try{const backup=JSON.parse(raw);if(!backup.properties||!window.confirm("Restore this backup? Your current portfolio will be replaced."))return;setProperties(backup.properties);setTenancies(backup.tenancies||[]);setTransactions(backup.transactions||[]);setRecurringLoans(backup.recurringLoans||[]);setMortgages(backup.mortgages||[]);setContractors(backup.contractors||[]);setDocuments(backup.documents||[]);setCompliance(backup.compliance||[]);setValuations(backup.valuations||[]);setMaintenanceIssues(backup.maintenanceIssues||[]);setFinancialModels(backup.financialModels||[]);const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Backup restored",detail:"Portfolio state restored by owner"},...(backup.audit||[])];setAudit(nextAudit);void persist({...backup,audit:nextAudit});window.alert("Backup restored.")}catch{window.alert("That backup could not be read. Please choose a PropertyOS backup JSON file.")}}
  useEffect(()=>{
    if(hydratedPortfolio.current!==portfolio)return;
    let live=true;
    const importRequests=()=>fetch("https://propertyos-tenant-repairs.abheemh.chatgpt.site/api/submissions?key=b9efc7c3770bc5f2c076a1dee8180e45877ece296fe2d58c",{cache:"no-store",credentials:"omit"}).then(r=>r.ok?r.json():Promise.reject()).then(result=>{
      if(!live||!Array.isArray(result.submissions))return;
      setMaintenanceIssues(current=>{
        const known=new Set(current.map(item=>item.sourceId).filter(Boolean));
        const incoming:MaintenanceIssue[]=result.submissions.filter((item:{id:number})=>!known.has(item.id)).map((item:{id:number;property:string;unit:string;tenant:string;email:string;phone:string;category:string;title:string;description:string;priority:string;access_permission:string;access_times:string;submitted_at:string})=>({
          id:900000000+item.id,sourceId:item.id,property:item.property,unit:item.unit,tenant:item.tenant,email:item.email,phone:item.phone,category:item.category,title:item.title,description:item.description,
          priority:(["Urgent","High","Routine"].includes(item.priority)?item.priority:"Routine") as MaintenanceIssue["priority"],status:"New",reported:`Tenant form · ${new Date(item.submitted_at+"Z").toLocaleString("en-GB")}`,access:item.access_permission,accessTimes:item.access_times,
        }));
        return incoming.length?[...incoming,...current]:current;
      });
    }).catch(()=>{});
    importRequests();const timer=window.setInterval(importRequests,60000);
    return()=>{live=false;window.clearInterval(timer)}
  },[portfolio,sync]);

  const nav: [Tab, string, boolean?][] = [
    ["Dashboard","grid"],["Properties","home",true],["Tenancies","users"],["Maintenance","tool"],
    ["Income","plus",true],["Expenses","receipt",true],["Banking","bank",true],["Mortgages","pound"],
    ["Reports","report",true],["Financial Modelling","trend"],["Communications","message",true],["Events","calendar",true],
    ["Contacts","contact"],["Files","file",true],["Data & privacy","shield"],
  ];
  function saveAccount(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); const f=new FormData(e.currentTarget);
    const next={name:String(f.get("name")),email:String(f.get("email")),role:String(f.get("role"))};
    setAccount(next); void persist({account:next}); setModal(null);
  }
  function csvRows(text:string){
    const rows:string[][]=[]; let row:string[]=[],cell="",quoted=false;
    for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
      if(c==='"'&&quoted&&n==='"'){cell+='"';i++}
      else if(c==='"'){quoted=!quoted}
      else if(c===","&&!quoted){row.push(cell.trim());cell=""}
      else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell=""}
      else cell+=c;
    }
    row.push(cell.trim());if(row.some(Boolean))rows.push(row);return rows;
  }
  function normaliseMoney(value:string){return Number((value||"").replace(/[£,$\s]/g,"").replace(/[()]/g,m=>m==="("? "-":""))||0}
  function canonicalPortfolio(value:string){
    return value.toLowerCase().replace(/\b(ltd|limited)\b/g,"limited").replace(/[^a-z0-9]+/g," ").trim();
  }
  function prepareImport(file:File){
    const reader=new FileReader();
    reader.onload=()=>{
      try{
        const rows=csvRows(String(reader.result||"")); if(rows.length<2)throw new Error();
        const normal=(value:string)=>value.toLowerCase().replace(/[^a-z0-9]/g,"");
        const headerIndex=rows.findIndex(r=>{
          const h=r.map(normal);
          return (h.includes("propertyname")||h.includes("property")) &&
            (h.includes("propertyid")||h.includes("streetaddress")||h.includes("postcode"));
        });
        if(headerIndex<0)throw new Error();
        const headers=rows[headerIndex].map(normal);
        const pick=(r:string[],aliases:string[])=>{const i=headers.findIndex(h=>aliases.includes(h));return i>=0?r[i]||"":""};
        const props:Property[]=[],tens:Tenancy[]=[],txs:Transaction[]=[];let skipped=0;
        const dataRows=rows.slice(headerIndex+1).filter(r=>r.some(Boolean));
        const ownerAliases=["owners","owner","portfolio","company","legalowner"];
        const hasOwnerColumn=headers.some(h=>ownerAliases.includes(h));
        const selectedOwner=canonicalPortfolio(portfolio);
        const matchingOwnerRows=hasOwnerColumn ? dataRows.filter(r=>canonicalPortfolio(pick(r,ownerAliases))===selectedOwner) : dataRows;
        const scopedRows=hasOwnerColumn ? matchingOwnerRows : dataRows;
        const seenProperties=new Set<string>();
        scopedRows.forEach((r,idx)=>{
          const property=pick(r,["property","propertyname","building","address1","streetaddress"]);
          const street=pick(r,["streetaddress","addressline1","address1"]);
          const city=pick(r,["citytown","city","town"]);
          const postcode=pick(r,["postcode","postalcode"]);
          const fullAddress=pick(r,["fulladdress","propertyaddress","address"]);
          const addressParts=(fullAddress ? [fullAddress,city,postcode] : [street,city,postcode]).map(x=>x.trim()).filter(Boolean);
          const address=[...new Set(addressParts.map((x,i)=>i?x.replace(/^,\s*/,""):x))].join(", ");
          const tenant=pick(r,["tenant","tenantname","contactname"]);
          const description=pick(r,["description","transactiondescription","narrative","details"]);
          const amount=normaliseMoney(pick(r,["amount","value","grossamount","rentamount","monthlyrent"]));
          const type=pick(r,["type","transactiontype","propertytype","category"]).toLowerCase();
          const date=pick(r,["date","transactiondate","duedate"])||new Date().toLocaleDateString("en-GB");
          if(property&&(address||headers.includes("propertyname"))&&!description&&!tenant){
            const sourceId=pick(r,["propertyid","id"]);
            const key=(sourceId||`${property}|${address}`).toLowerCase();
            if(seenProperties.has(key)){skipped++;return}
            seenProperties.add(key);
            const occupancy=pick(r,["unitoccupancy","occupancy","status"]).toLowerCase();
            props.push({id:Date.now()+idx,name:property,address:address||property,type:pick(r,["propertytype","type"])||"Residential",units:Number(pick(r,["units","numberofunits","bedrooms"]))||1,occupied:occupancy==="occupied"?1:Number(pick(r,["occupied","occupiedunits"]))||0,value:normaliseMoney(pick(r,["propertyvalue","valuation","value"])),rent:amount});
          }else if(tenant&&property){
            const names=tenant.split(/\s+/);tens.push({id:Date.now()+idx,tenant,initials:names.map(n=>n[0]).join("").slice(0,2).toUpperCase(),property,unit:pick(r,["unit","room","unitname"])||"Whole property",rent:amount,dueDay:Number(pick(r,["dueday","rentdueday"]))||1,status:"Due",nextDue:date});
          }else if(description&&amount){
            txs.push({id:Date.now()+idx,date,description,category:pick(r,["category","nominalcategory"])|| (type.includes("rent")?"Rent":"Other"),property:property||"Unallocated",amount:Math.abs(amount),kind:type.includes("expense")||type.includes("payment")||amount<0?"expense":"income"});
          }else skipped++;
        });
        if(hasOwnerColumn) skipped += dataRows.length-scopedRows.length;
        const note=hasOwnerColumn
          ? matchingOwnerRows.length
            ? `Only rows owned by ${portfolio} will be imported.`
            : `No rows in this file match ${portfolio}. Select the matching portfolio and upload the file again.`
          : `Rows will be imported into ${portfolio}.`;
        setImportPreview({fileName:file.name,properties:props,tenancies:tens,transactions:txs,skipped,note});
      }catch{setImportPreview({fileName:file.name,properties:[],tenancies:[],transactions:[],skipped:-1})}
    };reader.readAsText(file);
  }
  function commitImport(){
    if(!importPreview)return;
    const propKeys=new Set(properties.map(p=>`${p.name}|${p.address}`.toLowerCase()));
    const tenKeys=new Set(tenancies.map(t=>`${t.tenant}|${t.property}|${t.unit}`.toLowerCase()));
    const txKeys=new Set(transactions.map(t=>`${t.date}|${t.description}|${t.amount}|${t.property}`.toLowerCase()));
    const newP=importPreview.properties.filter(p=>!propKeys.has(`${p.name}|${p.address}`.toLowerCase()));
    const newT=importPreview.tenancies.filter(t=>!tenKeys.has(`${t.tenant}|${t.property}|${t.unit}`.toLowerCase()));
    const newX=importPreview.transactions.filter(t=>!txKeys.has(`${t.date}|${t.description}|${t.amount}|${t.property}`.toLowerCase()));
    const nextP=[...properties,...newP],nextT=[...tenancies,...newT],nextX=[...newX,...transactions];
    const added=newP.length+newT.length+newX.length;
    const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"CSV import",detail:`${importPreview.fileName} imported into ${portfolio}`,count:added},...audit];
    setProperties(nextP);setTenancies(nextT);setTransactions(nextX);setAudit(nextAudit);
    void persist({properties:nextP,tenancies:nextT,transactions:nextX,audit:nextAudit});setModal(null);setImportPreview(null);
  }
  function exportLedger(){
    const esc=(v:unknown)=>`"${String(v??"").replace(/"/g,'""')}"`;
    const rows=[["Date","Type","Description","Category","Property","Amount"],...transactions.map(t=>[t.date,t.kind,t.description,t.category,t.property,t.amount])];
    const blob=new Blob([rows.map(r=>r.map(esc).join(",")).join("\n")],{type:"text/csv;charset=utf-8"});
    const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=`${portfolio.replace(/\W+/g,"-").toLowerCase()}-ledger.csv`;link.click();URL.revokeObjectURL(link.href);
    const nextAudit=[{id:Date.now(),date:new Date().toLocaleString("en-GB"),action:"Ledger export",detail:`Exported ${transactions.length} income and expense records`,count:transactions.length},...audit];setAudit(nextAudit);void persist({audit:nextAudit});
  }
  const actions = <div className="header-actions">
    <span className={`sync-state ${sync}`}>{sync==="loading"?"Loading…":sync==="saving"?"Saving…":sync==="error"?"Save failed":"Saved"}</span>
    <button className="icon-button theme-button" onClick={() => setDark(v => !v)} aria-label="Toggle colour theme"><Icon name={dark ? "sun" : "moon"} /></button>
    <button className="icon-button bell" aria-label={`${maintenanceIssues.filter(i=>i.status==="New").length} pending notifications`} onClick={()=>setTab("Maintenance")}><Icon name="bell" />{maintenanceIssues.some(i=>i.status==="New")&&<b>{maintenanceIssues.filter(i=>i.status==="New").length}</b>}</button>
    <button className="avatar" onClick={()=>setModal("account")} aria-label="Open account">{account.name.split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase()}</button>
  </div>;

  if(authState==="checking")return <LoginExperience welcoming={false} loading onLogin={()=>undefined}/>;
  if(entry!=="dashboard")return <LoginExperience welcoming={entry==="welcoming"} loading={false} message={authState==="setup" ? "Google login needs its saved client details. Please save your PropertyOS Gmail client secret once, then try again." : signInMessage} onLogin={()=>{window.location.assign("/api/auth/google/connect")}}/>;
  return <div className={dark ? "app dark" : "app"}>
    <aside className={mobileNav ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brandmark"><Icon name="building" size={21}/></div><span>Property<span>OS</span></span><button className="mobile-close" onClick={()=>setMobileNav(false)}><Icon name="close"/></button></div>
      <label className="portfolio-switch"><Icon name="wallet" size={17}/><select value={portfolio} onChange={e=>setPortfolio(e.target.value)} aria-label="Select portfolio"><option>Omkar Properties Ltd</option><option>Mayakonda Properties Ltd</option><option>Personal portfolio</option></select><Icon name="chevron" size={14}/></label>
      <button className="sidebar-add" onClick={()=>setModal("property")}><Icon name="plus" size={18}/>ADD</button>
      <button className="sidebar-import" onClick={()=>setModal("import")}><Icon name="file" size={15}/>IMPORT DATA</button>
      <nav>{nav.map(([item,icon,expandable]) => <div className="nav-group" key={item}><button className={tab === item || (item==="Properties"&&tab==="Compliance") ? "active" : ""} onClick={()=>{setTab(item);setMobileNav(false)}}><Icon name={icon}/><span>{item}</span>{item==="Maintenance"&&<b>3</b>}{expandable&&<Icon name="chevron" size={14}/>}</button>{item==="Properties"&&(tab==="Properties"||tab==="Compliance")&&<div className="subnav"><button className={tab==="Properties"?"selected":""} onClick={()=>setTab("Properties")}>Property list</button><button className={tab==="Compliance"?"selected":""} onClick={()=>setTab("Compliance")}>Essentials & compliance <small>{pendingCompliance}</small></button></div>}</div>)}</nav>
      <div className="sidebar-foot">
        <div className="portfolio-card"><span>PORTFOLIO HEALTH</span><div><b>92%</b><small>Excellent</small></div><div className="progress"><i /></div><p>All key tasks are on track</p></div>
        <button className="profile" onClick={()=>setModal("account")}><span className="avatar">{account.name.split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase()}</span><span><b>{account.name}</b><small>{account.role}</small></span><span className="dots">•••</span></button>
      </div>
    </aside>
    {mobileNav && <button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Close navigation" />}
    <main className="main">
      <header><button className="menu" onClick={()=>setMobileNav(true)}><span/><span/><span/></button><div><h1>{titleCopy[tab][0]}</h1><p>{titleCopy[tab][1]}</p></div>{actions}</header>
      {tab === "Dashboard" && <Dashboard properties={activeProperties} tenancies={activeTenancies} totalRevenue={totalRevenue} outstanding={outstanding} pending={pendingCompliance} transactions={transactions} recurringLoans={recurringLoans} compliance={compliance} pnlPeriod={pnlPeriod} setPnlPeriod={setPnlPeriod} setTab={setTab} setModal={setModal} />}
      {tab === "Properties" && <Properties properties={properties} onAdd={()=>setModal("property")} onOpen={p=>{setPropertyDetailId(p.id);setPropertySection("Edit")}} onArchive={p=>{setSelectedProperty(p);setModal("archiveProperty")}} onRestore={restoreProperty} />}
      {tab === "Tenancies" && <Tenancies rows={filteredTenancies} query={query} setQuery={setQuery} onPayment={()=>setModal("payment")} properties={activeProperties} onSave={saveTenancy} onDelete={deleteTenancies} />}
      {tab === "Accounting" && <Accounting transactions={transactions} balance={runningBalance} revenue={transactions.filter(t=>t.kind==="income").reduce((s,t)=>s+t.amount,0)} expenses={expenseTotal} onExpense={()=>setModal("expense")} onPayment={()=>setModal("payment")} onUpdate={updateTransaction} onDelete={deleteTransaction} />}
      {tab === "Rent Collection" && <RentCollection tenancies={activeTenancies} onUpdate={updateCollectionStatus} onRecordPayment={()=>setModal("payment")} />}
      {tab === "Profit & Loss" && <ProfitLossPage pnl={profitAndLoss} period={pnlPeriod} setPeriod={setPnlPeriod} transactions={transactions} recurringLoans={recurringLoans} onIncome={()=>setTab("Income")} onExpenses={()=>setTab("Expenses")} onPayment={()=>setModal("payment")} onExpense={()=>setModal("expense")} />}
      {tab === "Financial Modelling" && <FinancialModelling models={financialModels} properties={activeProperties} onChange={next=>{setFinancialModels(next);void persist({financialModels:next})}} />}
      {tab === "Compliance" && <Compliance rows={compliance} />}
      {tab === "Maintenance" && <Maintenance properties={activeProperties} issues={maintenanceIssues} contractors={contractors} onAdd={addMaintenanceIssue} onUpdate={updateMaintenanceIssue} />}
      {tab === "Income" && <IncomePage tenancies={activeTenancies} onPayment={()=>setModal("payment")} />}
      {tab === "Communications" && <RentReminderCentre portfolio={portfolio} tenancies={activeTenancies} account={account} />}
      {tab === "Expenses" && <ExpensesPage transactions={transactions} recurringLoans={recurringLoans} onMaintenance={()=>setModal("expense")} onLoan={()=>setModal("loan")} onUpdate={updateTransaction} onDelete={deleteTransaction} />}
      {tab === "Reports" && <ReportsPage properties={activeProperties} tenancies={activeTenancies} transactions={transactions} recurringLoans={recurringLoans} compliance={compliance} issues={maintenanceIssues} period={pnlPeriod} setPeriod={setPnlPeriod} />}
      {tab === "Mortgages" && <MortgagesPage mortgages={mortgages} properties={activeProperties} onAdd={()=>setModal("mortgage")} />}
      {tab === "Contacts" && <ContractorsPage contractors={contractors} onAdd={()=>setModal("contractor")} />}
      {tab === "Files" && <DocumentsPage documents={documents} properties={activeProperties} tenancies={activeTenancies} onAdd={()=>setModal("document")} onDelete={deleteDocument} />}
      {tab === "Data & privacy" && <DataPrivacyPage portfolio={portfolio} properties={properties} tenancies={tenancies} transactions={transactions} recurringLoans={recurringLoans} mortgages={mortgages} contractors={contractors} documents={documents} financialModels={financialModels} compliance={compliance} valuations={valuations} maintenanceIssues={maintenanceIssues} audit={audit} onRestore={restoreBackup} />}
      {["Banking","Events"].includes(tab) && <ModulePage tab={tab} onExpense={()=>setModal("expense")} onPayment={()=>setModal("payment")} />}
      {(tab==="Income"||tab==="Expenses")&&<div className="ledger-actions"><button className="btn secondary" onClick={exportLedger}><Icon name="file" size={16}/>Export accountant CSV</button><button className="btn secondary" onClick={()=>setModal("import")}><Icon name="plus" size={16}/>Import Landlord Vision/CSV</button></div>}
    </main>
    {detailProperty && <PropertyWorkspace property={detailProperty} section={propertySection} setSection={setPropertySection} onBack={()=>setPropertyDetailId(null)} onSave={savePropertyDetails} onAddTenancy={addPropertyTenancy} onAddValuation={addPropertyValuation} tenancies={tenancies.filter(t=>t.property===detailProperty.name)} compliance={compliance.filter(c=>c.property===detailProperty.name)} valuations={valuations.filter(v=>v.property===detailProperty.name)} transactions={transactions.filter(t=>t.property===detailProperty.name)} sync={sync}/>}
    {modal && <div className="modal-wrap" onMouseDown={e=>{if(e.currentTarget===e.target)setModal(null)}}>
      <div className="modal">
        <div className="modal-head"><div><span>{modal==="account"?"ACCOUNT SETTINGS":modal==="import"?"SAFE DATA IMPORT":modal==="archiveProperty"?"REMOVE PROPERTY":modal==="mortgage"?"LENDING REGISTER":modal==="contractor"?"APPROVED CONTRACTOR":modal==="document"?"SECURE DOCUMENT VAULT":"NEW RECORD"}</span><h2>{modal === "property" ? "Add a property" : modal === "expense" ? "Log maintenance expense" : modal === "loan" ? "Add repeating payment" : modal === "tenancy" ? "Add tenancy" : modal==="account" ? "Your account" : modal==="import" ? "Import Landlord Vision data" : modal==="archiveProperty" ? "Archive this property?" : modal==="mortgage" ? "Add mortgage or loan" : modal==="contractor" ? "Add approved contractor" : modal==="document" ? "Upload document" : "Record rent payment"}</h2></div><button onClick={()=>{setModal(null);setSelectedProperty(null)}}><Icon name="close"/></button></div>
        {modal === "property" && <form onSubmit={addProperty}><label>Property name<input name="name" required placeholder="e.g. Ashfield House"/></label><label>Full address<input name="address" required placeholder="Street, city, postcode"/></label><div className="field-grid"><label>Property type<select name="type"><option>HMO</option><option>Multi-unit</option><option>Single let</option></select></label><label>Number of units<input name="units" min="1" type="number" required defaultValue="1"/></label></div><div className="field-grid"><label>Property value (£)<input name="value" min="0" type="number" required placeholder="350000"/></label><label>Monthly rent (£)<input name="rent" min="0" type="number" required placeholder="2400"/></label></div><FormButtons onCancel={()=>setModal(null)} label="Add property"/></form>}
        {modal === "expense" && <form onSubmit={addExpense}><label>Maintenance work<input name="description" required placeholder="e.g. Boiler repair or plumbing call-out"/></label><div className="field-grid"><label>Amount (£)<input name="amount" min="1" type="number" required placeholder="150"/></label><label>Category<select name="category"><option>Maintenance</option><option>Repairs</option><option>Plumbing</option><option>Electrical</option><option>Gas</option><option>Decorating</option></select></label></div><label>Property<select name="property">{properties.map(p=><option key={p.id}>{p.name}</option>)}</select></label><FormButtons onCancel={()=>setModal(null)} label="Log maintenance cost"/></form>}
        {modal === "loan" && <form onSubmit={addRecurringLoan}><div className="field-grid"><label>Monthly amount (£)<input name="amount" min="0" step="0.01" type="number" required placeholder="661.85"/></label><label>Next bill date<input name="nextPayment" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></label></div><div className="field-grid"><label>Category<select name="category"><option>Mortgage & Loan</option><option>Residential Mortgage</option><option>Residential Loan Interest</option><option>Non-Residential Loan</option><option>Office Expenses</option></select></label><label>Repeat every<input value="1 Month" readOnly/></label></div><label>Unit / property<select name="property">{properties.map(p=><option key={p.id}>{p.name}</option>)}<option>Portfolio / no property</option></select></label><label>Supplier / lender<input name="supplier" required placeholder="e.g. TMW, Precise or Together Finance"/></label><label>Reference (optional)<input name="reference" placeholder="e.g. loan account or property reference"/></label><FormButtons onCancel={()=>setModal(null)} label="Add repeating payment"/></form>}
        {modal === "mortgage" && <form onSubmit={addMortgage}><label>Property<select name="property" required>{activeProperties.map(p=><option key={p.id}>{p.name}</option>)}</select></label><div className="field-grid"><label>Lender<input name="lender" required placeholder="e.g. The Mortgage Works"/></label><label>Account / reference<input name="accountNumber" required placeholder="Last 4 digits or loan reference"/></label></div><div className="field-grid"><label>Original balance (£)<input name="originalBalance" type="number" min="0" step="0.01" required/></label><label>Current balance (£)<input name="currentBalance" type="number" min="0" step="0.01" required/></label></div><div className="field-grid"><label>Interest rate (%)<input name="interestRate" type="number" min="0" step="0.01" required placeholder="5.09"/></label><label>Monthly payment (£)<input name="payment" type="number" min="0" step="0.01" required/></label></div><div className="field-grid"><label>Payment type<select name="paymentType"><option>Interest only</option><option>Repayment</option></select></label><label>ERC (%)<input name="ercPercent" type="number" min="0" step="0.01" defaultValue="0"/></label></div><div className="field-grid"><label>Fixed rate ends<input name="fixedRateEnd" type="date" required/></label><label>ERC ends<input name="ercEnd" type="date"/></label></div><label>Refinance review date<input name="refinanceDate" type="date" required/></label><label>Notes (optional)<textarea name="notes" placeholder="Product name, broker contact, covenant notes…"/></label><FormButtons onCancel={()=>setModal(null)} label="Save mortgage"/></form>}
        {modal === "contractor" && <form onSubmit={addContractor}><div className="field-grid"><label>Contact name<input name="name" required placeholder="Full name"/></label><label>Company<input name="company" required placeholder="Company name"/></label></div><div className="field-grid"><label>Trade<select name="trade"><option>Plumbing</option><option>Electrical</option><option>Gas</option><option>General</option></select></label><label>Coverage area<input name="coverage" required placeholder="e.g. Nottingham & Derby"/></label></div><div className="field-grid"><label>Email<input name="email" type="email" required/></label><label>Phone<input name="phone" type="tel" required/></label></div><div className="field-grid"><label>Gas Safe number (if relevant)<input name="gasSafe"/></label><label>Electrical scheme (if relevant)<input name="electricalScheme" placeholder="NICEIC / NAPIT"/></label></div><label className="check-label"><input name="approved" type="checkbox" defaultChecked/>Approved for automatic maintenance routing</label><label>Internal notes (optional)<textarea name="notes" placeholder="Rates, availability or insurance notes…"/></label><FormButtons onCancel={()=>setModal(null)} label="Save contractor"/></form>}
        {modal === "document" && <form onSubmit={addDocument}><label>File<input name="file" type="file" required accept=".pdf,image/*,.doc,.docx"/></label><small className="field-help">Files up to 750 KB are stored securely with this portfolio. Larger files will need the dedicated document storage upgrade.</small><div className="field-grid"><label>Document type<select name="kind"><option>Tenancy agreement</option><option>Gas certificate</option><option>Invoice</option><option>Photo</option><option>Contractor quote</option><option>Other</option></select></label><label>Property<select name="property">{activeProperties.map(p=><option key={p.id}>{p.name}</option>)}</select></label></div><div className="field-grid"><label>Unit / room (optional)<input name="unit" placeholder="e.g. Room 2"/></label><label>Tenant (optional)<select name="tenancy"><option value="">Not tenancy-specific</option>{activeTenancies.map(t=><option key={t.id}>{t.tenant}</option>)}</select></label></div><div className="field-grid"><label>Expiry / review date (optional)<input name="expires" type="date"/></label><label>Retention<select name="retention"><option>Keep</option><option>Review</option><option>Delete after tenancy</option></select></label></div><FormButtons onCancel={()=>setModal(null)} label="Store document"/></form>}
        {modal === "tenancy" && <form onSubmit={addTenancy}><label>Tenant name<input name="tenant" required placeholder="Full name" autoFocus/></label><div className="field-grid"><label>Email address<input name="email" type="email" placeholder="tenant@example.com"/></label><label>Phone number<input name="phone" type="tel" placeholder="e.g. 07700 900123"/></label></div><label>Property<select name="property" required>{activeProperties.map(item=><option key={item.id} value={item.name}>{item.name}</option>)}</select></label><div className="field-grid"><label>Unit or room<input name="unit" required placeholder="e.g. Room 1 or Flat 2"/></label><label>Monthly rent (£)<input name="rent" type="number" min="0" required/></label></div><div className="field-grid"><label>Payment due day<input name="dueDay" type="number" min="1" max="31" defaultValue="1" required/></label><label>Start date<input name="startDate" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></label></div><label>Expiry date (optional)<input name="expiryDate" type="date"/></label><FormButtons onCancel={()=>setModal("payment")} label="Add tenancy and record payment"/></form>}
        {modal === "payment" && (activeTenancies.length ? <form onSubmit={addPayment}><label>Tenant<select name="tenant" onChange={e=>{const t=activeTenancies.find(x=>x.id===Number(e.target.value)); const el=e.currentTarget.elements.namedItem("amount") as HTMLInputElement;if(t)el.value=String(t.rent)}}>{activeTenancies.map(t=><option value={t.id} key={t.id}>{t.tenant} — {t.property} · {t.unit}</option>)}</select></label><label>Amount received (£)<input name="amount" min="1" type="number" required defaultValue={activeTenancies[0]?.rent}/></label><label>Payment date<input name="date" type="date" defaultValue={new Date().toISOString().slice(0,10)} required/></label><div className="form-buttons"><button type="button" className="btn secondary" onClick={()=>setModal("tenancy")}><Icon name="plus" size={16}/>Add tenancy</button><button className="btn primary" type="submit">Record payment<Icon name="arrow" size={17}/></button></div></form> : <div className="workspace-empty"><Icon name="users" size={30}/><b>No tenancies yet</b><p>Create the tenancy first, then you can record the rent payment immediately.</p><div className="form-buttons"><button className="btn secondary" onClick={()=>setModal(null)}>Cancel</button><button className="btn primary" onClick={()=>setModal("tenancy")}><Icon name="plus" size={17}/>Add tenancy</button></div></div>)}
        {modal === "account" && <form onSubmit={saveAccount}><div className="account-identity"><span className="avatar">{account.name.split(" ").map(x=>x[0]).join("").slice(0,2).toUpperCase()}</span><div><b>Signed-in account</b><small>Data is private to this account and portfolio</small></div></div><label>Display name<input name="name" required defaultValue={account.name}/></label><label>Email address<input name="email" type="email" defaultValue={account.email} placeholder="Your sign-in email"/></label><label>Role<select name="role" defaultValue={account.role}><option>Portfolio owner</option><option>Property manager</option><option>Accountant</option></select></label><label>Current portfolio<input value={portfolio} readOnly/></label><FormButtons onCancel={()=>setModal(null)} label="Save account"/></form>}
        {modal === "archiveProperty" && selectedProperty && <div className="archive-confirm"><div className="archive-icon"><Icon name="home" size={24}/></div><p><b>{selectedProperty.name}</b> will disappear from your active portfolio and dashboard totals.</p><p>Its tenancy and accounting history will be retained. You can restore the property from the archived view at any time.</p><div className="form-buttons"><button className="btn secondary" onClick={()=>{setModal(null);setSelectedProperty(null)}}>Cancel</button><button className="btn danger" onClick={archiveProperty}>Archive property</button></div></div>}
        {modal === "import" && <div className="import-flow"><p>Upload a CSV exported from Landlord Vision or your own spreadsheet. PropertyOS analyses it first and will not change live data until you confirm.</p><label className="drop-zone"><Icon name="file" size={28}/><b>Choose a CSV file</b><small>Maximum 10 MB · CSV format</small><input type="file" accept=".csv,text/csv" onChange={e=>{const f=e.target.files?.[0];if(f&&f.size<=10_000_000)prepareImport(f)}}/></label>{importPreview&&<div className="import-preview"><h3>{importPreview.fileName}</h3>{importPreview.skipped<0?<div className="import-error">This file could not be read. Export it as a standard CSV and try again.</div>:<><div className="import-counts"><span><b>{importPreview.properties.length}</b>Properties</span><span><b>{importPreview.tenancies.length}</b>Tenancies</span><span><b>{importPreview.transactions.length}</b>Transactions</span><span><b>{importPreview.skipped}</b>Other portfolio / unmatched rows</span></div><p>{importPreview.note} Existing matching records will be skipped automatically.</p></>}</div>}<div className="form-buttons"><button className="btn secondary" onClick={()=>{setModal(null);setImportPreview(null)}}>Cancel</button><button className="btn primary" disabled={!importPreview||importPreview.skipped<0||(!importPreview.properties.length&&!importPreview.tenancies.length&&!importPreview.transactions.length)} onClick={commitImport}>Confirm import <Icon name="arrow" size={17}/></button></div></div>}
      </div>
    </div>}
  </div>;
}

function FormButtons({onCancel,label}:{onCancel:()=>void;label:string}) { return <div className="form-buttons"><button type="button" className="btn secondary" onClick={onCancel}>Cancel</button><button className="btn primary" type="submit">{label}<Icon name="arrow" size={17}/></button></div> }

function FinancialModelling({models,properties,onChange}:{models:FinancialModel[];properties:Property[];onChange:(models:FinancialModel[])=>void}) {
  const [selectedId,setSelectedId]=useState(models[0]?.id ?? 1);
  const [section,setSection]=useState<"deal"|"forecast"|"stress">("deal");
  const model=models.find(item=>item.id===selectedId) ?? models[0];
  const update=(key:keyof FinancialModel,value:string|number)=>onChange(models.map(item=>item.id===model.id?{...item,[key]:typeof item[key]==="number"?Number(value)||0:value}:item));
  const newModel=()=>{const item={...financialModelsSeed[0],id:Date.now(),name:`New model ${models.length+1}`};onChange([...models,item]);setSelectedId(item.id);};
  if(!model)return null;
  const loan=model.purchasePrice*(1-model.depositPercent/100), monthlyRate=model.interestRate/1200, periods=model.termYears*12;
  const monthlyDebt=model.repaymentType==="Interest only"?loan*monthlyRate:(monthlyRate?loan*(monthlyRate*Math.pow(1+monthlyRate,periods))/(Math.pow(1+monthlyRate,periods)-1):loan/periods);
  const purchaseCosts=model.stampDuty+model.legalFees+model.brokerFees+model.surveyFees+loan*model.productFeePercent/100;
  const refurbBudget=model.refurbCost*(1+model.contingencyPercent/100);
  const cashRequired=loan*model.depositPercent/(100-model.depositPercent)+purchaseCosts+refurbBudget;
  const annualRent=(model.monthlyRent+model.otherMonthlyIncome)*12;
  const annualFixed=model.annualInsurance+model.annualRepairs+model.annualCompliance+model.annualServiceCharge+model.annualGroundRent+model.annualUtilities+model.annualCouncilTax;
  const annualOps=annualRent*model.voidPercent/100+annualRent*model.managementPercent/100+annualFixed;
  const annualCash=annualRent-annualOps-monthlyDebt*12;
  const cashOnCash=cashRequired?annualCash/cashRequired*100:0;
  const setProperty=(name:string)=>{const p=properties.find(item=>item.name===name);onChange(models.map(item=>item.id===model.id?{...item,property:name,purchasePrice:p?.value||item.purchasePrice,monthlyRent:p?.rent||item.monthlyRent}:item));};
  const fmt=(n:number)=>new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP",maximumFractionDigits:0}).format(n);
  const input=(label:string,key:keyof FinancialModel,suffix="£")=><label>{label}<span className="assumption">Assumption</span><div className="model-input"><input type="number" value={Number(model[key])||0} onChange={e=>update(key,e.target.value)}/><i>{suffix}</i></div></label>;
  const yearRows=Array.from({length:5},(_,index)=>{const year=index+1, rent=annualRent*Math.pow(1+model.rentGrowth/100,index), costs=annualOps*Math.pow(1+model.expenseInflation/100,index), debt=monthlyDebt*12, profit=rent-costs-debt, tax=Math.max(0,profit)*model.taxRate/100, value=model.purchasePrice*Math.pow(1+model.valueGrowth/100,year); const paid=monthlyDebt*index*12; const balance=model.repaymentType==="Interest only"?loan:Math.max(0,loan*Math.pow(1+monthlyRate,paid)-monthlyDebt*((Math.pow(1+monthlyRate,paid)-1)/monthlyRate)); return {year,rent,costs,debt,profit,tax,cash:profit-tax,value,balance,equity:value-balance};});
  const scenario=(name:string,rate:number,rentFactor:number,voidRate:number,refurbFactor:number)=>{const debtRate=rate/1200, debt=model.repaymentType==="Interest only"?loan*debtRate:loan*(debtRate*Math.pow(1+debtRate,periods))/(Math.pow(1+debtRate,periods)-1); const income=annualRent*rentFactor, costs=annualFixed+income*(voidRate+model.managementPercent)/100, cash=income-costs-debt*12; return {name,monthly:cash/12,annual:cash,refurb:refurbBudget*refurbFactor};};
  const scenarios=[scenario("Base",model.interestRate,1,model.voidPercent,1),scenario("Cautious",Math.max(6,model.interestRate),.95,Math.max(7,model.voidPercent),1.15),scenario("Downside",Math.max(7,model.interestRate+1),.9,Math.max(10,model.voidPercent),1.3)];
  const breakEven=(monthlyDebt*12+annualFixed)/(12*Math.max(.01,1-(model.voidPercent+model.managementPercent)/100));
  return <section className="content financial-page">
    <div className="financial-hero panel"><div><span>SEPARATE FROM LIVE ACCOUNTS</span><h2>Financial modelling</h2><p>Test a purchase before you commit. These are planning assumptions only — they never alter your real income, expenses, accounting or tax records.</p></div><button className="btn secondary" onClick={newModel}><Icon name="plus" size={15}/>New model</button></div>
    <div className="model-toolbar panel"><label>Saved model<select value={model.id} onChange={e=>setSelectedId(Number(e.target.value))}>{models.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Model name<input value={model.name} onChange={e=>update("name",e.target.value)}/></label><label>Link a live property <small>Optional — pulls value and monthly rent only</small><select value={model.property} onChange={e=>setProperty(e.target.value)}><option value="">No property linked</option>{properties.map(p=><option key={p.id} value={p.name}>{p.name}</option>)}</select></label></div>
    <div className="model-tabs"><button className={section==="deal"?"active":""} onClick={()=>setSection("deal")}>Quick deal check</button><button className={section==="forecast"?"active":""} onClick={()=>setSection("forecast")}>Five-year forecast</button><button className={section==="stress"?"active":""} onClick={()=>setSection("stress")}>Stress test</button></div>
    {section==="deal"&&<><div className="assumption-note"><Icon name="shield" size={18}/><div><b>Check every assumption before relying on this result.</b><span>Stamp Duty Land Tax is deliberately entered manually because it depends on the buyer, ownership structure and property details.</span></div></div><div className="model-layout"><div className="model-groups"><details open><summary>Purchase & refurbishment</summary><div className="model-fields">{input("Purchase price","purchasePrice")}{input("Deposit","depositPercent","%")}{input("Stamp Duty Land Tax","stampDuty")}{input("Legal fees","legalFees")}{input("Broker fees","brokerFees")}{input("Survey / valuation","surveyFees")}{input("Refurbishment","refurbCost")}{input("Contingency","contingencyPercent","%")}</div></details><details open><summary>Finance</summary><div className="model-fields">{input("Interest rate","interestRate","%")}{input("Term","termYears","years")}{input("Product fee","productFeePercent","%")}<label>Repayment type<select value={model.repaymentType} onChange={e=>update("repaymentType",e.target.value)}><option>Interest only</option><option>Repayment</option></select></label></div></details><details><summary>Income & operating costs</summary><div className="model-fields">{input("Monthly rent","monthlyRent")}{input("Other monthly income","otherMonthlyIncome")}{input("Void allowance","voidPercent","%")}{input("Management fee","managementPercent","%")}{input("Annual insurance","annualInsurance")}{input("Annual repairs","annualRepairs")}{input("Annual compliance","annualCompliance")}{input("Annual service charge","annualServiceCharge")}{input("Annual ground rent","annualGroundRent")}{input("Annual utilities","annualUtilities")}{input("Annual council tax","annualCouncilTax")}</div></details></div><aside className="model-kpis"><article><span>Total cash required</span><strong>{fmt(cashRequired)}</strong><small>Deposit, purchase costs and refurb budget</small></article><article><span>Gross yield</span><strong>{model.purchasePrice?`${(annualRent/model.purchasePrice*100).toFixed(1)}%`:"—"}</strong><small>Annual rent ÷ purchase price</small></article><article className={annualCash>=0?"good":"bad"}><span>Annual cash flow before tax</span><strong>{fmt(annualCash)}</strong><small>{fmt(annualCash/12)} per month after finance and operating costs</small></article><article><span>Cash-on-cash return</span><strong>{cashOnCash.toFixed(1)}%</strong><small>Pre-tax annual cash flow ÷ cash required</small></article><article><span>Debt payment</span><strong>{fmt(monthlyDebt)}</strong><small>Per month at {model.interestRate.toFixed(2)}%</small></article></aside></div></>}
    {section==="forecast"&&<><div className="model-growth panel"><div>{input("Annual rent growth","rentGrowth","%")}</div><div>{input("Annual property growth","valueGrowth","%")}</div><div>{input("Annual cost inflation","expenseInflation","%")}</div><div>{input("Illustrative tax provision","taxRate","%")}</div><p>Tax provision is illustrative, not tax advice. It does not calculate reliefs, capital allowances, personal tax, or lender-specific fees.</p></div><div className="model-table panel"><table><thead><tr><th>Year</th><th>Rent & income</th><th>Operating costs</th><th>Debt service</th><th>Cash flow before tax</th><th>Tax provision</th><th>After-tax cash flow</th><th>Value</th><th>Equity</th></tr></thead><tbody>{yearRows.map(r=><tr key={r.year}><td><b>Year {r.year}</b></td><td>{fmt(r.rent)}</td><td>{fmt(r.costs)}</td><td>{fmt(r.debt)}</td><td className={r.profit>=0?"positive":"negative"}>{fmt(r.profit)}</td><td>{fmt(r.tax)}</td><td className={r.cash>=0?"positive":"negative"}>{fmt(r.cash)}</td><td>{fmt(r.value)}</td><td>{fmt(r.equity)}</td></tr>)}</tbody></table></div></>}
    {section==="stress"&&<><div className="stress-summary panel"><div><span>Break-even monthly rent</span><strong>{fmt(breakEven)}</strong><small>At your current debt rate, operating costs and allowances.</small></div><div><span>Base monthly surplus</span><strong className={annualCash>=0?"positive":"negative"}>{fmt(annualCash/12)}</strong><small>Before tax</small></div></div><div className="stress-grid">{scenarios.map(s=><article className="panel" key={s.name}><span className={s.name.toLowerCase()}>{s.name}</span><h3>{s.annual>=0?"Cash-flow positive":"Loss-making"}</h3><div><small>Annual cash flow</small><strong className={s.annual>=0?"positive":"negative"}>{fmt(s.annual)}</strong></div><div><small>Monthly cash flow</small><b>{fmt(s.monthly)}</b></div><div><small>Refurb budget under scenario</small><b>{fmt(s.refurb)}</b></div></article>)}</div><p className="model-footnote">Stress scenarios are editable by changing the base model. Cautious assumes at least 6% interest, 5% rent drop, 7% voids and 15% more refurbishment. Downside assumes at least 7% interest, 10% rent drop, 10% voids and 30% more refurbishment.</p></>}
  </section>;
}

function LoginExperience({welcoming,onLogin,loading=false,message=""}:{welcoming:boolean;onLogin:()=>void;loading?:boolean;message?:string}){
  return <main className={`login-experience ${welcoming?"welcoming":""}`}><div className="login-orb orb-one"/><div className="login-orb orb-two"/><section className="login-panel"><div className="login-brand"><span><Icon name="building" size={24}/></span><b>Property<span>OS</span></b></div>{welcoming?<div className="welcome-state"><div className="welcome-mark"><Icon name="shield" size={34}/></div><span>YOUR PORTFOLIO IS READY</span><h1>Welcome, Abhee</h1><p>Opening your property command centre…</p><div className="welcome-loader"><i/></div></div>:<div className="login-state"><span>PRIVATE PORTFOLIO</span><h1>Welcome back.</h1><p>Manage your properties, tenants, income and maintenance from one secure place.</p><div className="secure-account"><div>G</div><span><b>Abhee</b><small>Google-protected portfolio owner</small></span><Icon name="shield" size={20}/></div><button className="google-login" onClick={onLogin} disabled={loading}><span aria-hidden="true">G</span>{loading?"Checking secure sign-in…":"Continue with Google"}<Icon name="arrow" size={19}/></button>{message&&<p className="login-error">{message}</p>}<small>{loading?"Preparing secure access…":"Only your approved Google account can enter."}</small></div>}</section><footer>PropertyOS · Private property management</footer></main>
}

function PnlPeriodSelector({period,onChange,compact=false}:{period:PnlPeriod;onChange:(period:PnlPeriod)=>void;compact?:boolean}) {
  function changeMode(mode:PnlPeriodMode) {
    if (mode === "current") return onChange(taxYearPeriod(0));
    if (mode === "previous") return onChange(taxYearPeriod(-1));
    const today = new Date();
    onChange({mode:"custom",start:asIso(new Date(today.getFullYear(),today.getMonth(),1)),end:asIso(today),label:"Custom date range"});
  }
  function updateDate(key:"start"|"end", value:string) {
    const start = key === "start" ? value : period.start;
    const end = key === "end" ? value : period.end;
    onChange({mode:"custom",start,end,label:start && end ? `${localDate(start)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})} – ${localDate(end)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}` : "Custom date range"});
  }
  return <div className={`pnl-period ${compact?"compact":""}`} onClick={e=>e.stopPropagation()}>
    <div className="pnl-period-main"><span>REPORTING PERIOD</span><select value={period.mode} onChange={e=>changeMode(e.target.value as PnlPeriodMode)} aria-label="P&L reporting period"><option value="current">Current tax year</option><option value="previous">Previous tax year</option><option value="custom">Custom date range</option></select></div>
    {period.mode === "custom" && <div className="pnl-date-fields"><label>From<input type="date" value={period.start} max={period.end} onChange={e=>updateDate("start",e.target.value)}/></label><label>To<input type="date" value={period.end} min={period.start} onChange={e=>updateDate("end",e.target.value)}/></label></div>}
    {!compact && <small>{period.label} · {period.start && period.end ? `${localDate(period.start)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})} to ${localDate(period.end)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}` : "Choose dates"}</small>}
  </div>
}

function Dashboard({properties,tenancies,totalRevenue,outstanding,pending,transactions,recurringLoans,compliance,pnlPeriod,setPnlPeriod,setTab,setModal}:{properties:Property[];tenancies:Tenancy[];totalRevenue:number;outstanding:number;pending:number;transactions:Transaction[];recurringLoans:RecurringLoan[];compliance:Compliance[];pnlPeriod:PnlPeriod;setPnlPeriod:(p:PnlPeriod)=>void;setTab:(t:Tab)=>void;setModal:(m:"property"|"expense"|"payment")=>void}) {
  const pnl = getProfitAndLoss(transactions, recurringLoans, pnlPeriod);
  const stats = [
    ["Monthly revenue", money(totalRevenue), "+8.2%","trend","violet","Income"],
    ["Outstanding rent", money(outstanding), `${tenancies.filter(t=>t.status!=="Paid").length} payments`,"wallet","amber","Income"],
    ["Active tenancies", String(tenancies.length), `${properties.reduce((s,p)=>s+p.occupied,0)} occupied units`,"users","blue","Tenancies"],
    ["Compliance tasks", String(pending), "Need attention","shield","red","Compliance"],
  ];
  return <div className="content dashboard">
    <section className="pnl-summary panel" role="button" tabIndex={0} aria-label="Open detailed profit and loss" onClick={()=>setTab("Profit & Loss")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setTab("Profit & Loss")}}}>
      <div className="pnl-summary-head"><div><span>PORTFOLIO P&L</span><h2>Income, expenses and profit</h2><p>{pnlPeriod.label} · updates as you add payments and costs</p></div><PnlPeriodSelector period={pnlPeriod} onChange={setPnlPeriod} compact/><button onClick={e=>{e.stopPropagation();setTab("Profit & Loss")}}>Open detailed P&amp;L <Icon name="chevron" size={16}/></button></div>
      <div className="pnl-summary-values"><div><span>Total income</span><strong className="income">{money(pnl.income)}</strong><small>{transactions.filter(item=>item.kind==="income" && localDate(item.date)! >= localDate(pnlPeriod.start)! && localDate(item.date)! <= localDate(pnlPeriod.end)!).length} income records</small></div><div><span>Total expenses</span><strong className="expense">{money(pnl.expenses)}</strong><small>{transactions.filter(item=>item.kind==="expense" && localDate(item.date)! >= localDate(pnlPeriod.start)! && localDate(item.date)! <= localDate(pnlPeriod.end)!).length} one-off · {recurringLoans.length} repeating</small></div><div className={pnl.profit>=0?"profit good":"profit loss"}><span>Net profit</span><strong>{money(pnl.profit)}</strong><small>{pnl.income ? `${pnl.margin.toFixed(1)}% profit margin` : "Add income to calculate margin"}</small></div></div>
    </section>
    <section className="metric-grid">{stats.map(([label,value,meta,icon,color,target])=><article className="metric metric-link" key={label} role="button" tabIndex={0} aria-label={`Open ${target}`} onClick={()=>setTab(target as Tab)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setTab(target as Tab)}}}><div className={`metric-icon ${color}`}><Icon name={icon}/></div><span>{label}</span><strong>{value}</strong><div className={label==="Monthly revenue"?"positive":""}>{label==="Monthly revenue"&&<Icon name="trend" size={14}/>} {meta}</div><small className="metric-open">Open <Icon name="chevron" size={13}/></small></article>)}</section>
    <section className="dash-grid">
      <article className="panel chart-panel"><PanelTitle title="Portfolio income" subtitle="Income collected over the last 6 months" action="View income" onClick={()=>setTab("Income")}/><div className="chart-head"><strong>£43,280</strong><span>+12.5% vs previous period</span></div><RevenueChart onOpenIncome={()=>setTab("Income")}/></article>
      <article className="panel collection"><PanelTitle title="Rent collection" subtitle="Review every tenant’s payment status" action="Open collection" onClick={()=>setTab("Rent Collection")}/><div className="donut-wrap"><div className="donut"><div><strong>{Math.round((tenancies.filter(t=>t.status==="Paid").length/tenancies.length)*100)}%</strong><span>collected</span></div></div><div className="legend"><p><i className="paid"/>Collected <b>{money(totalRevenue-outstanding)}</b></p><p><i className="due"/>Outstanding <b>{money(outstanding)}</b></p><p><i className="late"/>Overdue <b>{money(tenancies.filter(t=>t.status==="Overdue").reduce((s,t)=>s+t.rent,0))}</b></p></div></div><button className="btn primary full" onClick={()=>setTab("Rent Collection")}><Icon name="users" size={17}/>Open rent collection</button></article>
    </section>
    <section className="dash-grid bottom">
      <article className="panel"><PanelTitle title="Recent activity" subtitle="Latest portfolio transactions" action="Open accounting" onClick={()=>setTab("Accounting")}/><div className="activity-list">{transactions.slice(0,4).map(t=><div className="activity activity-link" role="button" tabIndex={0} key={t.id} onClick={()=>setTab(t.kind==="income"?"Income":"Expenses")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setTab(t.kind==="income"?"Income":"Expenses")}}}><span className={`transaction-icon ${t.kind}`}><Icon name={t.kind==="income"?"trend":"receipt"}/></span><div><b>{t.description}</b><small>{t.property} · {t.date}</small></div><strong className={t.kind}>{t.kind==="income"?"+":"−"}{money(t.amount)}</strong><Icon name="chevron" size={15}/></div>)}</div></article>
      <article className="panel"><PanelTitle title="Compliance deadlines" subtitle="Certificates needing attention" action="View all" onClick={()=>setTab("Compliance")}/><div className="deadline-list">{compliance.filter(c=>c.status!=="Active").slice(0,3).map(c=><div className="deadline deadline-link" role="button" tabIndex={0} key={c.id} onClick={()=>setTab("Compliance")} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setTab("Compliance")}}}><div className={`date-box ${c.status==="Overdue"?"overdue":""}`}><b>{c.expiry.split(" ")[0]}</b><span>{c.expiry.split(" ")[1]}</span></div><div><b>{c.type}</b><small>{c.property}</small></div><Status label={c.status}/><Icon name="chevron" size={15}/></div>)}</div></article>
    </section>
    <button className="fab" onClick={()=>setModal("property")}><Icon name="plus" size={21}/><span>Add property</span></button>
  </div>
}

function PanelTitle({title,subtitle,action,onClick}:{title:string;subtitle:string;action?:string;onClick?:()=>void}) { return <div className="panel-title"><div><h2>{title}</h2><p>{subtitle}</p></div>{action&&<button onClick={onClick}>{action}<Icon name="chevron" size={15}/></button>}</div> }
function RevenueChart({onOpenIncome}:{onOpenIncome:()=>void}){const data=[52,64,58,77,70,92];return <div className="bar-chart"><div className="y-labels"><span>£10k</span><span>£5k</span><span>£0</span></div><div className="bars">{data.map((h,i)=><button className="bar-col" key={i} onClick={onOpenIncome} aria-label={`Open income for ${["February","March","April","May","June","July"][i]}`}><div className="bar-track"><i style={{height:`${h}%`}}><em>{money(h*90)} · View income</em></i></div><span>{["Feb","Mar","Apr","May","Jun","Jul"][i]}</span></button>)}</div></div>}

function ProfitLossPage({pnl,period,setPeriod,transactions,recurringLoans,onIncome,onExpenses,onPayment,onExpense}:{pnl:ProfitAndLoss;period:PnlPeriod;setPeriod:(period:PnlPeriod)=>void;transactions:Transaction[];recurringLoans:RecurringLoan[];onIncome:()=>void;onExpenses:()=>void;onPayment:()=>void;onExpense:()=>void}) {
  const inPeriod = (date:string) => { const d=localDate(date),start=localDate(period.start),end=localDate(period.end); return Boolean(d&&start&&end&&d>=start&&d<=end); };
  const incomeRows = transactions.filter(item=>item.kind==="income"&&inPeriod(item.date));
  const expenseRows = transactions.filter(item=>item.kind==="expense"&&inPeriod(item.date));
  const expenseCategories = [...new Set(expenseRows.map(item=>item.category))].map(category=>({category,total:expenseRows.filter(item=>item.category===category).reduce((sum,item)=>sum+item.amount,0)})).sort((a,b)=>b.total-a.total);
  return <div className="content pnl-page">
    <section className="pnl-hero panel"><div><span>PORTFOLIO PERFORMANCE</span><h2>{pnl.profit>=0?"Your portfolio is profitable":"Your costs currently exceed recorded income"}</h2><p>Figures use the selected period’s recorded income and one-off costs. Active repeating payments are shown as monthly commitments for that period.</p></div><div className={pnl.profit>=0?"pnl-net good":"pnl-net loss"}><span>Net profit</span><strong>{money(pnl.profit)}</strong><small>{pnl.income?`${pnl.margin.toFixed(1)}% profit margin`:"No income recorded"}</small></div></section>
    <section className="panel pnl-period-panel"><PnlPeriodSelector period={period} onChange={setPeriod}/></section>
    <section className="pnl-metrics"><button onClick={onIncome}><span>Total income</span><strong className="income">{money(pnl.income)}</strong><small>{incomeRows.length} recorded payments <Icon name="chevron" size={14}/></small></button><button onClick={onExpenses}><span>Total expenses</span><strong className="expense">{money(pnl.expenses)}</strong><small>{expenseRows.length + recurringLoans.length} recorded costs <Icon name="chevron" size={14}/></small></button><article><span>Operating profit</span><strong>{money(pnl.income-pnl.oneOffExpenses)}</strong><small>Before repeating finance</small></article><article><span>Repeating payments</span><strong className="expense">{money(pnl.recurringExpenses)}</strong><small>{recurringLoans.length} active monthly commitments</small></article></section>
    <section className="pnl-breakdown-grid"><article className="panel pnl-breakdown"><PanelTitle title="Income and expenses" subtitle="Recorded portfolio activity"/><div className="pnl-line income-line"><span>Income</span><b>{money(pnl.income)}</b></div><div className="pnl-line"><span>Maintenance & repairs</span><b>−{money(pnl.maintenance)}</b></div><div className="pnl-line"><span>Other one-off expenses</span><b>−{money(pnl.otherExpenses)}</b></div><div className="pnl-line"><span>Repeating loans & payments</span><b>−{money(pnl.recurringExpenses)}</b></div><div className={`pnl-line total ${pnl.profit>=0?"good":"loss"}`}><span>Net profit</span><b>{money(pnl.profit)}</b></div></article><article className="panel pnl-actions"><PanelTitle title="Keep it accurate" subtitle="Every action updates your P&L"/><button className="btn primary full" onClick={onPayment}><Icon name="plus" size={17}/>Record rent payment</button><button className="btn secondary full" onClick={onExpense}><Icon name="receipt" size={17}/>Log maintenance expense</button><button className="text-action" onClick={onExpenses}>Manage repeating payments <Icon name="chevron" size={15}/></button></article></section>
    <section className="panel table-panel pnl-table"><div className="ledger-title"><div><h2>Expense detail</h2><span>Where your recorded costs are going</span></div><button className="btn secondary" onClick={onExpenses}>Open expenses <Icon name="chevron" size={15}/></button></div><table><thead><tr><th>Category</th><th>Type</th><th className="right">Amount</th></tr></thead><tbody>{expenseCategories.map(item=><tr key={item.category}><td><b>{item.category}</b></td><td>One-off expense</td><td className="right amount expense">−{money(item.total)}</td></tr>)}{recurringLoans.map(item=><tr key={item.id}><td><b>{item.category}</b><small>{item.supplier} · {item.property}</small></td><td>Repeating monthly</td><td className="right amount expense">−{money(item.amount)}</td></tr>)}{!expenseCategories.length&&!recurringLoans.length&&<tr><td colSpan={3}><div className="workspace-empty"><Icon name="receipt" size={28}/><b>No expenses recorded yet</b><p>Log a maintenance expense or add a repeating payment.</p></div></td></tr>}</tbody></table></section>
  </div>
}

function Properties({properties,onAdd,onOpen,onArchive,onRestore}:{properties:Property[];onAdd:()=>void;onOpen:(p:Property)=>void;onArchive:(p:Property)=>void;onRestore:(p:Property)=>void}) {
  const [showArchived,setShowArchived]=useState(false);
  const rows=properties.filter(p=>Boolean(p.archived)===showArchived);
  return <div className="content"><div className="toolbar"><div className="property-filters"><div className="search"><Icon name="search"/><input placeholder="Search properties…"/></div><button className={`archive-toggle ${showArchived?"active":""}`} onClick={()=>setShowArchived(v=>!v)}>{showArchived?"Show active":`Archived (${properties.filter(p=>p.archived).length})`}</button></div><button className="btn primary" onClick={onAdd}><Icon name="plus" size={17}/>Add property</button></div>{rows.length===0?<div className="empty-properties"><Icon name="home" size={32}/><h2>{showArchived?"No archived properties":"No active properties"}</h2><p>{showArchived?"Properties you archive will appear here.":"Add or import a property to get started."}</p></div>:<div className="property-grid">{rows.map((p,i)=><article className={`property-card ${p.archived?"archived":""}`} key={p.id} onClick={()=>!p.archived&&onOpen(p)} onKeyDown={e=>{if(!p.archived&&(e.key==="Enter"||e.key===" ")){e.preventDefault();onOpen(p)}}} role={p.archived?undefined:"button"} tabIndex={p.archived?undefined:0}><div className={`property-visual visual-${i%4}`}><span>{p.archived?"Archived":p.type}</span><Icon name="building" size={42}/></div><div className="property-info"><div className="property-title"><h2>{p.name}</h2>{p.archived?<button className="restore-property" onClick={e=>{e.stopPropagation();onRestore(p)}}>Restore</button>:<button className="archive-property" onClick={e=>{e.stopPropagation();onArchive(p)}} aria-label={`Archive ${p.name}`}>Remove</button>}</div><p>{p.address}</p><div className="property-stats"><span><small>UNITS</small><b>{p.units}</b></span><span><small>OCCUPIED</small><b>{p.occupied}/{p.units}</b></span><span><small>MONTHLY RENT</small><b>{money(p.rent)}</b></span></div><div className="occupancy"><span><i style={{width:`${p.occupied/p.units*100}%`}}/></span><small>{Math.round(p.occupied/p.units*100)}% occupied</small></div></div></article>)}</div>}</div>
}

function PropertyWorkspace({property,section,setSection,onBack,onSave,onAddTenancy,onAddValuation,tenancies,compliance,valuations,transactions,sync}:{property:Property;section:PropertySection;setSection:(s:PropertySection)=>void;onBack:()=>void;onSave:(p:Property)=>void;onAddTenancy:(t:Tenancy)=>void;onAddValuation:(v:Valuation)=>void;tenancies:Tenancy[];compliance:Compliance[];valuations:Valuation[];transactions:Transaction[];sync:"loading"|"saved"|"saving"|"error"}) {
  const sections:PropertySection[]=["Edit","Tenancies","Safety Certificates","Valuations","Maintenance","Tasks"];
  const [workspaceModal,setWorkspaceModal]=useState<"tenancy"|"valuation"|null>(null);
  const [recordQuery,setRecordQuery]=useState("");
  const maintenance=transactions.filter(t=>t.kind==="expense"&&["maintenance","repairs"].includes(t.category.toLowerCase()));
  const tasks=[
    ...compliance.filter(c=>c.status!=="Active").map(c=>({title:`Renew ${c.type}`,detail:`Due ${c.expiry}`,status:c.status})),
    ...tenancies.filter(t=>t.status!=="Paid").map(t=>({title:`Follow up ${t.tenant}`,detail:`${money(t.rent)} rent · ${t.unit}`,status:t.status})),
  ];
  function submitEdit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget);
    onSave({...property,name:String(f.get("name")).trim(),address:String(f.get("address")).trim(),type:String(f.get("type")),units:Number(f.get("units"))||1,occupied:Math.min(Number(f.get("occupied"))||0,Number(f.get("units"))||1),rent:Number(f.get("rent"))||0,value:Number(f.get("value"))||0});
  }
  function submitValuation(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),amount=Number(f.get("amount"))||0;
    onAddValuation({id:Date.now(),property:property.name,unit:String(f.get("unit"))||property.name,date:new Date(String(f.get("date"))+"T12:00:00").toLocaleDateString("en-GB"),amount,contact:String(f.get("contact")).trim()});
    setWorkspaceModal(null);
  }
  function submitTenancy(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),tenant=String(f.get("tenant")).trim(),start=String(f.get("startDate")),expiry=String(f.get("expiryDate"));
    onAddTenancy({id:Date.now(),tenant,initials:tenant.split(/\s+/).map(word=>word[0]).join("").slice(0,2).toUpperCase(),email:String(f.get("email")).trim(),phone:String(f.get("phone")).trim(),property:property.name,unit:String(f.get("unit")).trim(),rent:Number(f.get("rent"))||0,dueDay:Number(f.get("dueDay"))||1,status:"Due",nextDue:start?new Date(start+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"",startDate:start?new Date(start+"T12:00:00").toLocaleDateString("en-GB"):"",expiryDate:expiry?new Date(expiry+"T12:00:00").toLocaleDateString("en-GB"):""});
    setWorkspaceModal(null);
  }
  return <section className="property-workspace">
    <header className="property-workspace-head"><button className="workspace-back" onClick={onBack} aria-label="Back to properties"><Icon name="arrow" size={22}/></button><div><span>PROPERTY</span><h1>{property.name}</h1><p>{property.address}</p></div><span className={`sync-state ${sync}`}>{sync==="saving"?"Saving…":sync==="error"?"Save failed":"Saved"}</span></header>
    <nav className="property-tabs" aria-label="Property sections">{sections.map(item=><button key={item} className={section===item?"active":""} onClick={()=>setSection(item)}>{item}</button>)}</nav>
    <div className="property-workspace-body">
      {section==="Edit"&&<form className="property-edit panel" onSubmit={submitEdit}><div className="workspace-section-head"><div><span>PROPERTY DETAILS</span><h2>Edit property</h2><p>Update the information used throughout your portfolio.</p></div><button className="btn primary" type="submit">Save changes</button></div><div className="property-edit-grid"><label className="wide">Property name<input name="name" required defaultValue={property.name}/></label><label className="wide">Full address<input name="address" required defaultValue={property.address}/></label><label>Property type<select name="type" defaultValue={property.type}><option>Residential</option><option>HMO</option><option>Multi-unit</option><option>Single let</option></select></label><label>Number of units<input name="units" type="number" min="1" required defaultValue={property.units}/></label><label>Occupied units<input name="occupied" type="number" min="0" max={property.units} required defaultValue={property.occupied}/></label><label>Monthly rent (£)<input name="rent" type="number" min="0" required defaultValue={property.rent}/></label><label>Current valuation (£)<input name="value" type="number" min="0" required defaultValue={property.value}/></label></div></form>}
      {section==="Tenancies"&&<ReferenceRecords title="Tenancies" query={recordQuery} setQuery={setRecordQuery} onAdd={()=>setWorkspaceModal("tenancy")} countLabel={`Concurrent Tenancies: ${tenancies.length} / ${property.units}`} columns={["Tenant","Email","Phone number","Unit","Rent","Payment period","Start date","Expiry date"]} rows={tenancies.filter(t=>`${t.tenant} ${t.email||""} ${t.phone||""} ${t.unit}`.toLowerCase().includes(recordQuery.toLowerCase())).map(t=>[t.tenant,t.email||"–",t.phone||"–",t.unit,money(t.rent),"1 Month",t.startDate||t.nextDue,t.expiryDate||"–"])} empty="No tenancies are linked to this property."/>}
      {section==="Safety Certificates"&&<WorkspaceTable title="Safety certificates" subtitle="Gas Safety, EPC, EICR and licence deadlines" columns={["Certificate","Coverage","Expiry date","Status"]} rows={compliance.map(c=>[c.type,c.unit,c.expiry,c.status])} empty="No safety certificates have been recorded for this property."/>}
      {section==="Valuations"&&<ReferenceRecords title="Valuations" query={recordQuery} setQuery={setRecordQuery} onAdd={()=>setWorkspaceModal("valuation")} columns={["Unit","Date","Amount","Contact"]} rows={valuations.filter(v=>`${v.unit} ${v.contact}`.toLowerCase().includes(recordQuery.toLowerCase())).map(v=>[v.unit,v.date,money(v.amount),v.contact||"–"])} empty="No valuations have been recorded for this property."/>}
      {section==="Maintenance"&&<WorkspaceTable title="Maintenance" subtitle="Repair and maintenance costs recorded against this property" columns={["Description","Category","Date","Amount"]} rows={maintenance.map(t=>[t.description,t.category,t.date,money(t.amount)])} empty="No maintenance records have been logged for this property."/>}
      {section==="Tasks"&&<div className="panel workspace-list"><div className="workspace-section-head"><div><span>ACTION CENTRE</span><h2>Tasks</h2><p>Automatically generated from rent and safety deadlines.</p></div><b>{tasks.length} open</b></div>{tasks.length?tasks.map((task,i)=><div className="workspace-task" key={`${task.title}-${i}`}><span className={task.status==="Overdue"?"bad":"warn"}><Icon name={task.title.startsWith("Renew")?"shield":"users"} size={18}/></span><div><b>{task.title}</b><small>{task.detail}</small></div><Status label={task.status}/></div>):<div className="workspace-empty"><Icon name="shield" size={28}/><b>Everything is up to date</b><p>No open tasks for this property.</p></div>}</div>}
    </div>
    {workspaceModal&&<div className="modal-wrap" onMouseDown={e=>{if(e.currentTarget===e.target)setWorkspaceModal(null)}}><div className="modal"><div className="modal-head"><div><span>PROPERTY RECORD</span><h2>{workspaceModal==="tenancy"?"Add tenancy":"Record valuation"}</h2></div><button onClick={()=>setWorkspaceModal(null)}><Icon name="close"/></button></div>{workspaceModal==="tenancy"?<form onSubmit={submitTenancy}><label>Tenant name<input name="tenant" required placeholder="Full name"/></label><div className="field-grid"><label>Email address<input name="email" type="email" placeholder="tenant@example.com"/></label><label>Phone number<input name="phone" type="tel" placeholder="e.g. 07700 900123"/></label></div><div className="field-grid"><label>Unit<input name="unit" required placeholder="e.g. Room 1"/></label><label>Monthly rent (£)<input name="rent" type="number" min="0" required/></label></div><div className="field-grid"><label>Payment due day<input name="dueDay" type="number" min="1" max="31" defaultValue="1" required/></label><label>Start date<input name="startDate" type="date" required/></label></div><label>Expiry date (optional)<input name="expiryDate" type="date"/></label><FormButtons onCancel={()=>setWorkspaceModal(null)} label="Add tenancy"/></form>:<form onSubmit={submitValuation}><label>Unit<input name="unit" required defaultValue={property.name}/></label><div className="field-grid"><label>Valuation date<input name="date" type="date" required defaultValue={new Date().toISOString().slice(0,10)}/></label><label>Amount (£)<input name="amount" type="number" min="0" required defaultValue={property.value}/></label></div><label>Contact or valuer (optional)<input name="contact" placeholder="Agent, lender or surveyor"/></label><FormButtons onCancel={()=>setWorkspaceModal(null)} label="Save valuation"/></form>}</div></div>}
  </section>
}

function ReferenceRecords({title,query,setQuery,onAdd,countLabel,columns,rows,empty}:{title:string;query:string;setQuery:(value:string)=>void;onAdd:()=>void;countLabel?:string;columns:string[];rows:string[][];empty:string}){
  return <div className="panel reference-records" aria-label={title}><div className="reference-toolbar"><button className="square-tool" aria-label="Filter records">▼</button><div className="reference-search"><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search"/></div><button className="square-tool" aria-label="Export records">↓</button>{countLabel&&<strong>{countLabel}</strong>}<button className="round-add" onClick={onAdd} aria-label={`Add ${title.toLowerCase()}`}><Icon name="plus" size={25}/></button></div><div className="reference-table-wrap">{rows.length?<table><thead><tr><th className="check-col"><span className="fake-check"/></th>{columns.map(c=><th key={c}>{c}</th>)}<th className="menu-col"/></tr></thead><tbody>{rows.map((row,i)=><tr key={i}><td className="check-col"><span className="fake-check"/></td>{row.map((cell,j)=><td key={j}>{j===0?<b>{cell}</b>:cell}</td>)}<td className="menu-col">⋮</td></tr>)}</tbody></table>:<div className="workspace-empty"><Icon name="file" size={28}/><b>Nothing recorded yet</b><p>{empty}</p></div>}</div><footer className="reference-pagination"><span>Rows per page:</span><b>10⌄</b><span>{rows.length?`1–${rows.length} of ${rows.length}`:"0–0 of 0"}</span><button disabled>‹</button><button disabled>›</button></footer></div>
}

function WorkspaceTable({title,subtitle,columns,rows,empty}:{title:string;subtitle:string;columns:string[];rows:string[][];empty:string}){
  return <div className="panel table-panel workspace-table"><div className="workspace-section-head"><div><span>PROPERTY RECORDS</span><h2>{title}</h2><p>{subtitle}</p></div><b>{rows.length}</b></div>{rows.length?<table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{j===0?<b>{cell}</b>:j===row.length-1&&["Active","Paid","Due","Overdue","Expiring soon"].includes(cell)?<Status label={cell}/>:cell}</td>)}</tr>)}</tbody></table>:<div className="workspace-empty"><Icon name="file" size={28}/><b>Nothing recorded yet</b><p>{empty}</p></div>}</div>
}

function Tenancies({rows,query,setQuery,onPayment,properties,onSave,onDelete}:{rows:Tenancy[];query:string;setQuery:(s:string)=>void;onPayment:()=>void;properties:Property[];onSave:(t:Tenancy)=>void;onDelete:(ids:number[])=>void}) {
  const [selected,setSelected]=useState<number[]>([]);
  const [editing,setEditing]=useState<Tenancy|null>(null);
  const [confirmDelete,setConfirmDelete]=useState(false);
  useEffect(()=>setSelected(ids=>ids.filter(id=>rows.some(row=>row.id===id))),[rows]);
  const allSelected=rows.length>0&&rows.every(row=>selected.includes(row.id));
  function toggle(id:number){setSelected(ids=>ids.includes(id)?ids.filter(value=>value!==id):[...ids,id])}
  function submitEdit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(!editing)return; const f=new FormData(e.currentTarget);
    onSave({...editing,tenant:String(f.get("tenant")).trim(),email:String(f.get("email")).trim(),phone:String(f.get("phone")).trim(),property:String(f.get("property")),unit:String(f.get("unit")).trim(),rent:Number(f.get("rent"))||0,dueDay:Number(f.get("dueDay"))||1,status:String(f.get("status")) as Tenancy["status"],nextDue:String(f.get("nextDue")).trim(),startDate:String(f.get("startDate")).trim(),expiryDate:String(f.get("expiryDate")).trim()});
    setEditing(null);
  }
  return <div className="content"><div className="toolbar"><div className="search"><Icon name="search"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tenant, email, phone, property or unit…"/></div><div className="button-pair">{selected.length>0&&<button className="btn danger" onClick={()=>setConfirmDelete(true)}>Delete selected ({selected.length})</button>}<button className="btn primary" onClick={onPayment}><Icon name="plus" size={17}/>Record payment</button></div></div><div className="panel table-panel"><table><thead><tr><th><input aria-label="Select all tenancies" type="checkbox" checked={allSelected} onChange={()=>setSelected(allSelected?[]:rows.map(row=>row.id))}/></th><th>Tenant</th><th>Email</th><th>Phone number</th><th>Property & unit</th><th>Monthly rent</th><th>Next due</th><th>Status</th></tr></thead><tbody>{rows.map(t=><tr className="tenancy-row" key={t.id} onClick={()=>setEditing(t)}><td onClick={event=>event.stopPropagation()}><input aria-label={`Select ${t.tenant}`} type="checkbox" checked={selected.includes(t.id)} onChange={()=>toggle(t.id)}/></td><td><div className="tenant"><span>{t.initials}</span><b>{t.tenant}</b></div></td><td>{t.email||"–"}</td><td>{t.phone||"–"}</td><td><b>{t.property}</b><small>{t.unit}</small></td><td><strong>{money(t.rent)}</strong></td><td>{t.nextDue}</td><td><Status label={t.status}/></td></tr>)}</tbody></table></div>{editing&&<div className="modal-wrap" onMouseDown={e=>{if(e.target===e.currentTarget)setEditing(null)}}><div className="modal"><div className="modal-head"><div><span>TENANCY</span><h2>Edit {editing.tenant}</h2></div><button onClick={()=>setEditing(null)}><Icon name="close"/></button></div><form onSubmit={submitEdit}><label>Tenant name<input name="tenant" required defaultValue={editing.tenant}/></label><div className="field-grid"><label>Email address<input name="email" type="email" defaultValue={editing.email||""}/></label><label>Phone number<input name="phone" defaultValue={editing.phone||""}/></label></div><label>Property<select name="property" defaultValue={editing.property}>{properties.map(property=><option key={property.id} value={property.name}>{property.name}</option>)}</select></label><div className="field-grid"><label>Unit or room<input name="unit" required defaultValue={editing.unit}/></label><label>Monthly rent (£)<input name="rent" type="number" min="0" required defaultValue={editing.rent}/></label></div><div className="field-grid"><label>Due day<input name="dueDay" type="number" min="1" max="31" required defaultValue={editing.dueDay}/></label><label>Status<select name="status" defaultValue={editing.status}><option>Due</option><option>Paid</option><option>Overdue</option></select></label></div><div className="field-grid"><label>Next due<input name="nextDue" required defaultValue={editing.nextDue}/></label><label>Start date<input name="startDate" defaultValue={editing.startDate||""}/></label></div><label>Expiry date<input name="expiryDate" defaultValue={editing.expiryDate||""}/></label><FormButtons onCancel={()=>setEditing(null)} label="Save changes"/></form></div></div>}{confirmDelete&&<div className="modal-wrap"><div className="modal archive-confirm"><div className="modal-head"><div><span>REMOVE TENANCIES</span><h2>Delete selected tenancies?</h2></div><button onClick={()=>setConfirmDelete(false)}><Icon name="close"/></button></div><p>This permanently removes {selected.length} {selected.length===1?"tenancy":"tenancies"} from this portfolio. This cannot be undone.</p><div className="form-buttons"><button className="btn secondary" onClick={()=>setConfirmDelete(false)}>Cancel</button><button className="btn danger" onClick={()=>{onDelete(selected);setSelected([]);setConfirmDelete(false)}}>Delete tenancies</button></div></div></div>}</div>
}

const defaultReminderSubject="Rent reminder — {{rent}} due {{due_date}}";
const defaultReminderBody="Dear {{tenant_name}},\n\nThis is a friendly reminder that your rent of {{rent}} for {{property}} is due {{timing}}, on {{due_date}}.\n\nPlease use your usual payment method. If you have already arranged payment, no action is needed.\n\nKind regards,\n{{sender_name}}";
type ReminderSettings = { enabled:boolean; senderName:string; replyTo:string; emailSubject:string; emailBody:string; fiveDayEnabled:boolean; oneDayEnabled:boolean };
type ReminderHistory = { sentAt:string; recipientEmail:string; daysBefore:number; status:string; errorMessage?:string; tenantName?:string };

function RentReminderCentre({portfolio,tenancies,account}:{portfolio:string;tenancies:Tenancy[];account:{name:string;email:string;role:string}}) {
  const [settings,setSettings]=useState<ReminderSettings>({enabled:false,senderName:account.name||"PropertyOS",replyTo:account.email||"",emailSubject:defaultReminderSubject,emailBody:defaultReminderBody,fiveDayEnabled:true,oneDayEnabled:true});
  const [configured,setConfigured]=useState(false);
  const [history,setHistory]=useState<ReminderHistory[]>([]);
  const [state,setState]=useState<"loading"|"ready"|"saving"|"sent"|"error">("loading");
  const [message,setMessage]=useState("");
  const [gmailSetupOpen,setGmailSetupOpen]=useState(false);
  const [gmailSecret,setGmailSecret]=useState("");
  const [gmailSetupError,setGmailSetupError]=useState("");
  const [templateOpen,setTemplateOpen]=useState(false);

  useEffect(()=>{
    let live=true;
    fetch(`/api/reminders?portfolio=${encodeURIComponent(portfolio)}`,{cache:"no-store"})
      .then(r=>r.json()).then(result=>{
        if(!live)return;
        const s=result.settings;
        if(s)setSettings({enabled:Boolean(s.enabled),senderName:s.senderName||account.name||"PropertyOS",replyTo:s.replyTo||account.email||"",emailSubject:s.emailSubject||defaultReminderSubject,emailBody:s.emailBody||defaultReminderBody,fiveDayEnabled:Boolean(s.fiveDayEnabled),oneDayEnabled:Boolean(s.oneDayEnabled)});
        setConfigured(Boolean(result.configured));setHistory(result.history||[]);setState("ready");
      }).catch(()=>live&&setState("error"));
    return()=>{live=false};
  },[portfolio]);

  async function save(next=settings){
    setState("saving");setMessage("");
    try{
      const response=await fetch("/api/reminders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"save",portfolio,...next})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not save reminders.");
      setState("ready");setMessage(next.enabled?"Automatic reminders are switched on.":"Automatic reminders are switched off.");
    }catch(error){setState("error");setMessage(error instanceof Error?error.message:"Could not save reminders.")}
  }

  async function sendNow(tenancy:Tenancy){
    setState("saving");setMessage("");
    try{
      const response=await fetch("/api/reminders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"send",portfolio,tenancyId:tenancy.id})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Reminder could not be sent.");
      setState("sent");setMessage(`Reminder sent to ${tenancy.email}.`);
    }catch(error){setState("error");setMessage(error instanceof Error?error.message:"Reminder could not be sent.")}
  }
  async function sendTestEmail(){
    setState("saving");setMessage("");
    try{
      const response=await fetch("/api/reminders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"test",portfolio})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Test email could not be sent.");
      setState("sent");setMessage(`Test email sent to ${result.recipient}.`);
    }catch(error){setState("error");setMessage(error instanceof Error?error.message:"Test email could not be sent.")}
  }
  function connectGmail(){ window.location.assign("/api/gmail/connect"); }
  async function saveGmailSetup(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setGmailSetupError("");
    try{
      const response=await fetch("/api/gmail/settings",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({clientSecret:gmailSecret})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||"Could not save Gmail settings.");
      window.location.assign("/api/gmail/connect");
    }catch(error){setGmailSetupError(error instanceof Error?error.message:"Could not save Gmail settings.")}
  }

  const eligible=tenancies.filter(t=>t.email&&t.status!=="Paid");
  const missing=tenancies.filter(t=>!t.email);
  const preview=(value:string)=>value.replace(/{{tenant_name}}/g,"Tom").replace(/{{rent}}/g,"£500.00").replace(/{{property}}/g,"1 Cobham · Room 1").replace(/{{due_date}}/g,"1 August 2026").replace(/{{timing}}/g,"in five days").replace(/{{sender_name}}/g,settings.senderName||"PropertyOS");
  return <div className="content reminder-centre">
    <section className="reminder-hero panel">
      <div><span>AUTOMATED RENT COLLECTION</span><h2>Friendly reminders, sent at the right time.</h2><p>PropertyOS emails unpaid tenants five days and one day before their monthly rent is due. Every send is recorded and duplicate reminders are blocked.</p></div>
      <label className="master-switch"><input type="checkbox" disabled={!configured} checked={settings.enabled} onChange={e=>{const next={...settings,enabled:e.target.checked};setSettings(next);void save(next)}}/><span/><b>{settings.enabled?"Reminders on":"Reminders off"}</b></label>
    </section>
    {!configured&&<div className="reminder-alert"><Icon name="bell" size={18}/><div><b>Connect Gmail to send reminders</b><p>Set up Gmail once, then PropertyOS will only use permission to send rent reminders; it cannot read your inbox.</p></div><button className="btn primary" onClick={()=>setGmailSetupOpen(true)}>Set up Gmail</button></div>}
    {message&&<div className={`reminder-message ${state==="error"?"bad":"good"}`}>{message}</div>}
    <div className="reminder-grid">
      <section className="panel reminder-settings">
        <div className="workspace-section-head"><div><span>DELIVERY RULES</span><h2>Reminder schedule</h2><p>Applied to every active tenancy in {portfolio}.</p></div></div>
        <div className="reminder-rule"><span className="rule-day">5</span><div><b>Five days before</b><small>Gives the tenant time to prepare the payment.</small></div><input aria-label="Five-day reminder" type="checkbox" checked={settings.fiveDayEnabled} onChange={e=>setSettings({...settings,fiveDayEnabled:e.target.checked})}/></div>
        <div className="reminder-rule"><span className="rule-day">1</span><div><b>One day before</b><small>A final friendly reminder before rent is due.</small></div><input aria-label="One-day reminder" type="checkbox" checked={settings.oneDayEnabled} onChange={e=>setSettings({...settings,oneDayEnabled:e.target.checked})}/></div>
        <div className="reminder-fields"><label>Sender name<input value={settings.senderName} onChange={e=>setSettings({...settings,senderName:e.target.value})}/></label><label>Replies go to<input type="email" value={settings.replyTo} onChange={e=>setSettings({...settings,replyTo:e.target.value})} placeholder="landlord@example.com"/></label></div>
        <div className="reminder-actions"><button className="btn primary" disabled={state==="saving"} onClick={()=>void save()}>{state==="saving"?"Saving…":"Save reminder settings"}</button><button className="btn secondary" disabled={!configured||state==="saving"} onClick={()=>void sendTestEmail()}>Send test email</button></div>
      </section>
      <section className="panel reminder-preview">
        <div className="preview-head"><span>EMAIL PREVIEW</span><button className="send-reminder" onClick={()=>setTemplateOpen(true)}>Edit email</button></div><small className="email-subject">Subject: {preview(settings.emailSubject)}</small><div className="email-preview"><div className="email-brand">{settings.senderName||"PropertyOS"}</div><div className="email-body">{preview(settings.emailBody).split(/\n\s*\n/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div></div>
      </section>
    </div>
    <section className="panel table-panel reminder-tenants"><div className="workspace-section-head"><div><span>TENANT COVERAGE</span><h2>{eligible.length} tenants ready for reminders</h2><p>{missing.length?`${missing.length} ${missing.length===1?"tenancy needs":"tenancies need"} an email address.`:"Every active tenancy has an email address."}</p></div></div><table><thead><tr><th>Tenant</th><th>Property</th><th>Email</th><th>Rent</th><th>Next due</th><th></th></tr></thead><tbody>{tenancies.map(t=><tr key={t.id}><td><b>{t.tenant}</b></td><td>{t.property} · {t.unit}</td><td>{t.email||<span className="missing-email">Email required</span>}</td><td>{money(t.rent)}</td><td>{t.nextDue}</td><td><button className="send-reminder" disabled={!configured||!t.email||state==="saving"} onClick={()=>void sendNow(t)}>Send now</button></td></tr>)}</tbody></table></section>
    {history.length>0&&<section className="panel reminder-history"><div className="workspace-section-head"><div><span>DELIVERY HISTORY</span><h2>Recent reminders</h2></div></div>{history.map((item,index)=><div className="history-row" key={`${item.sentAt}-${index}`}><span className={item.status==="sent"?"history-ok":"history-failed"}><Icon name={item.status==="sent"?"shield":"bell"} size={16}/></span><div><b>{item.tenantName||item.recipientEmail}</b><small>{item.daysBefore}-day reminder · {new Date(item.sentAt+"Z").toLocaleString("en-GB")}</small></div><Status label={item.status==="sent"?"Active":"Overdue"}/></div>)}</section>}
    {gmailSetupOpen&&<div className="modal-wrap"><div className="modal"><div className="modal-head"><div><span>GMAIL REMINDERS</span><h2>Finish Gmail setup</h2></div><button onClick={()=>setGmailSetupOpen(false)}><Icon name="close"/></button></div><form onSubmit={saveGmailSetup}><p className="field-help">Paste the Client secret from Google Cloud → Google Auth Platform → Clients → your PropertyOS client. It is encrypted before it is stored and is never shown again.</p><label>Google client secret<input type="password" value={gmailSecret} onChange={e=>setGmailSecret(e.target.value)} required autoComplete="off"/></label>{gmailSetupError&&<p className="form-error">{gmailSetupError}</p>}<FormButtons onCancel={()=>setGmailSetupOpen(false)} label="Save securely and connect Gmail"/></form></div></div>}
    {templateOpen&&<div className="modal-wrap"><div className="modal"><div className="modal-head"><div><span>REMINDER EMAIL</span><h2>Edit email template</h2></div><button onClick={()=>setTemplateOpen(false)}><Icon name="close"/></button></div><p className="field-help">Use the placeholders below once; PropertyOS replaces them separately for every tenant.</p><label>Subject<input value={settings.emailSubject} onChange={e=>setSettings({...settings,emailSubject:e.target.value})}/></label><label>Email message<textarea rows={10} value={settings.emailBody} onChange={e=>setSettings({...settings,emailBody:e.target.value})}/></label><p className="field-help">Available: {"{{tenant_name}}, {{rent}}, {{property}}, {{due_date}}, {{timing}}, {{sender_name}}"}</p><div className="form-buttons"><button className="btn secondary" onClick={()=>setSettings({...settings,emailSubject:defaultReminderSubject,emailBody:defaultReminderBody})}>Reset to default</button><button className="btn primary" onClick={()=>{void save(settings);setTemplateOpen(false)}}>Save email template<Icon name="arrow" size={17}/></button></div></div></div>}
  </div>
}

function ExpensesPage({transactions,recurringLoans,onMaintenance,onLoan,onUpdate,onDelete}:{transactions:Transaction[];recurringLoans:RecurringLoan[];onMaintenance:()=>void;onLoan:()=>void;onUpdate:(id:number,patch:Partial<Transaction>)=>void;onDelete:(id:number)=>void}){
  const [section,setSection]=useState<"maintenance"|"repeating">("maintenance");
  const maintenance=transactions.filter(t=>t.kind==="expense"&&/maintenance|repair|plumbing|electric|gas|decorating/i.test(t.category));
  const maintenanceTotal=maintenance.reduce((sum,item)=>sum+item.amount,0);
  const loanTotal=recurringLoans.reduce((sum,item)=>sum+item.amount,0);
  const nextLoan=recurringLoans.slice().sort((a,b)=>a.nextPayment.localeCompare(b.nextPayment))[0];
  return <div className="content expenses-page"><section className="account-stats"><article><span>Maintenance recorded</span><strong>{money(maintenanceTotal)}</strong><small>{maintenance.length} one-off costs</small></article><article><span>Monthly repeating payments</span><strong>{money(loanTotal)}</strong><small>{recurringLoans.length} active commitments</small></article><article><span>Next loan payment</span><strong>{nextLoan?money(nextLoan.amount):"—"}</strong><small>{nextLoan?new Date(nextLoan.nextPayment+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}):"Add a repeating payment"}</small></article></section><div className="toolbar"><div className="segmented expense-tabs"><button className={section==="maintenance"?"active":""} onClick={()=>setSection("maintenance")}>Maintenance</button><button className={section==="repeating"?"active":""} onClick={()=>setSection("repeating")}>Repeating & loans</button></div><button className="btn primary" onClick={section==="maintenance"?onMaintenance:onLoan}><Icon name="plus" size={17}/>{section==="maintenance"?"Log maintenance":"Add repeating payment"}</button></div>{section==="maintenance"?<div className="panel table-panel"><div className="ledger-title"><div><h2>Maintenance expenses</h2><span>One-off repairs and property upkeep. Mark capital expenditure only where your accountant agrees.</span></div><b>{money(maintenanceTotal)}</b></div><table><thead><tr><th>Work / expense</th><th>Property</th><th>Category</th><th>Tax treatment</th><th>Date</th><th className="right">Amount</th><th></th></tr></thead><tbody>{maintenance.map(item=>{const tax=/capital/i.test(item.category)?"Capital":item.vatTreatment==="VAT review"?"VAT review":"Revenue";return <tr key={item.id}><td><b>{item.description}</b></td><td>{item.property}</td><td><span className="category">{item.category}</span></td><td><select aria-label={`Tax treatment for ${item.description}`} value={tax} onChange={e=>{const value=e.target.value;onUpdate(item.id,{category:value==="Capital"?"Capital improvement":item.category.replace(/^Capital improvement$/,"Maintenance"),vatTreatment:value==="VAT review"?"VAT review":"No VAT"})}}><option>Revenue</option><option>Capital</option><option>VAT review</option></select></td><td>{item.date}</td><td className="right amount expense">−{money(item.amount)}</td><td className="expense-actions"><button onClick={()=>{const amount=window.prompt("New amount (£)",String(item.amount));if(amount!==null&&!Number.isNaN(Number(amount)))onUpdate(item.id,{amount:Number(amount)})}}>Edit</button><button className="delete-link" onClick={()=>{if(window.confirm(`Delete ${item.description}?`))onDelete(item.id)}}>Delete</button></td></tr>})}</tbody></table>{!maintenance.length&&<div className="workspace-empty"><Icon name="tool" size={28}/><b>No maintenance costs yet</b><p>Log repairs and upkeep here.</p></div>}</div>:<div className="panel table-panel repeating-table"><div className="ledger-title"><div><h2>Repeating payments</h2><span>Monthly loans, mortgages and selected recurring costs</span></div><b>{money(loanTotal)} / month</b></div><table><thead><tr><th>Amount</th><th>Repeat every</th><th>Next bill date</th><th>Category</th><th>Unit / property</th><th>Supplier</th><th>Reference</th></tr></thead><tbody>{recurringLoans.slice().sort((a,b)=>a.nextPayment.localeCompare(b.nextPayment)).map(item=><tr key={item.id}><td className="amount expense">{money(item.amount)}</td><td>1 Month</td><td>{new Date(item.nextPayment+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit",month:"2-digit",year:"numeric"})}</td><td><span className="category">{item.category}</span></td><td>{item.property}</td><td>{item.supplier}</td><td>{item.reference||"—"}</td></tr>)}</tbody></table>{!recurringLoans.length&&<div className="workspace-empty"><Icon name="pound" size={28}/><b>No repeating payments yet</b><p>Add your monthly mortgage and loan commitments here.</p></div>}</div>}</div>
}

function RentCollection({tenancies,onUpdate,onRecordPayment}:{tenancies:Tenancy[];onUpdate:(tenant:Tenancy,month:string,received:boolean)=>void;onRecordPayment:()=>void}) {
  const now = new Date();
  const [month,setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`);
  const [search,setSearch] = useState("");
  const visible = tenancies.filter(item => `${item.tenant} ${item.property} ${item.unit}`.toLowerCase().includes(search.toLowerCase()));
  const paid = visible.filter(item=>item.status==="Paid");
  const overdue = visible.filter(item=>item.status==="Overdue");
  const expected = visible.reduce((sum,item)=>sum+item.rent,0);
  const received = paid.reduce((sum,item)=>sum+item.rent,0);
  const outstanding = expected-received;
  return <div className="content rent-collection-page">
    <section className="collection-hero panel"><div><span>MONTHLY COLLECTIONS</span><h2>{monthLabel(month)}</h2><p>Tick a tenant as paid to record their expected rent. Marking it unpaid keeps their income record intact, so your accounting trail is never deleted.</p></div><label>Collection month<input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></label></section>
    <section className="collection-stats"><article><span>Expected rent</span><strong>{money(expected)}</strong><small>{visible.length} active tenancies</small></article><article><span>Received</span><strong className="income">{money(received)}</strong><small>{paid.length} marked as paid</small></article><article><span>Outstanding</span><strong className={outstanding>0?"expense":"income"}>{money(outstanding)}</strong><small>{overdue.length ? `${overdue.length} overdue` : "No overdue payments"}</small></article><article><span>Collection rate</span><strong>{expected?`${Math.round(received/expected*100)}%`:"—"}</strong><small>For {monthLabel(month)}</small></article></section>
    <section className="panel collection-ready"><Icon name="bank" size={20}/><div><b>Bank matching is ready for the next stage</b><p>When your bank feed is connected, PropertyOS will compare payer name, amount and reference against this list and flag unmatched, short or unexpected payments.</p></div></section>
    <section className="panel table-panel collection-table"><div className="ledger-title"><div><h2>Tenant payment checklist</h2><span>Use the checklist to keep the month accurate.</span></div><button className="btn primary" onClick={onRecordPayment}><Icon name="plus" size={16}/>Record payment</button></div><div className="collection-toolbar"><div className="search"><Icon name="search"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tenant or property…"/></div><span>{paid.length} of {visible.length} paid</span></div><table><thead><tr><th>Received</th><th>Tenant</th><th>Property & unit</th><th>Due date</th><th className="right">Rent due</th><th>Status</th></tr></thead><tbody>{visible.map(tenant=>{const due=dueDateForMonth(month,tenant.dueDay);const checked=tenant.status==="Paid";return <tr key={tenant.id}><td><label className="payment-check"><input type="checkbox" checked={checked} onChange={e=>onUpdate(tenant,month,e.target.checked)}/><span>{checked?"Paid":"Mark paid"}</span></label></td><td><div className="tenant"><span>{tenant.initials}</span><b>{tenant.tenant}</b></div></td><td><b>{tenant.property}</b><small>{tenant.unit}</small></td><td>{due.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})}</td><td className="right amount">{money(tenant.rent)}</td><td><Status label={tenant.status}/></td></tr>})}</tbody></table>{!visible.length&&<div className="workspace-empty"><Icon name="users" size={28}/><b>No active tenancies match your search</b><p>Add a tenancy first, then it will appear in this collection checklist.</p></div>}</section>
  </div>
}

function Accounting({transactions,balance,revenue,expenses,onExpense,onPayment,onUpdate,onDelete}:{transactions:Transaction[];balance:number;revenue:number;expenses:number;onExpense:()=>void;onPayment:()=>void;onUpdate:(id:number,patch:Partial<Transaction>)=>void;onDelete:(id:number)=>void}) { const reconciled=transactions.filter(t=>t.reconciled).length; return <div className="content"><section className="account-stats"><article><span>Running balance</span><strong>{money(balance)}</strong><small>Across current ledger</small></article><article><span>Income recorded</span><strong className="green">{money(revenue)}</strong><small>This period</small></article><article><span>Expenses recorded</span><strong className="red">{money(expenses)}</strong><small>This period</small></article><article><span>Reconciled</span><strong>{reconciled}/{transactions.length}</strong><small>Marked against statement</small></article></section><div className="toolbar align-end"><div/><div className="button-pair"><button className="btn secondary" onClick={onExpense}><Icon name="receipt" size={17}/>Log expense</button><button className="btn primary" onClick={onPayment}><Icon name="plus" size={17}/>Record rent</button></div></div><div className="panel table-panel accounting-table"><div className="ledger-title"><div><h2>Transaction ledger</h2><span>Mark cleared records as reconciled once they match your bank statement.</span></div><span>{transactions.length} entries</span></div><table><thead><tr><th>Reconciled</th><th>Date</th><th>Description</th><th>Category / tax</th><th>Property</th><th className="right">Amount</th><th></th></tr></thead><tbody>{transactions.map(t=><tr key={t.id}><td><label className="check-label"><input type="checkbox" checked={Boolean(t.reconciled)} onChange={e=>onUpdate(t.id,{reconciled:e.target.checked})}/><span>{t.reconciled?"Yes":"No"}</span></label></td><td>{t.date}</td><td><b>{t.description}</b></td><td><span className="category">{t.category}</span><small>{t.vatTreatment||"No VAT"}</small></td><td>{t.property}</td><td className={`right amount ${t.kind}`}>{t.kind==="income"?"+":"−"}{money(t.amount)}</td><td className="expense-actions">{t.kind==="expense"&&<><button onClick={()=>{const amount=window.prompt("New amount (£)",String(t.amount));if(amount!==null&&!Number.isNaN(Number(amount)))onUpdate(t.id,{amount:Number(amount)})}}>Edit</button><button className="delete-link" onClick={()=>{if(window.confirm(`Delete ${t.description}?`))onDelete(t.id)}}>Delete</button></>}</td></tr>)}</tbody></table></div></div> }

function Compliance({rows}:{rows:Compliance[]}) { const counts={Active:rows.filter(r=>r.status==="Active").length,Soon:rows.filter(r=>r.status==="Expiring soon").length,Overdue:rows.filter(r=>r.status==="Overdue").length}; return <div className="content"><section className="compliance-summary"><article className="active"><Icon name="shield" size={25}/><div><strong>{counts.Active}</strong><span>Active certificates</span></div></article><article className="soon"><Icon name="bell" size={25}/><div><strong>{counts.Soon}</strong><span>Expiring soon</span></div></article><article className="overdue"><Icon name="receipt" size={25}/><div><strong>{counts.Overdue}</strong><span>Overdue tasks</span></div></article></section><div className="panel table-panel"><table><thead><tr><th>Certificate</th><th>Property</th><th>Coverage</th><th>Expiry date</th><th>Status</th></tr></thead><tbody>{rows.map(c=><tr key={c.id}><td><div className="cert"><span><Icon name="shield"/></span><b>{c.type}</b></div></td><td><b>{c.property}</b></td><td>{c.unit}</td><td>{c.expiry}</td><td><Status label={c.status}/></td></tr>)}</tbody></table></div></div> }

function IncomePage({tenancies,onPayment}:{tenancies:Tenancy[];onPayment:()=>void}){
  const [search,setSearch]=useState("");
  const expected=tenancies.reduce((sum,t)=>sum+t.rent,0);
  const collected=tenancies.filter(t=>t.status==="Paid").reduce((sum,t)=>sum+t.rent,0);
  const outstanding=tenancies.filter(t=>t.status!=="Paid");
  const rows=tenancies.filter(t=>`${t.tenant} ${t.property} ${t.unit} ${t.status}`.toLowerCase().includes(search.toLowerCase()));
  const percentage=expected?Math.round(collected/expected*1000)/10:0;
  return <div className="content"><section className="account-stats"><article><span>Expected this month</span><strong>{money(expected)}</strong><small>Across {tenancies.length} active {tenancies.length===1?"tenancy":"tenancies"}</small></article><article><span>Collected</span><strong>{money(collected)}</strong><small>{percentage}% of expected rent</small></article><article><span>Outstanding</span><strong>{money(outstanding.reduce((sum,t)=>sum+t.rent,0))}</strong><small>{outstanding.length} {outstanding.length===1?"payment needs":"payments need"} attention</small></article></section><div className="toolbar"><div className="search"><Icon name="search"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search income…"/></div><button className="btn primary" onClick={onPayment}><Icon name="plus" size={17}/>Record rent</button></div><div className="panel table-panel"><table><thead><tr><th>Tenant</th><th>Property</th><th>Due date</th><th>Amount</th><th>Status</th></tr></thead><tbody>{rows.map(t=><tr key={t.id}><td><b>{t.tenant}</b></td><td>{t.property} · {t.unit}</td><td>{t.nextDue}</td><td>{money(t.rent)}</td><td><Status label={t.status}/></td></tr>)}</tbody></table>{!rows.length&&<div className="workspace-empty"><Icon name="receipt" size={28}/><b>No income records found</b><p>Add a tenancy or change your search.</p></div>}</div></div>
}

const moduleData: Record<string,{icon:string;action:string;stats:[string,string,string][];columns:string[];rows:string[][]}> = {
  Income:{icon:"plus",action:"Record rent",stats:[["Expected this month","£12,310","Across 14 occupied units"],["Collected","£9,770","79.4% of expected rent"],["Outstanding","£2,540","3 payments need attention"]],columns:["Tenant","Property","Due date","Amount","Status"],rows:[["Daniel Okafor","Westbridge House · Room 2","01 Jul 2026","£700","Overdue"],["Maya Patel","Maple Court · Flat 2","05 Aug 2026","£1,050","Due"],["Lewis Grant","The Foundry · Room 5","01 Jul 2026","£790","Overdue"]]},
  Expenses:{icon:"receipt",action:"Log expense",stats:[["Expenses this month","£650","4 recorded transactions"],["Maintenance","£310","47.7% of total costs"],["Net cash flow","£9,120","After recorded expenses"]],columns:["Expense","Property","Category","Date","Amount"],rows:[["Boiler service","Maple Court","Repairs","22 Jul 2026","£185"],["Buildings insurance","The Foundry","Insurance","18 Jul 2026","£340"],["Electrical callout","Westbridge House","Maintenance","12 Jul 2026","£125"]]},
  Banking:{icon:"bank",action:"Import statement",stats:[["Portfolio balance","£24,680","Across 3 connected accounts"],["To reconcile","8","Unmatched transactions"],["Last synchronised","Today","09:42 via Open Banking"]],columns:["Account","Bank","Balance","Last feed","Status"],rows:[["Rental account","Starling Bank","£14,285","Today, 09:42","Connected"],["Property reserve","Lloyds Bank","£8,960","Today, 08:15","Connected"],["Deposits account","Barclays","£1,435","Yesterday","Review"]]},
  Mortgages:{icon:"pound",action:"Add mortgage",stats:[["Total borrowing","£892,000","Across 4 mortgages"],["Weighted rate","5.31%","Interest-only portfolio"],["Next refinance","92 days","Westbridge House"]],columns:["Property","Lender","Balance","Rate","Fix ends"],rows:[["Westbridge House","The Mortgage Works","£286,000","5.09%","24 Oct 2026"],["Maple Court","Paragon","£235,000","5.42%","18 Mar 2028"],["The Foundry","BM Solutions","£245,000","5.19%","07 Jun 2029"],["Oakfield Terrace","Kent Reliance","£126,000","5.71%","12 Jan 2028"]]},
  Reports:{icon:"report",action:"Create report",stats:[["Gross yield","7.2%","+0.4% year on year"],["Occupancy","87.5%","14 of 16 units occupied"],["Net monthly cash flow","£4,860","39.5% operating margin"]],columns:["Report","Period","Last generated","Format","Status"],rows:[["Portfolio performance","Jul 2026","24 Jul 2026","PDF","Ready"],["Income & expenditure","Q2 2026","01 Jul 2026","Spreadsheet","Ready"],["Tax summary","2025/26","18 Apr 2026","PDF","Ready"]]},
  Communications:{icon:"message",action:"New message",stats:[["Unread","4","Across tenants and contractors"],["Open threads","9","3 need a reply today"],["Messages this month","38","92% replied within 24h"]],columns:["Contact","Subject","Property","Last message","Status"],rows:[["Daniel Okafor","July rent payment","Westbridge House","25 mins ago","Unread"],["Peak Plumbing","Boiler service report","Maple Court","2 hours ago","Unread"],["Maya Patel","Parking permit","Maple Court","Yesterday","Replied"]]},
  Events:{icon:"calendar",action:"Add event",stats:[["Next 7 days","5","Portfolio events"],["Inspections","2","One due tomorrow"],["Renewals this month","3","Certificates and tenancies"]],columns:["Event","Property","Date","Time","Status"],rows:[["Routine inspection","Oakfield Terrace","27 Jul 2026","10:30","Confirmed"],["Gas Safety visit","Westbridge House","29 Jul 2026","14:00","Confirmed"],["Tenancy review","Maple Court · Flat 2","02 Aug 2026","11:00","Pending"]]},
  Contacts:{icon:"contact",action:"Add contact",stats:[["Total contacts","31","Tenants, suppliers and advisers"],["Active tenants","14","Across 4 properties"],["Preferred suppliers","7","Verified contractors"]],columns:["Contact","Type","Company / property","Phone","Status"],rows:[["Peak Plumbing","Contractor","Peak Property Services","0115 555 0134","Preferred"],["Sophie Turner","Tenant","Westbridge House · Room 1","07700 900 142","Active"],["Laura Bennett","Accountant","Bennett & Co","0115 555 0198","Active"]]},
  Files:{icon:"file",action:"Upload file",stats:[["Documents","86","Across all properties"],["Expiring soon","2","Certificates need renewal"],["Storage used","148 MB","Of 5 GB available"]],columns:["Document","Property","Category","Updated","Status"],rows:[["Gas Safety Certificate 2026","Westbridge House","Compliance","12 Aug 2025","Expiring soon"],["Signed tenancy — Sophie Turner","Westbridge House","Tenancies","03 Jan 2026","Current"],["Buildings insurance policy","The Foundry","Insurance","18 Jul 2026","Current"]]},
};

function Maintenance({properties,issues,contractors,onAdd,onUpdate}:{properties:Property[];issues:MaintenanceIssue[];contractors:Contractor[];onAdd:(issue:MaintenanceIssue)=>void;onUpdate:(issue:MaintenanceIssue)=>void}){
  const [filter,setFilter]=useState("All");
  const [showForm,setShowForm]=useState(false);
  const [selectedIssue,setSelectedIssue]=useState<MaintenanceIssue|null>(null);
  const [propertySearch,setPropertySearch]=useState("");
  const [sending,setSending]=useState(false);
  const [emailError,setEmailError]=useState("");
  const visible=filter==="All"?issues:issues.filter(i=>i.priority===filter);
  const matches=properties.filter(p=>`${p.name} ${p.address}`.toLowerCase().includes(propertySearch.toLowerCase())).slice(0,7);
  const tradeFor=(category?:string):Contractor["trade"]=>/gas|boiler|heating/i.test(category||"")?"Gas":/electric|eicr|socket/i.test(category||"")?"Electrical":/plumb|water|leak|drain/i.test(category||"")?"Plumbing":"General";
  const suggested=selectedIssue?contractors.filter(c=>c.approved&&c.trade===tradeFor(selectedIssue.category)):[];
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const f=new FormData(e.currentTarget),property=properties.find(p=>p.name===String(f.get("property")));
    if(!property)return;
    onAdd({id:Date.now(),property:property.name,unit:String(f.get("unit")).trim(),title:String(f.get("title")).trim(),description:String(f.get("description")).trim(),priority:String(f.get("priority")) as MaintenanceIssue["priority"],tenant:String(f.get("tenant")).trim(),status:"New",reported:"Reported just now"});
    setShowForm(false);setPropertySearch("");
  }
  async function approve(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!selectedIssue||sending)return;
    const f=new FormData(e.currentTarget),email=String(f.get("contractorEmail")).trim(),message=String(f.get("message")).trim();
    if(!email){setEmailError("Enter the contractor's email address to send this request.");return;}
    setSending(true);setEmailError("");
    try {
      const response=await fetch("/api/maintenance",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"send-contractor-email",contractorEmail:email,subject:`${selectedIssue.category||"Maintenance"} issue — ${selectedIssue.property}`,message})});
      const result=await response.json();
      if(!response.ok||!result.ok)throw new Error(result.error||"Contractor email could not be sent.");
      onUpdate({...selectedIssue,status:"In progress",reported:"Contractor emailed just now"});
      setSelectedIssue(null);
    } catch(error) { setEmailError(error instanceof Error?error.message:"Contractor email could not be sent."); }
    finally { setSending(false); }
  }
  return <div className="content"><section className="account-stats"><article><span>Pending approval</span><strong>{issues.filter(i=>i.status==="New").length}</strong><small>Tenant requests awaiting review</small></article><article><span>In progress</span><strong className="green">{issues.filter(i=>i.status==="In progress").length}</strong><small>Active contractor workflows</small></article><article><span>Approved contractors</span><strong>{contractors.filter(c=>c.approved).length}</strong><small>Matched automatically by trade</small></article></section><div className="toolbar"><div className="segmented">{["All","Urgent","High","Routine"].map(x=><button className={filter===x?"active":""} onClick={()=>setFilter(x)} key={x}>{x}</button>)}</div><button className="btn primary" onClick={()=>setShowForm(true)}><Icon name="plus" size={17}/>Log issue</button></div><div className="issue-grid">{visible.map(i=><article className={`issue-card ${i.status==="New"?"pending":""}`} key={i.id}><div className="issue-top"><span className={`priority ${i.priority.toLowerCase()}`}>{i.category||i.priority}</span><Status label={i.status==="In progress"?"Due":"Active"}/></div><h2>{i.title}</h2><p>{i.property}{i.unit?` · ${i.unit}`:""}</p>{i.description&&<p className="issue-description">{i.description}</p>}<div className="issue-meta">{i.tenant&&<span><Icon name="users" size={15}/>{i.tenant}{i.phone?` · ${i.phone}`:""}</span>}<span><Icon name="calendar" size={15}/>{i.reported}</span></div>{i.status==="New"?<div className="approval-actions"><button className="reject" onClick={()=>onUpdate({...i,status:"Resolved",title:`Rejected — ${i.title}`})}>Reject</button><button className="approve" onClick={()=>{setEmailError("");setSelectedIssue(i)}}>Approve & email</button></div>:<button>Open maintenance workflow <Icon name="arrow" size={15}/></button>}</article>)}</div>{showForm&&<div className="modal-wrap" onMouseDown={e=>{if(e.currentTarget===e.target)setShowForm(false)}}><div className="modal maintenance-modal"><div className="modal-head"><div><span>MAINTENANCE</span><h2>Log an issue</h2></div><button onClick={()=>setShowForm(false)}><Icon name="close"/></button></div><form onSubmit={submit}><label>Search and select property<input name="property" required list="maintenance-properties" value={propertySearch} onChange={e=>setPropertySearch(e.target.value)} autoComplete="off" placeholder="Start typing a property name or address…"/><datalist id="maintenance-properties">{matches.map(p=><option key={p.id} value={p.name}>{p.address}</option>)}</datalist><small className="field-help">{propertySearch&&!properties.some(p=>p.name===propertySearch)?"Choose a property from the matching list.":"The issue will be linked to this property."}</small></label><div className="field-grid"><label>Unit or room<input name="unit" placeholder="e.g. Flat 2 or Room 4"/></label><label>Priority<select name="priority"><option>Routine</option><option>High</option><option>Urgent</option></select></label></div><label>Issue title<input name="title" required placeholder="e.g. Boiler not working"/></label><label>Description<textarea name="description" required placeholder="Describe the problem and any immediate risk…"/></label><label>Tenant or reporter (optional)<input name="tenant" placeholder="Name of tenant or reporter"/></label><FormButtons onCancel={()=>setShowForm(false)} label="Save issue"/></form></div></div>}{selectedIssue&&<div className="modal-wrap"><div className="modal maintenance-modal"><div className="modal-head"><div><span>APPROVE REQUEST</span><h2>Email the {selectedIssue.category?.toLowerCase()||"maintenance"} contractor</h2></div><button onClick={()=>setSelectedIssue(null)}><Icon name="close"/></button></div><form onSubmit={approve}><div className="contractor-route"><b>{selectedIssue.property}{selectedIssue.unit?` · ${selectedIssue.unit}`:""}</b><span>{selectedIssue.category||"General maintenance"} · {selectedIssue.priority}</span></div><label>Approved {tradeFor(selectedIssue.category)} contractor{suggested.length?<select name="contractorEmail" defaultValue={suggested[0].email}>{suggested.map(c=><option key={c.id} value={c.email}>{c.name} · {c.company} · {c.email}</option>)}</select>:<input name="contractorEmail" type="email" required placeholder="No approved match — enter contractor email"/>}</label><small className="field-help">{suggested.length?`The first approved ${tradeFor(selectedIssue.category).toLowerCase()} contractor is selected automatically. You can choose another approved match.`:"No approved contractor matches this trade yet. Add one in Contacts before sending future requests."}</small><label>Message<textarea name="message" required defaultValue={`Please provide a quote for this ${selectedIssue.category?.toLowerCase()||"maintenance"} issue at ${selectedIssue.property}${selectedIssue.unit?`, ${selectedIssue.unit}`:""}.\n\n${selectedIssue.title}\n${selectedIssue.description}\n\nTenant: ${selectedIssue.tenant}${selectedIssue.phone?` (${selectedIssue.phone})`:""}\nAccess: ${selectedIssue.access||"Contact tenant first"}${selectedIssue.accessTimes?`\nPreferred times: ${selectedIssue.accessTimes}`:""}\n\nPlease do not contact the tenant directly. Reply to PropertyOS with your availability and quote.`}/></label>{emailError&&<p className="import-error">{emailError}</p>}<small className="field-help">When approved, PropertyOS sends this email directly from your connected Gmail account. The issue moves to In progress only after the email is accepted.</small><FormButtons onCancel={()=>setSelectedIssue(null)} label={sending?"Sending email…":"Approve & send email"}/></form></div></div>}</div>
}

type ReportView = "Overview" | "Property performance" | "Cash flow" | "Tax year" | "Operations";

function ReportsPage({properties,tenancies,transactions,recurringLoans,compliance,issues,period,setPeriod}:{properties:Property[];tenancies:Tenancy[];transactions:Transaction[];recurringLoans:RecurringLoan[];compliance:Compliance[];issues:MaintenanceIssue[];period:PnlPeriod;setPeriod:(period:PnlPeriod)=>void}) {
  const [view,setView]=useState<ReportView>("Overview");
  const inPeriod=(date:string)=>{const d=localDate(date),start=localDate(period.start),end=localDate(period.end);return Boolean(d&&start&&end&&d>=start&&d<=end)};
  const pnl=getProfitAndLoss(transactions,recurringLoans,period);
  const months=countCalendarMonths(period.start,period.end);
  const incomes=transactions.filter(item=>item.kind==="income"&&inPeriod(item.date));
  const expenses=transactions.filter(item=>item.kind==="expense"&&inPeriod(item.date));
  const propertyRows=properties.map(property=>{
    const income=incomes.filter(item=>item.property===property.name).reduce((sum,item)=>sum+item.amount,0);
    const oneOff=expenses.filter(item=>item.property===property.name).reduce((sum,item)=>sum+item.amount,0);
    const repeating=recurringLoans.filter(item=>item.property===property.name).reduce((sum,item)=>sum+item.amount,0)*months;
    const costs=oneOff+repeating;
    return {...property,income,costs,profit:income-costs,yield:property.value?property.rent*12/property.value*100:0,occupancy:property.units?property.occupied/property.units*100:0};
  });
  const categoryRows=[...new Set(expenses.map(item=>item.category))].map(category=>({category,total:expenses.filter(item=>item.category===category).reduce((sum,item)=>sum+item.amount,0),type:"One-off"}));
  recurringLoans.forEach(item=>{const existing=categoryRows.find(row=>row.category===item.category);if(existing)existing.total+=item.amount*months;else categoryRows.push({category:item.category,total:item.amount*months,type:"Repeating"})});
  categoryRows.sort((a,b)=>b.total-a.total);
  const arrears=tenancies.filter(item=>item.status!=="Paid");
  const arrearsValue=arrears.reduce((sum,item)=>sum+item.rent,0);
  const maintenance=issues.filter(item=>item.status!=="Resolved");
  const periodText=`${period.label} · ${localDate(period.start)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})} to ${localDate(period.end)?.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}`;
  const esc=(value:unknown)=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]||char));
  const reportTable=(headings:string[],rows:string[][])=>`<table><thead><tr>${headings.map(item=>`<th>${esc(item)}</th>`).join("")}</tr></thead><tbody>${rows.length?rows.map(row=>`<tr>${row.map(item=>`<td>${esc(item)}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${headings.length}" class="empty">No records in this period.</td></tr>`}</tbody></table>`;
  function exportCsv(){
    const rows=[
      ["PropertyOS management report",periodText],[],
      ["Portfolio P&L"],["Total income",pnl.income],["Total expenses",pnl.expenses],["Net profit",pnl.profit],[],
      ["Property performance"],["Property","Income","Expenses","Net profit","Occupancy","Gross yield"],
      ...propertyRows.map(row=>[row.name,row.income,row.costs,row.profit,`${row.occupancy.toFixed(0)}%`,`${row.yield.toFixed(2)}%`]),[],
      ["Expense breakdown"],["Category","Total"],...categoryRows.map(row=>[row.category,row.total]),[],
      ["Rent collection"],["Tenant","Property & unit","Monthly rent","Status"],...tenancies.map(row=>[row.tenant,`${row.property} · ${row.unit}`,row.rent,row.status])
    ];
    const csv=rows.map(row=>row.map(value=>`"${String(value??"").replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8"});const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=`propertyos-management-report-${period.start}-to-${period.end}.csv`;link.click();URL.revokeObjectURL(link.href);
  }
  function exportPdf(){
    const win=window.open("","_blank");if(!win)return;
    const propertyTable=reportTable(["Property","Income","Expenses","Net profit","Occupancy","Gross yield"],propertyRows.map(row=>[row.name,money(row.income),money(row.costs),money(row.profit),`${row.occupancy.toFixed(0)}%`,`${row.yield.toFixed(2)}%`]));
    const costTable=reportTable(["Category","Type","Total"],categoryRows.map(row=>[row.category,row.type,money(row.total)]));
    const arrearsTable=reportTable(["Tenant","Property & unit","Due","Amount","Status"],arrears.map(row=>[row.tenant,`${row.property} · ${row.unit}`,row.nextDue,money(row.rent),row.status]));
    win.document.write(`<!doctype html><html><head><title>PropertyOS management report</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{margin:0;color:#163a31;font:10px Arial,sans-serif}h1,h2{font-family:Georgia,serif}header{background:#173f36;color:#fff;padding:24px 26px;border-radius:12px}header h1{font-size:26px;margin:6px 0}header p{margin:0;color:#d6e5de}.eyebrow{font-weight:800;letter-spacing:1.4px;font-size:8px;color:#bce57a}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}.metric{border:1px solid #d9e5df;border-radius:10px;padding:13px}.metric span{display:block;color:#70817b;font-size:8px;text-transform:uppercase;letter-spacing:.7px}.metric strong{display:block;font:22px Georgia,serif;margin-top:7px;color:#163a31}.section{margin-top:20px;break-inside:avoid}.section h2{font-size:17px;margin:0 0 5px}.section p{margin:0 0 11px;color:#667873}table{width:100%;border-collapse:collapse}th{background:#edf5f1;text-align:left;font-size:8px;text-transform:uppercase;letter-spacing:.55px;padding:9px}td{padding:9px;border-bottom:1px solid #e1e9e5}.empty{text-align:center;color:#7a8984;padding:20px}footer{margin-top:24px;padding-top:10px;border-top:1px solid #d9e5df;color:#7a8984;font-size:8px}@media print{header{border-radius:0}.section{break-inside:avoid}}</style></head><body><header><div class="eyebrow">PROPERTYOS · CONFIDENTIAL MANAGEMENT REPORT</div><h1>Portfolio performance</h1><p>${esc(periodText)}</p></header><div class="grid"><div class="metric"><span>Total income</span><strong>${esc(money(pnl.income))}</strong></div><div class="metric"><span>Total expenses</span><strong>${esc(money(pnl.expenses))}</strong></div><div class="metric"><span>Net profit</span><strong>${esc(money(pnl.profit))}</strong></div></div><section class="section"><h2>Executive summary</h2><p>${properties.length} active properties · ${tenancies.length} active tenancies · ${arrears.length} rents requiring attention · ${maintenance.length} open maintenance requests.</p></section><section class="section"><h2>Property performance</h2>${propertyTable}</section><section class="section"><h2>Expense breakdown</h2>${costTable}</section><section class="section"><h2>Rent collection requiring attention</h2>${arrearsTable}</section><section class="section"><h2>Compliance & maintenance</h2><p>${compliance.filter(item=>item.status==="Overdue").length} overdue certificates, ${compliance.filter(item=>item.status==="Expiring soon").length} expiring soon, and ${maintenance.length} unresolved maintenance requests.</p></section><footer>Generated by PropertyOS on ${esc(new Date().toLocaleString("en-GB"))}. This bookkeeping report is not tax, accounting, lending or legal advice.</footer><script>window.onload=()=>window.print()</script></body></html>`);win.document.close();
  }
  const tabs:ReportView[]=["Overview","Property performance","Cash flow","Tax year","Operations"];
  const monthlyNet=propertyRows.reduce((sum,row)=>sum+row.profit,0);
  return <div className="content reports-page">
    <section className="reports-hero panel"><div><span>LIVE PORTFOLIO REPORTING</span><h2>Reports that follow your real records</h2><p>Every figure comes from your saved rent, expenses, recurring payments, tenancies, maintenance and compliance records.</p></div><div className="reports-actions"><button className="btn secondary" onClick={exportCsv}><Icon name="file" size={16}/>Export CSV</button><button className="btn primary" onClick={exportPdf}><Icon name="file" size={16}/>Print / save PDF</button></div></section>
    <section className="panel reports-period"><PnlPeriodSelector period={period} onChange={setPeriod}/><small>Your PDF uses this selected period and the same portfolio data.</small></section>
    <nav className="report-tabs" aria-label="Report type">{tabs.map(item=><button key={item} className={view===item?"active":""} onClick={()=>setView(item)}>{item}</button>)}</nav>
    {view==="Overview"&&<><section className="report-kpis"><article><span>Total income</span><strong className="income">{money(pnl.income)}</strong><small>{incomes.length} recorded receipts</small></article><article><span>Total expenses</span><strong className="expense">{money(pnl.expenses)}</strong><small>{expenses.length} one-off · {recurringLoans.length} repeating</small></article><article className={pnl.profit>=0?"good":"bad"}><span>Net profit</span><strong>{money(pnl.profit)}</strong><small>{pnl.margin.toFixed(1)}% profit margin</small></article><article><span>Rent to chase</span><strong>{money(arrearsValue)}</strong><small>{arrears.length} tenancy payments</small></article></section><section className="report-grid"><article className="panel report-summary"><PanelTitle title="Portfolio position" subtitle="An at-a-glance management view"/><div className="report-lines"><div><span>Active properties</span><b>{properties.length}</b></div><div><span>Occupied units</span><b>{properties.reduce((sum,item)=>sum+item.occupied,0)} / {properties.reduce((sum,item)=>sum+item.units,0)}</b></div><div><span>Open maintenance</span><b>{maintenance.length}</b></div><div><span>Compliance attention</span><b>{compliance.filter(item=>item.status!=="Active").length}</b></div></div></article><article className="panel report-summary"><PanelTitle title="Finance commitments" subtitle="Recurring costs included in this period"/><div className="report-lines"><div><span>Repeating payments</span><b>{money(pnl.recurringExpenses)}</b></div><div><span>Monthly run rate</span><b>{money(recurringLoans.reduce((sum,item)=>sum+item.amount,0))}</b></div><div><span>Portfolio cash movement</span><b className={monthlyNet>=0?"positive":"negative"}>{money(pnl.profit)}</b></div><div><span>Period length</span><b>{months} calendar months</b></div></div></article></section></>}
    {view==="Property performance"&&<section className="panel table-panel report-table"><div className="ledger-title"><div><h2>Property performance</h2><span>Income and costs allocated to each property</span></div></div><table><thead><tr><th>Property</th><th>Occupancy</th><th>Income</th><th>Expenses</th><th>Net profit</th><th>Gross yield</th></tr></thead><tbody>{propertyRows.map(row=><tr key={row.id}><td><b>{row.name}</b><small>{row.type} · {row.units} units</small></td><td>{row.occupied}/{row.units} <small>{row.occupancy.toFixed(0)}%</small></td><td className="amount income">{money(row.income)}</td><td className="amount expense">−{money(row.costs)}</td><td className={`amount ${row.profit>=0?"income":"expense"}`}>{money(row.profit)}</td><td>{row.yield.toFixed(2)}%</td></tr>)}</tbody></table></section>}
    {view==="Cash flow"&&<><section className="report-kpis"><article><span>Cash in</span><strong className="income">{money(pnl.income)}</strong><small>Recorded receipts in period</small></article><article><span>Cash out</span><strong className="expense">{money(pnl.expenses)}</strong><small>One-off and repeating expenses</small></article><article className={pnl.profit>=0?"good":"bad"}><span>Net cash movement</span><strong>{money(pnl.profit)}</strong><small>Before tax</small></article></section><section className="panel report-summary"><PanelTitle title="Cash flow detail" subtitle="This is based on cash records, not accrual accounting."/><div className="report-lines"><div><span>Rent and other income</span><b className="positive">{money(pnl.income)}</b></div><div><span>Maintenance and repairs</span><b>−{money(pnl.maintenance)}</b></div><div><span>Other one-off costs</span><b>−{money(pnl.otherExpenses)}</b></div><div><span>Repeating finance and payments</span><b>−{money(pnl.recurringExpenses)}</b></div><div className="total"><span>Net cash movement</span><b className={pnl.profit>=0?"positive":"negative"}>{money(pnl.profit)}</b></div></div></section></>}
    {view==="Tax year"&&<><section className="tax-note"><Icon name="shield" size={18}/><div><b>Bookkeeping tax-year view</b><span>It groups your recorded income and expenses for your accountant. It does not calculate Corporation Tax, personal tax, mortgage-interest treatment, capital allowances or tax reliefs.</span></div></section><section className="report-grid"><article className="panel report-summary"><PanelTitle title="Income for accountant" subtitle={periodText}/><div className="report-lines"><div><span>Recorded income</span><b className="positive">{money(pnl.income)}</b></div><div><span>Income transactions</span><b>{incomes.length}</b></div><div><span>Properties with income</span><b>{new Set(incomes.map(item=>item.property)).size}</b></div></div></article><article className="panel report-summary"><PanelTitle title="Allowable-cost review" subtitle="Confirm categorisation with your accountant"/><div className="report-lines"><div><span>Recorded expenses</span><b>−{money(pnl.expenses)}</b></div><div><span>Maintenance / repairs</span><b>−{money(pnl.maintenance)}</b></div><div><span>Other costs</span><b>−{money(pnl.otherExpenses+pnl.recurringExpenses)}</b></div></div></article></section><section className="panel table-panel report-table"><div className="ledger-title"><div><h2>Expense categorisation</h2><span>Export the full report as CSV for your accountant</span></div></div><table><thead><tr><th>Category</th><th>Type</th><th className="right">Recorded total</th></tr></thead><tbody>{categoryRows.map(row=><tr key={row.category}><td><b>{row.category}</b></td><td>{row.type}</td><td className="right amount expense">−{money(row.total)}</td></tr>)}</tbody></table></section></>}
    {view==="Operations"&&<section className="report-grid operational"><article className="panel report-summary"><PanelTitle title="Rent collection" subtitle="Payments needing your attention"/><div className="report-lines">{arrears.length?arrears.map(row=><div key={row.id}><span>{row.tenant}<small>{row.property} · {row.unit}</small></span><b>{money(row.rent)} · {row.status}</b></div>):<div><span>All current rents are marked paid</span><b>✓</b></div>}</div></article><article className="panel report-summary"><PanelTitle title="Compliance" subtitle="Certificates and licences"/><div className="report-lines"><div><span>Overdue</span><b className="negative">{compliance.filter(item=>item.status==="Overdue").length}</b></div><div><span>Expiring soon</span><b>{compliance.filter(item=>item.status==="Expiring soon").length}</b></div><div><span>Active</span><b className="positive">{compliance.filter(item=>item.status==="Active").length}</b></div></div></article><article className="panel report-summary"><PanelTitle title="Maintenance" subtitle="Live workflow status"/><div className="report-lines"><div><span>Awaiting approval</span><b>{issues.filter(item=>item.status==="New"||item.status==="Awaiting approval").length}</b></div><div><span>In progress</span><b>{issues.filter(item=>item.status==="In progress").length}</b></div><div><span>Resolved</span><b className="positive">{issues.filter(item=>item.status==="Resolved").length}</b></div></div></article></section>}
  </div>
}

function MortgagesPage({mortgages,properties,onAdd}:{mortgages:Mortgage[];properties:Property[];onAdd:()=>void}){
  const total= mortgages.reduce((s,m)=>s+m.currentBalance,0), payment=mortgages.reduce((s,m)=>s+m.payment,0);
  const date=(v:string)=>v?new Date(v+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"—";
  return <div className="content mortgage-page"><section className="mortgage-hero panel"><div><span>LENDING REGISTER</span><h2>See every debt position before it becomes urgent</h2><p>Track balances, lender rates, payment type, fixed-rate dates, early repayment charges and refinance planning in one live register.</p></div><button className="btn primary" onClick={onAdd}><Icon name="plus" size={16}/>Add mortgage</button></section><section className="report-kpis"><article><span>Current mortgage balance</span><strong>{money(total)}</strong><small>{mortgages.length} active facilities</small></article><article><span>Monthly debt service</span><strong>{money(payment)}</strong><small>Recorded monthly payments</small></article><article><span>Weighted rate</span><strong>{total?(mortgages.reduce((s,m)=>s+m.currentBalance*m.interestRate,0)/total).toFixed(2):"0.00"}%</strong><small>Based on current balance</small></article><article><span>Refinance attention</span><strong>{mortgages.filter(m=>m.status!=="Current").length}</strong><small>Review dates approaching</small></article></section><section className="panel table-panel mortgage-table"><div className="ledger-title"><div><h2>Mortgage facilities</h2><span>Update balances monthly from lender statements. This does not automatically reconcile bank payments.</span></div></div><table><thead><tr><th>Property / lender</th><th>Current balance</th><th>Rate</th><th>Monthly payment</th><th>Structure</th><th>Fixed rate ends</th><th>ERC / refinance</th><th>Status</th></tr></thead><tbody>{mortgages.length?mortgages.map(m=><tr key={m.id}><td><b>{m.property}</b><small>{m.lender} · {m.accountNumber}</small></td><td className="amount">{money(m.currentBalance)}<small>Originally {money(m.originalBalance)}</small></td><td>{m.interestRate.toFixed(2)}%</td><td>{money(m.payment)}</td><td>{m.paymentType}</td><td>{date(m.fixedRateEnd)}</td><td>{m.ercPercent?`${m.ercPercent}% until ${date(m.ercEnd)}`:`Refinance ${date(m.refinanceDate)}`}</td><td><Status label={m.status}/></td></tr>):<tr><td colSpan={8}><div className="workspace-empty"><Icon name="pound" size={30}/><b>No mortgages added yet</b><p>Add each facility separately so refinancing, rate and ERC reminders are reliable.</p><button className="btn primary" onClick={onAdd}>Add first mortgage</button></div></td></tr>}</tbody></table></section></div>
}

function ContractorsPage({contractors,onAdd}:{contractors:Contractor[];onAdd:()=>void}){
  return <div className="content contractors-page"><section className="reports-hero panel"><div><span>APPROVED CONTRACTOR DIRECTORY</span><h2>Route maintenance to the right professional</h2><p>Only approved contractors appear in the maintenance approval flow. Gas and electrical credentials are visible before you send work.</p></div><button className="btn primary" onClick={onAdd}><Icon name="plus" size={16}/>Add contractor</button></section><section className="contractor-grid">{contractors.map(c=><article className="panel contractor-card" key={c.id}><div className="contractor-top"><span className="contractor-avatar">{c.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</span><div><h3>{c.name}</h3><p>{c.company}</p></div><Status label={c.approved?"Active":"Due"}/></div><span className="trade-pill">{c.trade}</span><div className="contractor-lines"><div><span>Email</span><b>{c.email}</b></div><div><span>Phone</span><b>{c.phone}</b></div><div><span>Coverage</span><b>{c.coverage}</b></div>{c.gasSafe&&<div><span>Gas Safe</span><b>{c.gasSafe}</b></div>}{c.electricalScheme&&<div><span>Electrical</span><b>{c.electricalScheme}</b></div>}</div>{c.notes&&<p className="contractor-notes">{c.notes}</p>}</article>)}</section></div>
}

function DocumentsPage({documents,properties,tenancies,onAdd,onDelete}:{documents:StoredDocument[];properties:Property[];tenancies:Tenancy[];onAdd:()=>void;onDelete:(id:number)=>void}){
  const [filter,setFilter]=useState("All");const rows=documents.filter(d=>filter==="All"||d.kind===filter);
  const types=["All","Tenancy agreement","Gas certificate","Invoice","Photo","Contractor quote","Other"];
  const open=(doc:StoredDocument)=>{if(doc.dataUrl){const w=window.open();if(w)w.document.write(doc.kind==="Photo"?`<img src="${doc.dataUrl}" style="max-width:100%;height:auto"/>`:`<iframe src="${doc.dataUrl}" style="border:0;width:100%;height:100vh"></iframe>`)}else window.alert("This file is unavailable.")};
  return <div className="content documents-page"><section className="reports-hero panel"><div><span>PROPERTY DOCUMENT VAULT</span><h2>Keep key records against the right property</h2><p>Store tenancy agreements, certificates, invoices, photos and contractor quotes. Each record has a property, unit, review date and retention choice.</p></div><button className="btn primary" onClick={onAdd}><Icon name="plus" size={16}/>Upload document</button></section><section className="panel document-retention"><Icon name="shield" size={18}/><div><b>Personal-data control</b><span>Use “Delete after tenancy” for documents that should not outlive the tenancy. Large files are intentionally blocked until dedicated encrypted file storage is enabled.</span></div></section><div className="document-filters">{types.map(t=><button key={t} className={filter===t?"active":""} onClick={()=>setFilter(t)}>{t}</button>)}</div><section className="panel table-panel documents-table"><table><thead><tr><th>Document</th><th>Property / unit</th><th>Tenant</th><th>Added / review</th><th>Retention</th><th></th></tr></thead><tbody>{rows.length?rows.map(d=><tr key={d.id}><td><b>{d.name}</b><small>{d.kind} · {(d.size/1024).toFixed(0)} KB</small></td><td>{d.property}<small>{d.unit||"Whole property"}</small></td><td>{d.tenancy||"—"}</td><td>{d.addedAt}<small>{d.expires?`Review ${new Date(d.expires+"T12:00:00").toLocaleDateString("en-GB")}`:"No review date"}</small></td><td><span className="retention-tag">{d.retention}</span></td><td className="doc-actions"><button onClick={()=>open(d)}>Open</button><button className="delete-link" onClick={()=>{if(window.confirm(`Delete ${d.name}?`))onDelete(d.id)}}>Delete</button></td></tr>):<tr><td colSpan={6}><div className="workspace-empty"><Icon name="file" size={30}/><b>No documents yet</b><p>Upload your first certificate, agreement, invoice, photo or contractor quote.</p><button className="btn primary" onClick={onAdd}>Upload document</button></div></td></tr>}</tbody></table></section></div>
}

function DataPrivacyPage({portfolio,properties,tenancies,transactions,recurringLoans,mortgages,contractors,documents,financialModels,compliance,valuations,maintenanceIssues,audit,onRestore}:{portfolio:string;properties:Property[];tenancies:Tenancy[];transactions:Transaction[];recurringLoans:RecurringLoan[];mortgages:Mortgage[];contractors:Contractor[];documents:StoredDocument[];financialModels:FinancialModel[];compliance:Compliance[];valuations:Valuation[];maintenanceIssues:MaintenanceIssue[];audit:Audit[];onRestore:()=>void}){
  function backup(){const data={version:1,exportedAt:new Date().toISOString(),portfolio,properties,tenancies,transactions,recurringLoans,mortgages,contractors,documents,financialModels,compliance,valuations,maintenanceIssues,audit};const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`propertyos-${portfolio.replace(/\W+/g,"-").toLowerCase()}-backup.json`;a.click();URL.revokeObjectURL(a.href)}
  return <div className="content privacy-page"><section className="reports-hero panel"><div><span>OWNER-ONLY CONTROLS</span><h2>Protect your portfolio data</h2><p>Export a full recovery backup, review every recorded change and make deliberate retention choices for tenant documents.</p></div><div className="reports-actions"><button className="btn secondary" onClick={onRestore}>Restore backup</button><button className="btn primary" onClick={backup}><Icon name="file" size={16}/>Export full backup</button></div></section><section className="privacy-grid"><article className="panel privacy-card"><Icon name="shield" size={22}/><h3>Data access</h3><p>This portfolio is tied to the signed-in owner. Do not share the Google account used to access it.</p><b>Owner access only</b></article><article className="panel privacy-card"><Icon name="file" size={22}/><h3>Document retention</h3><p>{documents.filter(d=>d.retention==="Delete after tenancy").length} documents are marked for deletion after a tenancy ends.</p><b>{documents.length} stored documents</b></article><article className="panel privacy-card"><Icon name="report" size={22}/><h3>Recovery point</h3><p>Export a JSON backup before bulk imports, ownership changes or significant data clean-up.</p><b>Manual owner backup</b></article></section><section className="panel table-panel audit-table"><div className="ledger-title"><div><h2>Audit history</h2><span>Important actions recorded in this portfolio.</span></div></div><table><thead><tr><th>When</th><th>Action</th><th>Detail</th><th>Records</th></tr></thead><tbody>{audit.length?audit.slice(0,100).map(a=><tr key={a.id}><td>{a.date}</td><td><b>{a.action}</b></td><td>{a.detail}</td><td>{a.count??"—"}</td></tr>):<tr><td colSpan={4}>No activity has been recorded yet.</td></tr>}</tbody></table></section><section className="retention-note"><b>Retention guide:</b> keep statutory safety and tax records for the period required by your accountant or legal adviser; remove unnecessary tenant personal data after the tenancy and any required retention period. PropertyOS does not replace legal or data-protection advice.</section></div>
}

function ModulePage({tab,onExpense,onPayment}:{tab:Tab;onExpense:()=>void;onPayment:()=>void}){
  const d=moduleData[tab]; if(!d)return null;
  const action=()=>tab==="Expenses"?onExpense():tab==="Income"?onPayment():undefined;
  return <div className="content"><section className="account-stats">{d.stats.map(s=><article key={s[0]}><span>{s[0]}</span><strong>{s[1]}</strong><small>{s[2]}</small></article>)}</section><div className="toolbar"><div className="search"><Icon name="search"/><input placeholder={`Search ${tab.toLowerCase()}…`}/></div><button className="btn primary" onClick={action}><Icon name={d.icon} size={17}/>{d.action}</button></div><div className="panel table-panel"><table><thead><tr>{d.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{d.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{j===0?<b>{cell}</b>:j===row.length-1&&["Active","Current","Connected","Ready","Confirmed","Preferred","Review","Unread","Replied","Pending","Expiring soon","Due","Overdue"].includes(cell)?<Status label={cell}/>:cell}</td>)}</tr>)}</tbody></table></div></div>
}
