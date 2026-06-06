Field Project - POPTrack

# Field Project - POPTrack

## Objective

To design and develop a web-based system for maintaining records of all **Professors of Practice (POP)** visiting the college.

Each POP:

- Visits the college **4 times per month**
- Is paid **₹10,000 per visit (**This is the default amount, can be changed while making an entry)
- Submits lecture details for every session conducted

The system ensures transparent tracking of:

- Lecture records
- Payments
- Pending dues
- Administrative oversight

---

## User Roles & Permissions

### 1. POP (Professor of Practice)

**Responsibilities:**

- Add lecture details:
    - Concepts Explained (Added by POP)
    - Date of Lecture (Added by Co-ordinator)
    - Number of Attendees (Added by POP)
    - Attendees List (Added by POP)
    - Amount per Session (default ₹10,000, editable if needed) (Added by Co-ordinator)
- Edit previously added lecture details (Only the ones which can be edited by POP)
- View payment history
- Mark **“Payment Received”** after receiving payment
- Update personal information

**POP Dashboard Includes:**

- Total lectures delivered
- Total amount earned
- Total amount received
- Total amount pending
- Quick access buttons:
    - Add Lecture
    - Edit Lecture
    - Edit Profile

---

### HOD (Head of Department)

**Permissions:**

- View list of all POPs
- View lecture history of each POP
- View payment status
- View summary statistics

**HOD Dashboard Includes:**

- Total number of POPs
- Total lectures conducted (overall)
- Total payments made
- Total pending payments

*(View-only access — no editing rights)*

---

### Coordinator

**Responsibilities:**

- Add new POPs
- Edit POP details
- Delete POP records
- Manage lecture and payment transactions
- Mark **“Payment Done”** after payment is processed

**Coordinator Dashboard Includes:**

- Total POPs active
- Total monthly payout required
- Payments completed
- Payments pending
- Quick access:
    - Add POP
    - Manage Payments
    - View Reports

---

## System Workflow

