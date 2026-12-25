// Sample data for the demo. Nothing here is saved anywhere.

export type Medicine = { name: string; dosage: string; frequency: string; duration: string };

export type Prescription = {
  id: string;
  patientUid?: string;
  date: string;
  doctor: string;
  specialization: string;
  clinic: string;
  diagnosis: string;
  medicines: Medicine[];
  notes: string;
};

export type Appointment = {
  id: string;
  doctor: string;
  specialization: string;
  clinic: string;
  date: string;
  time: string;
  status: "upcoming" | "completed" | "cancelled";
};

export type Reminder = {
  id: string;
  medicine: string;
  dose: string;
  time: string;
  note: string;
  taken: boolean;
};

export type NearbyDoctor = {
  id: string;
  name: string;
  specialization: string;
  clinic: string;
  area: string;
  distanceKm: number;
  nextSlot: string;
  slots: string[];
  opd: boolean;
  registrationNumber: string;
  qualifications: string;
  experienceYears: number;
  fee: number;
  verified: boolean;
  /** Times offered every day in the booking picker. */
  times: string[];
};

export type AccessEntry = {
  id: string;
  doctor: string;
  clinic: string;
  grantedAt: string;
  duration: string;
  status: "active" | "expired" | "revoked";
};

export const patientProfile = {
  uid: "PT-8F3K2A",
  name: "Aarav Sharma",
  initials: "AS",
  age: 32,
  gender: "Male",
  bloodGroup: "B+",
  phone: "+91 98765 43210",
  allergies: ["Penicillin"],
  conditions: ["Seasonal asthma"],
};

export const doctorProfile = {
  name: "Dr. Meera Iyer",
  initials: "MI",
  specialization: "General Physician",
  clinic: "CityCare Clinic",
  city: "Pune",
};

export const specializations = [
  "General Physician",
  "Cardiologist",
  "Dermatologist",
  "Pediatrician",
  "Orthopedic",
  "Gynecologist",
  "ENT Specialist",
  "Neurologist",
  "Dentist",
];

export const initialPrescriptions: Prescription[] = [
  {
    id: "RX-1042",
    date: "12 Dec 2026",
    doctor: "Dr. Meera Iyer",
    specialization: "General Physician",
    clinic: "CityCare Clinic",
    diagnosis: "Viral fever with sore throat",
    medicines: [
      { name: "Paracetamol 650 mg", dosage: "1 tablet", frequency: "Three times a day", duration: "5 days" },
      { name: "Cetirizine 10 mg", dosage: "1 tablet", frequency: "At night", duration: "5 days" },
    ],
    notes: "Plenty of fluids and rest. Review if fever lasts beyond 3 days.",
  },
  {
    id: "RX-0987",
    date: "28 Oct 2026",
    doctor: "Dr. Rohan Kulkarni",
    specialization: "Dermatologist",
    clinic: "SkinFirst Clinic",
    diagnosis: "Mild contact dermatitis",
    medicines: [
      { name: "Hydrocortisone 1% cream", dosage: "Thin layer", frequency: "Twice a day", duration: "7 days" },
    ],
    notes: "Avoid the new detergent. Use a fragrance-free moisturiser.",
  },
  {
    id: "RX-0911",
    date: "03 Sep 2026",
    doctor: "Dr. Ananya Desai",
    specialization: "Pulmonologist",
    clinic: "Breathe Well Hospital",
    diagnosis: "Seasonal asthma flare-up",
    medicines: [
      { name: "Salbutamol inhaler", dosage: "2 puffs", frequency: "When needed", duration: "30 days" },
      { name: "Montelukast 10 mg", dosage: "1 tablet", frequency: "At night", duration: "30 days" },
    ],
    notes: "Carry the inhaler at all times. Follow up in one month.",
  },
];

