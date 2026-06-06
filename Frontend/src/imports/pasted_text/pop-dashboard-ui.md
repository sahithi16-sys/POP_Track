POP (Professor of Practice) Dashboard – POPTrack
🧾 Prompt

Design a clean, modern university-style web dashboard UI for a system called POPTrack, specifically for the Professor of Practice (POP) role.

This role is partially editable — users can update lecture details and confirm payments but cannot control administrative fields.

🔁 🔥 Key Workflows (VERY IMPORTANT – Design Must Reflect These)
✅ Workflow 1: Lecture Completion Flow

Lecture is scheduled by Coordinator

POP logs in

Goes to Lecture History

Opens a lecture

Adds:

Concepts Explained

Number of Attendees

Attendees List

Saves details → Lecture becomes Completed

👉 UI must:

Highlight pending action lectures

Provide clear “Complete Lecture Details” CTA

💰 Workflow 2: Payment Confirmation Flow

Coordinator clicks “Amount Paid”

Status becomes → Confirmation Pending

POP logs in

Clicks “Amount Received”

Status becomes → Payment Received

👉 UI must:

Clearly show payment stages:

To Be Paid

Confirmation Pending

Payment Received

Provide strong CTA for confirmation

✏️ Workflow 3: Edit Lecture (Limited Fields)

POP can ONLY edit:

Concepts Explained

Attendees

Attendees Count

👉 UI must:

Disable non-editable fields (greyed out)

Clearly indicate editable vs non-editable

👤 Workflow 4: Profile Update

POP updates personal info

📊 Workflow 5: Personal Tracking

POP views:

Total lectures

Earnings

Pending payments

🎯 Design Style

Academic, professional interface

Light theme (white background)

Soft color palette:

Blue (primary)

Grey (secondary)

Green (completed)

Yellow (pending)

Red (alerts)

Clean, spacious layout

Focus on clarity and usability

🧱 Layout Structure
🔹 Top Navigation Bar

Left:

Logo (placeholder)

Text: POPTrack

Right:

POP Name

Profile Icon

Dropdown:

View Profile

Logout

🔹 Sidebar Navigation

Dashboard

Lecture History

Payment History

Highlight active section

Keep navigation simple (fewer options than Admin)

📊 1. Dashboard Page
🔸 Stats Cards (4 Cards)

Total Lectures Delivered

Total Amount Earned

Total Amount Received

Pending Amount

Design:

Clean cards with icons

Bold numbers

Subtle shadows

🔸 Action Highlights Section (IMPORTANT)

Add a section like:

👉 “Pending Actions”

Show:

Lectures needing completion

Payments awaiting confirmation

Include CTA buttons:

Complete Lecture

Confirm Payment

📚 2. Lecture History Page
🔸 Top Section

Title: Lecture History

🔸 Search & Filters

Search bar (Lecture Name)

Filters:

Lecture Status (Upcoming / Completed / Cancelled)

Payment Status (To Be Paid / Confirmation Pending / Payment Received)

🔸 Table Columns
For Upcoming Lectures:

Lecture Name

Date

Amount

Status Tag

For Completed Lectures:

Lecture Name

Date

Attendees Count

Amount

Payment Status

Status Tag

🔸 Status Tags (Color-coded)

Upcoming → Yellow

Completed → Green

Cancelled → Red

🔸 Row Actions (VERY IMPORTANT)

Each row must include:

View Details

Edit Lecture (only if editable fields pending)

Amount Received (only if status = Confirmation Pending)

🔸 Smart UI Behavior

If lecture is incomplete → highlight row

If payment pending → show alert badge

Disable actions when not allowed

🔍 3. Lecture Details Page / Modal
🔸 Sections
1. Basic Info (Read-only)

Lecture Name

Date

Department

Amount

2. Editable Section (POP Input)

Concepts Explained (Textarea)

Number of Attendees (Input)

Attendees List (Multi-input or tags)

🔸 Actions

Save Changes

Mark as Completed

💰 4. Payment History Page
🔸 Table Columns

Lecture Name

POP Name

Lecture Date

Department

Amount

Payment Status

🔸 Payment Status UI

To Be Paid → Grey/Yellow

Confirmation Pending → Orange/Yellow

Payment Received → Green

🔸 Actions

View Payment Details

Mark as “Amount Received” (only if Confirmation Pending)

👤 5. Profile Page
🔸 Layout

Card-based profile design

Fields:

Profile Picture

Name

POP ID

Phone Number

Email

Department

Action:

Edit Profile button

✨ UI Enhancements (IMPORTANT)

Highlight pending actions visually

Use badges for:

Pending lectures

Pending payments

Use disabled states for restricted actions

Keep forms simple and clear

Use consistent spacing and typography

📌 Notes for Designer

This role is action-driven, not just viewing

UI should guide user:

“What should I do next?”

Prioritize:

Clarity

Workflow visibility

Status communication

🚀 Final UX Goal

The POP user should be able to:

Quickly see pending work

Complete lecture details easily

Confirm payments without confusion

Track earnings transparently