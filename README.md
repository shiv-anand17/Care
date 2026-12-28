# Care

# Care – Digital Healthcare Platform

**Your health records, always with you.**

Care is a digital healthcare platform designed to connect patients, doctors, and healthcare providers through a centralized medical record system. It aims to make healthcare information easier to access, manage, and share securely, reducing dependence on physical prescriptions and scattered medical documents.

The platform brings patient records, doctor services, appointments, and healthcare management into one place.

**Live Website:** https://care-ten-red.vercel.app/  
**GitHub Repository:** https://github.com/shiv-anand17/Care

---

## 1. Key Features

### Patient Features
- **Patient Authentication:** Secure patient registration, login, and account management.
- **Digital Health Records:** Centralized access to medical history and clinical records.
- **Medical Document Storage:** Upload and manage medical documents and reports.
- **Prescription History:** Maintain access to prescription records.
- **Patient Identity:** Unique patient identification to support healthcare record access.
- **Appointment Management:** Access and manage appointment information.
- **Medicine Reminders:** Support for managing medication reminders.
- **Consent-Based Sharing:** Foundation for patient-controlled access to medical information.

### Doctor Features
- Doctor registration and authentication.
- Doctor profile and professional information management.
- Availability management.
- Patient record access workflows.
- Prescription management.
- Appointment management.

### Administration Features
- Dedicated administrator login.
- Doctor and user management.
- User activation and suspension controls.
- Appointment management.
- Administrative activity tracking.

---

## 2. How Care Works

1. **Create an Account:** Patients and doctors register through their respective account flows.
2. **Manage Healthcare Information:** Patients maintain their medical information and documents.
3. **Connect with Doctors:** Patients and healthcare providers use the platform's identity and access workflows.
4. **Manage Clinical Records:** Doctors can work with patient records and prescription information.
5. **Maintain Continuity:** Medical information can be accessed through the platform rather than relying entirely on paper documents.

---

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | Frontend user interface |
| TypeScript | Type safety and maintainable development |
| Vite 8 | Development server and build tooling |
| TanStack Start | Full-stack React application framework |
| TanStack Router | File-based routing and navigation |
| Tailwind CSS 4 | Styling and responsive layouts |
| shadcn/ui and Radix UI | Reusable interface components |
| Lucide React | Icons |
| Supabase | Authentication, database, and file storage |
| PostgreSQL | Relational database |
| Zod | Data validation |
| React Hook Form | Form handling |
| Vitest | Automated testing |
| Vercel | Application deployment |

---

## 4. Backend and Database

Care uses **Supabase** as its backend infrastructure.

The backend includes:

- Supabase Authentication for user authentication.
- PostgreSQL for structured application data.
- Database access controls and permissions.
- Private Supabase Storage for medical documents.
- Storage policies for controlling access to uploaded files.
- Server-side services for healthcare and administrative workflows.

Medical documents are stored in a private storage bucket rather than being treated as publicly accessible files.

Sensitive backend credentials must remain server-side and must never be exposed in frontend code or committed to the repository.

---

## 5. Security and Privacy

Healthcare information requires careful access management. Care incorporates security foundations intended to protect patient information.

These include:

- Authentication-based access.
- Database permissions and access policies.
- Private medical document storage.
- Patient consent and record-access workflows.
- Administrative controls and activity tracking.
- Separation of public application configuration from sensitive credentials.

**Important:** Security implementation and production readiness require further testing, including access-control verification, multi-account testing, and review of storage policies. The platform should not be considered a certified or fully production-audited healthcare system.

---

## 6. Project Structure

The repository is organized around the following major areas:

| Directory / File | Purpose |
|---|---|
| `src/` | Application source code |
| `src/components/` | Reusable UI components |
| `src/routes/` | Application routes and pages |
| `src/lib/` | Shared utilities and application services |
| `supabase/migrations/` | Database schema and migration files |
| `public/` | Static assets |
| `package.json` | Dependencies and npm scripts |
| `vite.config.ts` | Vite and application configuration |
| `vitest.config.ts` | Test configuration |
| `.env.example` | Example environment configuration |

---

## 7. Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/shiv-anand17/Care.git
```

Navigate into the project:

```bash
cd Care
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a local environment file using the provided example:

```bash
cp .env.example .env.local
```

Configure the required Supabase environment variables in `.env.local`.

Use your own Supabase project credentials. Never commit `.env.local` or service-role credentials to GitHub.

### Run the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

---

## 8. Available Commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run test` | Run automated tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run lint` | Run ESLint |

---

## 9. Current Project Status

Care is under active development.

The project has progressed beyond a static frontend prototype and includes Supabase authentication, database integration, medical document storage, doctor services, appointment workflows, administrative functionality, and a deployed web application.

Further development and verification are required before considering every healthcare workflow production-ready.

---

## 10. Future Enhancements

Planned areas of further development include:

- Complete patient-controlled UID and OTP access-sharing workflows.
- Reliable OTP delivery and verification.
- Enhanced medical record management.
- Improved appointment booking and scheduling.
- Medicine reminder notifications.
- Nearby healthcare provider discovery.
- Doctor verification workflows.
- Additional security testing and production hardening.
- Improved support for clinics, hospitals, and larger outpatient departments.

---

## 11. Contributing

Contributions, suggestions, and feedback are welcome.

If you would like to contribute:

1. Fork the repository.
2. Create a new feature branch.
3. Make your changes.
4. Test your changes.
5. Submit a pull request.

---

## 12. Disclaimer

Care is a healthcare technology project intended to support the organization and accessibility of healthcare information.

It is not a replacement for professional medical advice, diagnosis, or treatment. Always consult qualified healthcare professionals for medical decisions.

---

**Built with the goal of making healthcare information more accessible, connected, and organized.**

# Care – Your health records, always with you.