export const initialAppointments: Appointment[] = [
  {
    id: "AP-301",
    doctor: "Dr. Meera Iyer",
    specialization: "General Physician",
    clinic: "CityCare Clinic, Baner",
    date: "22 Dec 2026",
    time: "10:30 AM",
    status: "upcoming",
  },
  {
    id: "AP-288",
    doctor: "Dr. Ananya Desai",
    specialization: "Pulmonologist",
    clinic: "Breathe Well Hospital, Aundh",
    date: "05 Jan 2027",
    time: "05:00 PM",
    status: "upcoming",
  },
  {
    id: "AP-254",
    doctor: "Dr. Meera Iyer",
    specialization: "General Physician",
    clinic: "CityCare Clinic, Baner",
    date: "12 Dec 2026",
    time: "11:00 AM",
    status: "completed",
  },
  {
    id: "AP-231",
    doctor: "Dr. Rohan Kulkarni",
    specialization: "Dermatologist",
    clinic: "SkinFirst Clinic, Kothrud",
    date: "28 Oct 2026",
    time: "04:15 PM",
    status: "completed",
  },
];

export const initialReminders: Reminder[] = [
  { id: "RM-1", medicine: "Paracetamol 650 mg", dose: "1 tablet", time: "8:00 AM", note: "After breakfast", taken: true },
  { id: "RM-2", medicine: "Paracetamol 650 mg", dose: "1 tablet", time: "2:00 PM", note: "After lunch", taken: false },
  { id: "RM-3", medicine: "Montelukast 10 mg", dose: "1 tablet", time: "9:30 PM", note: "Before bed", taken: false },
  { id: "RM-4", medicine: "Cetirizine 10 mg", dose: "1 tablet", time: "10:00 PM", note: "Before bed", taken: false },
];

export const nearbyDoctors: NearbyDoctor[] = [
  {
    id: "DR-1",
    name: "Dr. Meera Iyer",
    specialization: "General Physician",
    clinic: "CityCare Clinic",
    area: "Baner",
    distanceKm: 1.2,
    nextSlot: "Today, 6:30 PM",
    slots: ["Today, 6:30 PM", "Tomorrow, 10:00 AM", "Tomorrow, 11:30 AM"],
    opd: false,
    registrationNumber: "MMC-2012-04821",
    qualifications: "MBBS, MD (General Medicine)",
    experienceYears: 14,
    fee: 500,
    verified: true,
    times: ["10:00 AM", "11:30 AM", "04:00 PM", "06:30 PM"],
  },
  {
    id: "DR-2",
    name: "Dr. Kabir Menon",
    specialization: "Cardiologist",
    clinic: "Sahyadri Heart Centre",
    area: "Aundh",
    distanceKm: 2.8,
    nextSlot: "Tomorrow, 9:00 AM",
    slots: ["Tomorrow, 9:00 AM", "Tomorrow, 4:00 PM", "24 Dec, 10:30 AM"],
    opd: true,
    registrationNumber: "MMC-2008-01977",
    qualifications: "MBBS, MD, DM (Cardiology)",
    experienceYears: 18,
    fee: 900,
    verified: true,
    times: ["09:00 AM", "10:30 AM", "04:00 PM"],
  },
  {
    id: "DR-3",
    name: "Dr. Rohan Kulkarni",
    specialization: "Dermatologist",
    clinic: "SkinFirst Clinic",
    area: "Kothrud",
    distanceKm: 4.1,
    nextSlot: "Tomorrow, 4:15 PM",
    slots: ["Tomorrow, 4:15 PM", "23 Dec, 5:00 PM", "24 Dec, 4:30 PM"],
    opd: false,
    registrationNumber: "MMC-2015-07334",
    qualifications: "MBBS, MD (Dermatology)",
    experienceYears: 11,
    fee: 700,
    verified: true,
    times: ["11:00 AM", "04:15 PM", "05:00 PM"],
  },
  {
    id: "DR-4",
    name: "Dr. Sana Qureshi",
    specialization: "Pediatrician",
    clinic: "Little Steps Children's Hospital",
    area: "Wakad",
    distanceKm: 5.3,
    nextSlot: "Today, 7:00 PM",
    slots: ["Today, 7:00 PM", "Tomorrow, 12:00 PM", "23 Dec, 9:30 AM"],
    opd: true,
    registrationNumber: "MMC-2016-08812",
    qualifications: "MBBS, DCH",
    experienceYears: 10,
    fee: 600,
    verified: true,
    times: ["09:30 AM", "12:00 PM", "07:00 PM"],
  },
  {
    id: "DR-5",
    name: "Dr. Ananya Desai",
    specialization: "Pulmonologist",
    clinic: "Breathe Well Hospital",
    area: "Aundh",
    distanceKm: 3.0,
    nextSlot: "23 Dec, 5:00 PM",
    slots: ["23 Dec, 5:00 PM", "24 Dec, 11:00 AM", "26 Dec, 5:30 PM"],
    opd: true,
    registrationNumber: "MMC-2010-03365",
    qualifications: "MBBS, MD (Pulmonary Medicine)",
    experienceYears: 16,
    fee: 800,
    verified: true,
    times: ["11:00 AM", "05:00 PM", "05:30 PM"],
  },
  {
    id: "DR-6",
    name: "Dr. Vikram Joshi",
    specialization: "Orthopedic",
    clinic: "MoveWell Ortho Clinic",
    area: "Pashan",
    distanceKm: 6.4,
    nextSlot: "Tomorrow, 1:00 PM",
    slots: ["Tomorrow, 1:00 PM", "23 Dec, 3:00 PM", "24 Dec, 1:30 PM"],
    opd: false,
    registrationNumber: "MMC-2019-11290",
    qualifications: "MBBS, MS (Orthopaedics)",
    experienceYears: 7,
    fee: 650,
    verified: false,
    times: ["01:00 PM", "01:30 PM", "03:00 PM"],
  },
];