1. Co-ordinator adds a Lecture
2. POP adds further lecture details (Number of Attendees, Attendees List, Payment Confirmation.
3. System calculates payment (₹10,000 per visit by default).
4. Coordinator marks **“Payment Done”** after payment is made.
5. POP logs in and clicks **“Payment Received”** to confirm receipt.
6. Payment status is updated in the system.

(Co-ordinator can also Add/Modify/Delete POP’s)

This ensures double confirmation for transparency.

---

## Core Features

- Role-based authentication and login
- Dashboard for each user role
- Lecture management system
- Payment tracking system
- Monthly visit tracking (4 visits expected per POP)
- History logs for transparency
- Search and filter POP records

---

## Basic Data Structures

**POP Table**

- POP ID
- Name
- Department
- Contact Info (Number and Email)
- Total Lectures
- Total Amount Earned
- Total Amount Received
- Pending Amount

**Lecture Table**

- Lecture ID
- POP ID
- Date
- Concepts Explained
- Attendees
- Amount
- Payment Status

**HOD/Coordinator Table**

- Employee ID
- Name
- Department
- Contact Info (Number and Email)

---

## Tech Stack

- Frontend: React / HTML-CSS-JS
- Backend: Node.js / Express
- Database: MongoDB
- Authentication: Role-based login system (bcrypt, JWT tokens etc)

---

## Expected Outcome

A clean, easy-to-use web application that:

- Maintains accurate lecture records
- Tracks payments transparently
- Provides administrative insights
- Avoids manual paperwork
- Reduces payment confusion
- Submits lecture details for every session conducted

The system ensures transparent tracking of:

- Lecture records
- Payments
- Pending dues
- Administrative oversight

---

# Pages Design Prompt for POPTrack

Create a modern, minimal web application UI for managing Professors of Practice (POP) visiting a college.(Only User Interface design, no code)

Design Style:

- Professional academic website style
- Clean and minimal interface
- Light theme only (white background)
- Use soft academic colors like blue, grey, and white (Red, Yellow, Green etc are encouraged too)
- Avoid dark mode or dark backgrounds

Layout:

- Simple navigation sidebar
- Clean dashboard cards
- Professional tables and forms
- Spacious layout with good readability

The design should resemble a university administration portal rather than a tech startup dashboard.

---

# 1. Login Page

Create a **clean login interface** for the system.

Elements:

- College / system logo at top
- Title: **POPTrack**
- Role selector dropdown:
    - POP
    - HOD
    - Coordinator
- Input fields:
    - Email / EmpID (For HOD, Coordinator) and POPID(For POP)
    - Password
- Login button
- Login with Google option

Design style:

- Centered login card(with college logo at the top - Add VNRVJIET logo)
- A picture in the background(Add test image. I’ll change later)

---

# 2. Coordinator Dashboard

The coordinator manages POP records, lecture history and payments.

Layout:

Top bar:

- Logo at leftmost corner
- POPTrack beside Logo
- Name and Profile-icon on the rightmost corner
    - On clicking on Profile, we get two options
        - View Profile
        - Logout

Sidebar Navigation with:

- Dashboard
- Add a Lecture(Scheduling a lecture)
- Lectures History
- Payment History
- POP Overview

(Automatically Dashboard will open by default)

1. **Dashboard**
    
    Dashboard area contains **statistics cards**:
    
    - Total Active POPs
    - Monthly Payout Required
    - Payments Completed
    - Payments Pending
    
    Include **simple charts** such as:
    
    - Lectures conducted per month
    - Payments overview
2. **Add a Lecture**
    
    Fields:
    
    - Lecture Date
    - Lecture Name (Concept Explained. Optional - Can also be later added by POP)
    - POP Name
    - Amount for Session
    - Department(Concerned Department for the lecture)
    
    Actions (Add Lecture/Delete/Save Draft) - *At the End*
    
3. **Lectures History**
    - Quick action buttons for each lecture - Edit/View (Edit Lecture/View Lecture)
    - Search with Filters option - Search bar must be at the top
        - Filters
            - Lecture Status (Completed or Upcoming or Cancelled)
            - Payment Status (Completed or To Be Paid or Cancelled)
            - POP Name
            - Department
    - The information shown for each lecture at a glance must include
        - For Upcoming Lectures/Cancelled Lectures
            - Lecture Name
            - POP Name
            - Lecture Date
            - Department
            - Amount for Session
        - For Completed Lectures
            - Lecture Name
            - POP Name
            - Lecture Date
            - Department
            - Number of Attendees
            - Amount for Session
            - Payment Status (For completed lectures only)
        
        (Add a tag for Upcoming(Yellow) and Completed(Green) and Cancelled(Red))
        
    - Include quick action buttons:
        - Add Lecture (at the rightmost top in the same line as Lecture History title)
        - Edit Lecture Details (for each lecture)
        - View Details (Shows a more detailed overview of the Lecture) (for each lecture)
        - Amount Paid(For Each Lecture) - After the button is clicked, change it to Confirmation Pending(It is not a button anymore) - After the POP confirms it changes to Payment Received
4. **Payment History**
    - F**ields to Include for each Payment**
        - Lecture Name
        - POP Name
        - Lecture Date
        - Department
        - Amount for Session
        - Payment Status
    - Quick Action Buttons
        - Edit Payment Status
5. **POP Overview**
    
    Include a **POP management table**.
    
    Columns:
    
    - POP Profile Picture
    - POP Name
    - Department
    - Contact Information
    - Total Lectures
    - Pending Amount
    - Actions
        - Edit
        - Delete
        - View Details
    
    Include button:
    
    - Add New POP(On the rightmost-corner in the same line as Payment History Title
    
    On clicking View Details,
    
    - Show all the information about POP

**Profile Page (On clicking on the top bar’s View Profile option)**

- Details to Include
    - Name
    - EmpID
    - Phone Number
    - Mail
    - Department
    - Picture
- Quick Action buttons
    - Edit Profile

---

# 4. HOD Dashboard (View Only)

The Head of Department has **read-only access** to view reports and statistics.

Top bar:

- Logo at leftmost corner
- POPTrack beside Logo
- Name and Profile-icon on the rightmost corner
    - On clicking on Profile, we get two options
        - View Profile
        - Logout

Sidebar navigations:

- Dashboard
- POP Overview
- Lecture History
- Payment History
1. **Dashboard**
    - Dashboard cards:
        - Total POPs
        - Total Lectures Conducted
        - Total Payments Made
        - Total Pending Payment Amount
    - Include **simple charts** such as:
        - Lectures conducted per month
        - Payments overview
2. **POP Overview table**.
    
    Columns:
    
    - POP Profile Picture
    - POP Name
    - Department
    - Total Lectures
    - Total Amount Paid
    - Pending Amount
    - View Details
    
    On clicking View Details,
    
    - Show all the information about POP
3. **Lecture History**
    - Search with Filters option - Search bar must be at the top
        - Filters
            - Lecture Status (Completed or Upcoming or Cancelled)
            - Payment Status (Completed or To Be Paid or Cancelled)
            - POP Name
            - Department
    - The information shown for each lecture at a glance must include
        - For Upcoming/Cancelled Lectures
            - Lecture Name
            - POP Name
            - Lecture Date
            - Department
            - Amount for Session
        - For Completed Lectures
            - Lecture Name
            - POP Name
            - Lecture Date
            - Department
            - Number of Attendees
            - Amount for Session
            - Payment Status (For completed lectures only)
        
        (Add a tag for Upcoming(Yellow) and Completed(Green) and Cancelled(Red))
        
    
    d. **Payment History**
    
    - F**ields to Include for each Payment**
        - Lecture Name
        - POP Name
        - Lecture Date
        - Department
        - Amount for Session
        - Payment Status
    
    **Profile Page (On clicking on the top bar’s View Profile option)**
    
    - Details to Include
        - Name
        - EmpID
        - Phone Number
        - Mail
        - Department
        - Picture
    - Quick Action buttons
        - Edit Profile

---

# 5. POP Dashboard

This dashboard is used by **Professors of Practice** to track their lectures and payments.

Top bar:

- Logo at leftmost corner
- POPTrack beside Logo
- Name and Profile-icon on the rightmost corner
    - On clicking on Profile, we get two options
        - View Profile
        - Logout

Sidebar navigation:

- Dashboard
- Lecture History
- Payment History
1. **Dashboard**
    
    **Dashboard cards**:
    
    - Total Lectures Delivered
    - Total Amount Earned
    - Total Amount Received
    - Pending Amount
2. **Lectures History**
    - Lectures shown to those POP’s must only be given by them
    - Quick action buttons for each lecture - Edit/View (Edit Lecture/View Lecture)
    - Search with Filters option - Search bar must be at the top
        - Filters
            - Lecture Status (Completed or Upcoming or Cancelled)
            - Payment Status (Completed or To be Paid)
    - The information shown for each lecture at a glance must include
        - For Upcoming Lectures
            - Lecture Name
            - Lecture Date
            - Amount for Session
        - For Completed Lectures
            - Lecture Name
            - Lecture Date
            - Number of Attendees
            - Amount for Session
            - Payment Status (For completed lectures only)
        
        (Add a tag for Upcoming(Yellow) and Completed(Green) and Cancelled(Red))
        
    - Include quick action buttons for each lecture:
        - Edit Lecture Details (for each lecture to add attendees)
        - View Details (Shows a more detailed overview of the Lecture) (for each lecture)
        - Amount Received(for each lecture)
3. **Payment History**
    - Fields to Include for each Payment**
        - Lecture Name
        - POP Name
        - Lecture Date
        - Department
        - Amount for Session
        - Payment Status
    - Quick Action Buttons
        - Edit Payment Details
        - View Payment Details
        - Mark the payment as “Amount Received ”

Original prompt is ended here