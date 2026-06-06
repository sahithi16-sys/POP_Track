User Management (Admin Only) – POPTrack
🧾 Prompt

Design a clean, professional User Management interface for the Coordinator (Admin) role in a university administration system called POPTrack.

This page allows the Coordinator to create, manage, and assign roles to users (POP, HOD, Coordinator).

🎯 Design Style

Academic ERP-style UI

Clean, minimal layout

Light theme (white background)

Colors:

Blue (primary)

Grey (secondary)

Green (active)

Red (danger/delete)

Focus on clarity and control

🧱 Layout Placement
🔹 Sidebar Update

Add a new menu item:

User Management 👈 (New)

👥 1. User Management Page
🔸 Top Section

Title: User Management

Right-aligned button:
👉 + Add User

🔸 Search & Filters

Search bar (Name / Email / ID)

Filters:

Role (POP / HOD / Coordinator)

Department

Status (Active / Inactive)

🔸 Users Table
Columns:

Profile Picture

Name

Email / ID

Role

Department

Status (Active/Inactive)

Actions

🔸 Row Actions

Edit User

Deactivate / Activate

Delete User (with confirmation)

➕ 2. Add / Edit User Form

Open as Modal or Separate Page

🔸 Fields:

Full Name

Email (for HOD/Coordinator) OR POP ID (for POP login)

Password (auto-generate or manual input)

Role (Dropdown)

POP

HOD

Coordinator

Department (Dropdown)

Phone Number

Profile Picture Upload (optional)

🔸 Conditional Fields (SMART UI)

👉 If Role = POP:

Show:

POP ID

Hide:

Employee ID

👉 If Role = HOD/Coordinator:

Show:

Employee ID

🔸 Actions

Create User (Primary)

Cancel

🔐 3. Password Handling UX

Option:

“Auto-generate password”

OR “Set manually”

Show:

“Copy Credentials” button after creation

🔁 4. User Lifecycle Workflow (IMPORTANT)
Create User:

Admin creates → User can login

Deactivate User:

User cannot login but data remains

Delete User:

Soft delete (recommended)

🟢 Status Indicators

Active → Green badge

Inactive → Grey badge

✨ UI Enhancements

Confirmation modals for delete

Toggle switch for active/inactive

Clean form validation

Role badges with colors:

POP → Blue

HOD → Purple

Coordinator → Orange

📌 Notes for Designer

This is a control panel screen

Must feel secure and structured

Avoid clutter

Prioritize table readability and form clarity

🚀 UX Goal

Coordinator should be able to:

Quickly add users

Assign roles without confusion

Manage access centrally