export const initialAccessLog: AccessEntry[] = [
  { id: "AC-1", doctor: "Dr. Meera Iyer", clinic: "CityCare Clinic", grantedAt: "Today, 9:42 AM", duration: "30 minutes", status: "active" },
  { id: "AC-2", doctor: "Dr. Meera Iyer", clinic: "CityCare Clinic", grantedAt: "12 Dec 2026, 11:02 AM", duration: "30 minutes", status: "expired" },
  { id: "AC-3", doctor: "Dr. Rohan Kulkarni", clinic: "SkinFirst Clinic", grantedAt: "28 Oct 2026, 4:18 PM", duration: "30 minutes", status: "expired" },
  { id: "AC-4", doctor: "Dr. Ananya Desai", clinic: "Breathe Well Hospital", grantedAt: "03 Sep 2026, 5:10 PM", duration: "1 hour", status: "revoked" },
];

export const doctorPatients = [
  { uid: "PT-8F3K2A", name: "Aarav Sharma", age: 32, gender: "Male", lastVisit: "12 Dec 2026", reason: "Viral fever" },
  { uid: "PT-4M9Q7C", name: "Priya Nair", age: 27, gender: "Female", lastVisit: "10 Dec 2026", reason: "Migraine follow-up" },
  { uid: "PT-2X6B8D", name: "Imran Shaikh", age: 45, gender: "Male", lastVisit: "08 Dec 2026", reason: "Blood pressure review" },
  { uid: "PT-7T3H5K", name: "Sneha Patil", age: 36, gender: "Female", lastVisit: "02 Dec 2026", reason: "Thyroid check" },
];

export const doctorSchedule = [
  { id: "DS-1", time: "9:30 AM", patient: "Priya Nair", reason: "Migraine follow-up", status: "Done" },
  { id: "DS-2", time: "10:30 AM", patient: "Aarav Sharma", reason: "Fever review", status: "Waiting" },
  { id: "DS-3", time: "11:15 AM", patient: "Imran Shaikh", reason: "Blood pressure review", status: "Upcoming" },
  { id: "DS-4", time: "12:00 PM", patient: "Sneha Patil", reason: "Thyroid check", status: "Upcoming" },
  { id: "DS-5", time: "5:30 PM", patient: "Rahul Verma", reason: "First consultation", status: "Upcoming" },
];
