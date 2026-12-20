# Medisphere

Build a responsive, modern website UI (front-end only, use dummy data, no real backend yet) for a healthcare platform called "[medi sphere]". It connects patients and doctors and keeps all medical records in one place, so patients never need to carry paper prescriptions.



DESIGN STYLE

- Clean, trustworthy healthcare look. Primary color teal (#0F766E), white background, soft light-teal sections, dark gray text.

- Rounded cards, soft shadows, generous spacing, Inter or Poppins font.

- Lucide icons. Smooth hover effects. Fully responsive (mobile first). Light mode.



PAGES TO CREATE



1. Landing page (front page)

- Sticky navbar: logo, links (Features, How it works, For Doctors, Contact), and buttons "Login" and "Get Started".

- Hero: headline "Your health records, always with you", a short subtext about finding nearby doctors faster and never carrying prescription slips, two buttons ("I'm a Patient" and "I'm a Doctor"), and an illustration or a mock dashboard card on the right.

- Features section (6 cards): Digital Health Records, Find Nearby Doctors and OPDs, Easy Appointment Booking, Medicine Reminders, Secure UID + OTP Consent Sharing, Prescription History.

- "How it works" section with 4 steps: Sign up and get your UID, Find a doctor or book a slot, Share UID + OTP with your doctor, Doctor adds prescription and it is saved forever.

- Privacy and security section: patient-controlled access, OTP consent, time-limited access, access log.

- Three-sided explainer: Patient, Doctor, Platform.

- Call-to-action banner and a footer with links.



2. Login / Signup page (one page, two roles)

- Split layout: left side has a teal gradient panel with the logo, a short tagline and a healthcare illustration; right side has the form card.

- A toggle at the top of the form: "Patient" and "Doctor".

- Tabs for "Login" and "Sign up".

- Patient login: email, password, "Forgot password?", Login button.

- Patient signup: full name, email, phone, age, gender, password, confirm password, terms checkbox. After signup show a success screen with the generated Patient UID (example PT-8F3K2A) and a copy button.

- Doctor login: email, password.

- Doctor signup: full name, email, phone, specialization dropdown, medical registration number, clinic or hospital name, city, password.

- Show a "Verification pending" note for doctors after signup.

- Form validation messages, show and hide password, loading state on buttons.



3. Simple dashboard previews (dummy data) so the flow can be demoed

- Patient dashboard: sidebar (Dashboard, My Records, Find Doctors, Appointments, Reminders, Access Log), card with their UID, upcoming appointment, today's medicine reminders, recent prescriptions.

- Doctor dashboard: sidebar (Dashboard, Patients, Appointments, Prescriptions), a box "Enter Patient UID" that opens an OTP dialog (6-digit input), then shows a patient record view with a "Write Prescription" form.



Use React Router for navigation between pages. Keep the code clean and component-based. Make every button work as navigation, even with dummy data.Build a responsive, modern website UI (front-end only, use dummy data, no real backend yet) for a healthcare platform called "[AppName]". It connects patients and doctors and keeps all medical records in one place, so patients never need to carry paper prescriptions.

DESIGN STYLE

- Clean, trustworthy healthcare look. Primary color teal (#0F766E), white background, soft light-teal sections, dark gray text.

- Rounded cards, soft shadows, generous spacing, Inter or Poppins font.

- Lucide icons. Smooth hover effects. Fully responsive (mobile first). Light mode.

PAGES TO CREATE

1. Landing page (front page)

- Sticky navbar: logo, links (Features, How it works, For Doctors, Contact), and buttons "Login" and "Get Started".

- Hero: headline "Your health records, always with you", a short subtext about finding nearby doctors faster and never carrying prescription slips, two buttons ("I'm a Patient" and "I'm a Doctor"), and an illustration or a mock dashboard card on the right.

- Features section (6 cards): Digital Health Records, Find Nearby Doctors and OPDs, Easy Appointment Booking, Medicine Reminders, Secure UID + OTP Consent Sharing, Prescription History.

- "How it works" section with 4 steps: Sign up and get your UID, Find a doctor or book a slot, Share UID + OTP with your doctor, Doctor adds prescription and it is saved forever.

- Privacy and security section: patient-controlled access, OTP consent, time-limited access, access log.

- Three-sided explainer: Patient, Doctor, Platform.

- Call-to-action banner and a footer with links.

2. Login / Signup page (one page, two roles)

- Split layout: left side has a teal gradient panel with the logo, a short tagline and a healthcare illustration; right side has the form card.

- A toggle at the top of the form: "Patient" and "Doctor".

- Tabs for "Login" and "Sign up".

- Patient login: email, password, "Forgot password?", Login button.

- Patient signup: full name, email, phone, age, gender, password, confirm password, terms checkbox. After signup show a success screen with the generated Patient UID (example PT-8F3K2A) and a copy button.

- Doctor login: email, password.

- Doctor signup: full name, email, phone, specialization dropdown, medical registration number, clinic or hospital name, city, password.

- Show a "Verification pending" note for doctors after signup.

- Form validation messages, show and hide password, loading state on buttons.

3. Simple dashboard previews (dummy data) so the flow can be demoed

- Patient dashboard: sidebar (Dashboard, My Records, Find Doctors, Appointments, Reminders, Access Log), card with their UID, upcoming appointment, today's medicine reminders, recent prescriptions.

- Doctor dashboard: sidebar (Dashboard, Patients, Appointments, Prescriptions), a box "Enter Patient UID" that opens an OTP dialog (6-digit input), then shows a patient record view with a "Write Prescription" form.

Use React Router for navigation between pages. Keep the code clean and component-based. Make every button work as navigation, even with dummy data.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7b1a938a-abdc-47b4-ad30-b2a7a27eca4d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
