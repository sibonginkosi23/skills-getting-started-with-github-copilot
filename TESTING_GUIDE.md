# High School Job Application Portal - Testing Guide

## Application is Now Live! ✅

### Backend Server
- **URL:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs
- **Status:** Running with FastAPI + SQLite

### Frontend Server
- **URL:** http://localhost:5173
- **Framework:** React + Vite
- **Status:** Running with hot-reload enabled

---

## Testing Workflow

### Step 1: Create Admin Account
1. Go to http://localhost:5173
2. Click "Register"
3. Fill in:
   - Name: "John Admin"
   - Email: "admin@school.edu"
   - Password: "password123"
   - Role: **Admin**
4. Click Register → Redirects to Admin Dashboard

### Step 2: Create Applicant Account
1. Open a new private/incognito window
2. Go to http://localhost:5173
3. Click "Register"
4. Fill in:
   - Name: "Jane Applicant"
   - Email: "jane@student.edu"
   - Password: "password123"
   - Role: **Applicant**
5. Click Register → Redirects to Jobs List

### Step 3: Admin - Create Job Post
1. In admin window, click "Manage Jobs"
2. Click "+ Create New Job"
3. Fill in:
   - **Title:** "Summer Marketing Intern"
   - **Description:** "Looking for an enthusiastic student to join our marketing team for summer internship. Responsibilities include social media content, market research, and campaign support."
   - **Deadline:** Select a future date (e.g., 30 days from now)
   - **Required Documents:**
     - CV (or Resume)
     - Cover Letter
     - Portfolio

4. Click "Create Job"

### Step 4: Applicant - View Job & Apply
1. In applicant window, you should see the job listed
2. Click "View Details"
3. Click "Apply Now"
4. Upload documents matching the requirements:
   - Upload a file with "CV" or "Resume" in the name (e.g., `Jane_Resume.pdf`)
   - Upload a file with "Cover" or "Letter" in the name (e.g., `cover_letter.pdf`)
   - Upload a file with "Portfolio" in the name (e.g., `portfolio_samples.pdf`)

5. Click "Submit Application"
6. You'll see a success message and redirect to "My Applications"

### Step 5: Applicant - View Application Status
1. In applicant window, click "My Applications"
2. You should see your submitted application with:
   - Status: **PENDING**
   - Documents list showing which requirements were matched
   - Check the document details to see the matching results

### Step 6: Admin - Review Applications
1. In admin window, click "Applications"
2. You should see the applicant's submission with:
   - Applicant name
   - Application status
   - Number of documents submitted
   - Number of matched requirements

3. Click "View" to see full details
4. The detail page shows:
   - All submitted documents
   - Which requirements were matched
   - Admin controls to update status

### Step 7: Admin - Update Application Status
1. In the application detail page, scroll to "Admin Actions"
2. Click buttons to change status:
   - **PENDING** (initial state)
   - **REVIEWED** (you're reviewing it)
   - **ACCEPTED** (offer extended)
   - **REJECTED** (not selected)

3. Click a status button to update
4. The status badge updates immediately

### Step 8: Applicant - See Status Update
1. Return to applicant window
2. Click "My Applications"
3. You should see the status has been updated
4. Click "Full Details" to see all document matching info

---

## Key Features Demonstrated

### ✅ Authentication
- Register with roles (Admin/Applicant)
- Login with JWT tokens
- Protected routes based on roles
- Logout functionality

### ✅ Job Management (Admin)
- Create job posts with required documents
- View all jobs (active and inactive)
- Edit job details
- Activate/deactivate job postings
- Set application deadlines

### ✅ Job Applications (Applicant)
- Browse available jobs
- View job details
- Apply with file uploads
- See application status
- Document matching display

### ✅ Application Review (Admin)
- View all applications
- Filter by status
- See document match results
- Update application status
- Track matched vs unmatched requirements

### ✅ Document Matching
The system automatically matches uploaded files to required documents using:
- **Keyword matching:** "CV" matches files with "curriculum", "resume"
- **Intelligent parsing:** Filename analysis to find matching requirements
- **Visual feedback:** Shows which requirements were matched and which are missing

---

## API Testing (Advanced)

You can also test via the interactive API documentation:

### 1. Visit API Docs
- Go to http://localhost:8000/docs

### 2. Test Endpoints (in order):

#### Register
```
POST /auth/register
{
  "name": "Test User",
  "email": "test@example.com",
  "password": "password123",
  "role": "applicant"
}
```

#### Login
```
POST /auth/login
{
  "email": "test@example.com",
  "password": "password123"
}
```

#### Get User Info
```
GET /auth/me
(Uses Authorization header with Bearer token)
```

#### Create Job
```
POST /jobs
{
  "title": "Test Job",
  "description": "Test Description",
  "required_documents": ["CV", "Cover Letter"],
  "deadline": "2026-06-30"
}
```

#### List Jobs
```
GET /jobs
```

#### Apply for Job
```
POST /jobs/{job_id}/apply
(Multipart form with file uploads)
```

---

## Troubleshooting

### Issue: "Connection refused" when accessing the app
**Solution:** Make sure both servers are running:
```bash
# Terminal 1 - Backend
cd /workspaces/skills-getting-started-with-github-copilot
SECRET_KEY="test-secret-key-32-characters" uvicorn src.app:app --reload

# Terminal 2 - Frontend
cd /workspaces/skills-getting-started-with-github-copilot/frontend
npm run dev
```

### Issue: CORS errors in browser console
**Solution:** The backend is configured to accept requests from localhost:5173. Make sure you're accessing the frontend at http://localhost:5173 (not 127.0.0.1:5173).

### Issue: Files not uploading
**Solution:** Make sure files have appropriate extensions (.pdf, .docx, .doc, .jpg, .jpeg, .png).

### Issue: Document matching not working
**Solution:** Use file names with clear keywords, e.g.:
- `my_CV.pdf` (for CV requirement)
- `cover_letter.docx` (for Cover Letter)
- `portfolio_work.pdf` (for Portfolio)

---

## Project Structure Summary

```
/workspaces/skills-getting-started-with-github-copilot/
├── src/
│   └── app.py              # FastAPI backend with all endpoints
├── frontend/
│   └── src/
│       ├── App.jsx         # Main app with routing
│       ├── pages/          # All page components
│       ├── components/     # Reusable components
│       ├── contexts/       # AuthContext for state management
│       ├── api/            # API client and utility functions
│       └── styles/         # CSS for all pages
├── requirements.txt        # Python dependencies
└── README.md              # Project documentation
```

---

## Next Steps for Production

1. **Database:** Replace SQLite with PostgreSQL
2. **File Storage:** Use cloud storage (S3, Azure Blob)
3. **Email Notifications:** Add email confirmations and status updates
4. **Advanced Matching:** Use NLP for better document matching
5. **Deployment:** Deploy to cloud (AWS, Azure, Heroku)
6. **Authentication:** Add OAuth/SSO integration
7. **Analytics:** Track application statistics

---

## Support

For issues or questions, refer to:
- Backend API docs: http://localhost:8000/docs
- React documentation: https://react.dev
- FastAPI documentation: https://fastapi.tiangolo.com
